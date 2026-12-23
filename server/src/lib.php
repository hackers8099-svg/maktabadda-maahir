<?php
// Shared helpers: settings from .env, database, requests, sign-in.
declare(strict_types=1);

const ROOT = __DIR__ . '/..';
const LANGS = ['ar', 'en', 'so'];

/** An error the website knows how to show. $code is a key the front end translates. */
final class ApiError extends Exception
{
    public function __construct(public readonly int $status, public readonly string $key)
    {
        parent::__construct($key);
    }
}

function env(string $key, string $default = ''): string
{
    static $vars = null;
    if ($vars === null) {
        $vars = [];
        $file = ROOT . '/.env';
        foreach (is_file($file) ? file($file, FILE_IGNORE_NEW_LINES) : [] as $line) {
            if (preg_match('/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/', $line, $m)) {
                $vars[$m[1]] = trim($m[2], "\"'");
            }
        }
    }
    $real = getenv($key);
    return $real !== false ? $real : ($vars[$key] ?? $default);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $url = env('DATABASE_URL', 'mysql://root:@127.0.0.1:3306/maktabad');
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    try {
        if (str_starts_with($url, 'sqlite:')) { // used by the automatic tests only
            $pdo = new PDO($url, null, null, $options);
            $pdo->exec('PRAGMA foreign_keys = ON');
        } else {
            $u = parse_url($url);
            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $u['host'], $u['port'] ?? 3306, trim($u['path'], '/'));
            $pdo = new PDO($dsn, rawurldecode($u['user'] ?? 'root'), rawurldecode($u['pass'] ?? ''), $options);
        }
    } catch (PDOException $e) {
        error_log('Database: ' . $e->getMessage());
        throw new ApiError(503, 'db_down');
    }
    return $pdo;
}

function run(string $sql, array $args = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($args);
    return $st;
}
function rows(string $sql, array $args = []): array { return run($sql, $args)->fetchAll(); }
function row(string $sql, array $args = []): ?array { return run($sql, $args)->fetch() ?: null; }

function insert(string $table, array $data): int
{
    $cols = array_keys($data);
    run("INSERT INTO $table (" . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', array_values($data));
    return (int) db()->lastInsertId();
}
function update(string $table, array $data, string $where, array $args): void
{
    run("UPDATE $table SET " . implode(',', array_map(fn ($c) => "$c = ?", array_keys($data))) . " WHERE $where", [...array_values($data), ...$args]);
}
function transaction(callable $work): mixed
{
    db()->beginTransaction();
    try {
        $out = $work();
        db()->commit();
        return $out;
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}
/** "?,?,?" for an IN (...) list. */
function marks(array $list): string { return implode(',', array_fill(0, count($list), '?')); }

// Times are stored in UTC and sent to the website as milliseconds.
function now(int $plusSeconds = 0): string { return gmdate('Y-m-d H:i:s', time() + $plusSeconds); }
function ms(string $utc): int { return strtotime($utc . ' UTC') * 1000; }

// ---- request ----

function body(): array
{
    static $body = null;
    if ($body === null) {
        $body = json_decode(file_get_contents('php://input') ?: '[]', true);
        if (!is_array($body)) throw new ApiError(400, 'bad_request');
    }
    return $body;
}

/** One line or a paragraph of text from the request, trimmed and cut to $max characters. */
function text(mixed $v, int $max): string
{
    return is_string($v) || is_int($v) || is_float($v) ? mb_substr(trim((string) $v), 0, $max, 'UTF-8') : '';
}
/** {ar,en,so} from the request. */
function tri(mixed $v, int $max): array
{
    $out = [];
    foreach (LANGS as $l) $out[$l] = text(is_array($v) ? ($v[$l] ?? '') : '', $max);
    return $out;
}
/** ['title' => {ar,en,so}] becomes title_ar, title_en, title_so. */
function triColumns(string $name, array $tri): array
{
    $out = [];
    foreach (LANGS as $l) $out[$name . '_' . $l] = $tri[$l];
    return $out;
}
function triFrom(array $row, string $name): array
{
    $out = [];
    foreach (LANGS as $l) $out[$l] = $row[$name . '_' . $l];
    return $out;
}

/** Allows $max tries per $minutes for the same bucket. */
function limited(string $bucket, int $max, int $minutes): bool
{
    $n = row('SELECT COUNT(*) AS n FROM rate_hits WHERE bucket = ? AND created_at > ?', [hash('sha256', $bucket), now(-60 * $minutes)]);
    return (int) $n['n'] >= $max;
}
function hit(string $bucket): void
{
    run('DELETE FROM rate_hits WHERE created_at < ?', [now(-86400)]);
    insert('rate_hits', ['bucket' => hash('sha256', $bucket), 'created_at' => now()]);
}
function ip(): string { return $_SERVER['REMOTE_ADDR'] ?? ''; }

// ---- sign-in ----

const TOKEN_DAYS = 60;

function bearer(): string
{
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    return preg_match('/^Bearer ([a-f0-9]{64})$/', $h, $m) ? $m[1] : '';
}
function currentUser(): ?array
{
    static $user = false;
    if ($user === false) {
        $token = bearer();
        $user = $token === '' ? null : row(
            'SELECT u.id, u.name, u.email, u.role, u.created_at FROM auth_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ? AND t.expires_at > ?',
            [hash('sha256', $token), now()]
        );
    }
    return $user;
}
function needUser(): array { return currentUser() ?? throw new ApiError(401, 'sign_in'); }
function needAdmin(): array
{
    $u = needUser();
    if ($u['role'] !== 'admin') throw new ApiError(403, 'forbidden');
    return $u;
}
function startSession(int $userId): string
{
    run('DELETE FROM auth_tokens WHERE expires_at < ?', [now()]);
    $token = bin2hex(random_bytes(32));
    insert('auth_tokens', ['token_hash' => hash('sha256', $token), 'user_id' => $userId, 'created_at' => now(), 'expires_at' => now(TOKEN_DAYS * 86400)]);
    return $token;
}
