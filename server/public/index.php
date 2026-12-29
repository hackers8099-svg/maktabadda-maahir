<?php
// The door of the API. Every request to /api/... arrives here, and this file:
// 1. loads the code   2. finds the function for the address   3. sends its answer, or the error.
declare(strict_types=1);

ini_set('display_errors', '0'); // visitors never see the details of an error

$src = __DIR__ . '/../src';
require "$src/lib.php";      // settings, database, request, sign-in
require "$src/storage.php";  // pictures and book files
require "$src/mail.php";     // email
require "$src/state.php";    // the data each visitor may see
require "$src/accounts.php"; // sign-up, sign-in, forgot password
require "$src/shop.php";     // orders, favourites, progress, contact form
require "$src/admin.php";    // the admin panel
require "$src/setup.php";    // first-time setup
require "$src/routes.php";   // the list of addresses

header('X-Content-Type-Options: nosniff');
allowPhoneApps();
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'OPTIONS') { // the browser only asks what is allowed
    http_response_code(204);
    exit;
}

try {
    reply(200, answer($method, requestedAddress()) ?? ['ok' => true]);
} catch (ApiError $e) {
    reply($e->status, ['error' => $e->key]);
} catch (Throwable $e) {
    // Two identical requests at once: the second one hits a unique key (SQL error 23000).
    if ($e instanceof PDOException && $e->getCode() === '23000') reply(409, ['error' => 'conflict']);
    error_log((string) $e);
    reply(500, ['error' => 'server_error']);
}

/** "/api/books/7/" becomes "books/7". */
function requestedAddress(): string
{
    $path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '');
    return preg_match('~/api/(.*?)/?$~', $path, $match) ? $match[1] : '';
}

/** Finds the first line of the list that fits and runs its function. */
function answer(string $method, string $address): mixed
{
    $installed = installed();
    foreach ($installed ? routes() : setupRoutes() as [$verb, $pattern, $handler]) {
        if ($verb === $method && preg_match("~^$pattern$~", $address, $match)) {
            return $handler(...array_slice($match, 1));
        }
    }
    throw $installed ? new ApiError(404, 'not_found') : new ApiError(503, 'setup_needed');
}

/** Sends JSON and ends the program. */
function reply(int $status, mixed $data): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

/** CORS: the website calls from its own address, the phone apps from the ones listed in .env. */
function allowPhoneApps(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = array_map('trim', explode(',', env('CORS_ORIGINS')));
    if ($origin === '' || !in_array($origin, $allowed, true)) return;

    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, DELETE');
    header('Access-Control-Max-Age: 86400');
}
