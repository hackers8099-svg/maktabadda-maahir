<?php
// The API. Every request to /api/... arrives here.
declare(strict_types=1);

ini_set('display_errors', '0');
require __DIR__ . '/../src/lib.php';
require __DIR__ . '/../src/storage.php';
require __DIR__ . '/../src/state.php';
require __DIR__ . '/../src/mail.php';
require __DIR__ . '/../src/actions.php';
require __DIR__ . '/../src/setup.php';

function reply(int $status, mixed $data): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

header('X-Content-Type-Options: nosniff');

// The website calls from its own address. The phone apps call from another one, listed in .env.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array($origin, array_map('trim', explode(',', env('CORS_ORIGINS'))), true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, DELETE');
    header('Access-Control-Max-Age: 86400');
}
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'OPTIONS') { http_response_code(204); exit; }

$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '');
$path = preg_match('~/api/(.*?)/?$~', $path, $m) ? $m[1] : '';

$routes = [
    ['GET', 'state', fn () => state()],
    ['GET', 'media/(' . MEDIA_NAME . ')', fn ($n) => sendFile(MEDIA . '/' . $n, MIME[pathinfo($n, PATHINFO_EXTENSION)], 'public, max-age=31536000, immutable')],

    ['POST', 'register', fn () => register()],
    ['POST', 'login', fn () => login()],
    ['POST', 'logout', fn () => logout()],
    ['POST', 'password/forgot', fn () => forgotPassword()],
    ['POST', 'password/reset', fn () => resetPassword()],
    ['POST', 'me', fn () => saveMe()],

    ['POST', 'orders', fn () => createOrder()],
    ['POST', 'favorites/(\d+)', fn ($id) => setFavorite((int) $id, true)],
    ['DELETE', 'favorites/(\d+)', fn ($id) => setFavorite((int) $id, false)],
    ['POST', 'progress/(\d+)', fn ($id) => saveProgress((int) $id)],
    ['GET', 'files/([a-f0-9]{32})', fn ($id) => sendBookFile($id)],
    ['POST', 'messages', fn () => sendMessage()],

    ['POST', 'admin/files', function () { needAdmin(); return uploadBookFile(); }],
    ['POST', 'admin/books', fn () => saveBook(null)],
    ['POST', 'admin/books/(\d+)', fn ($id) => saveBook((int) $id)],
    ['DELETE', 'admin/books/(\d+)', fn ($id) => deleteBook((int) $id)],
    ['POST', 'admin/categories', fn () => saveCategory(null)],
    ['POST', 'admin/categories/([\w-]+)', fn ($id) => saveCategory($id)],
    ['DELETE', 'admin/categories/([\w-]+)', fn ($id) => deleteCategory($id)],
    ['POST', 'admin/settings', fn () => saveSettings()],
    ['POST', 'admin/messages/(\d+)', fn ($id) => markMessage((int) $id)],
    ['DELETE', 'admin/messages/(\d+)', fn ($id) => deleteMessage((int) $id)],
];
// Before the first setup only the setup page works; afterwards its address does not exist.
$installed = installed();
if (!$installed) $routes = [['GET', 'setup', fn () => setupInfo()], ['POST', 'setup', fn () => setup()]];

try {
    foreach ($routes as [$verb, $pattern, $handler]) {
        if ($verb === $method && preg_match("~^$pattern$~", $path, $m)) {
            reply(200, $handler(...array_slice($m, 1)) ?? ['ok' => true]);
        }
    }
    throw $installed ? new ApiError(404, 'not_found') : new ApiError(503, 'setup_needed');
} catch (ApiError $e) {
    reply($e->status, ['error' => $e->key]);
} catch (Throwable $e) {
    // Two identical requests at once: the second one hits a unique key.
    if ($e instanceof PDOException && $e->getCode() === '23000') reply(409, ['error' => 'conflict']);
    error_log((string) $e);
    reply(500, ['error' => 'server_error']);
}
