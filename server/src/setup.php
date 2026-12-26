<?php
// First-time setup: the website shows a setup page while there is no server/.env.
// The page asks for the database and the admin account; this file makes the tables, the first
// data and server/.env. After that the setup address is closed for good.
declare(strict_types=1);

const ENV_FILE = ROOT . '/.env';
const SETUP_CODE = ROOT . '/storage/setup-code.txt';

function installed(): bool { return is_file(ENV_FILE) || getenv('DATABASE_URL') !== false; }

/** "npm run api" listens on this computer only. On a real host a stranger could open the page first. */
function onThisComputer(): bool { return PHP_SAPI === 'cli-server'; }

/** What the setup page needs to know before it asks anything. */
function setupInfo(): array
{
    if (!onThisComputer() && !is_file(SETUP_CODE)) {
        @file_put_contents(SETUP_CODE, bin2hex(random_bytes(8)) . "\n", LOCK_EX);
    }
    return ['needsCode' => !onThisComputer(), 'writable' => is_writable(ROOT) && is_writable(ROOT . '/storage')];
}

function setup(): array
{
    // Another website open in the same browser must not be able to fill this in. On this computer the
    // website and the API have different ports, so there any local address will do.
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $from = preg_replace('~^https?://~', '', $_SERVER['HTTP_ORIGIN'] ?? $host);
    $local = '~^(localhost|127\.0\.0\.1)(:\d+)?$~';
    $allowed = onThisComputer() ? preg_match($local, $host) && preg_match($local, $from) : $from === $host;
    if (!$allowed) throw new ApiError(403, 'forbidden');

    $in = body();
    if (!onThisComputer()) {
        $code = is_file(SETUP_CODE) ? trim((string) file_get_contents(SETUP_CODE)) : '';
        if ($code === '' || !hash_equals($code, text($in['code'] ?? '', 100))) throw new ApiError(403, 'setup_code');
    }
    $email = emailFrom($in);
    if (str_contains($email, '"')) throw new ApiError(422, 'invalid_email'); // it is written between quotes in .env
    $password = newPasswordFrom($in);
    $server = text($in['host'] ?? '', 190) ?: '127.0.0.1';
    $port = (int) ($in['port'] ?? 3306);
    $name = text($in['name'] ?? '', 64);
    $user = text($in['user'] ?? '', 128);
    $secret = is_string($in['dbPassword'] ?? null) ? $in['dbPassword'] : '';
    if (!preg_match('/^[A-Za-z0-9.-]+$/', $server) || $port < 1 || $port > 65535 || !preg_match('/^[A-Za-z0-9_-]+$/', $name) || $user === '') {
        throw new ApiError(422, 'db_fields');
    }
    if (!setupInfo()['writable']) throw new ApiError(500, 'not_writable');

    openDatabase($server, $port, $name, $user, $secret);
    $url = sprintf('mysql://%s:%s@%s:%d/%s', rawurlencode($user), rawurlencode($secret), $server, $port, $name);
    putenv("DATABASE_URL=$url"); // db() uses it for the rest of this request

    // Two tabs pressing the button together: the second one waits, then finds the work done.
    if ((int) row("SELECT GET_LOCK('maktabad_setup', 20) AS ok")['ok'] !== 1) throw new ApiError(409, 'conflict');
    clearstatcache();
    if (is_file(ENV_FILE)) throw new ApiError(409, 'setup_done');

    $tables = array_map(fn ($r) => (string) reset($r), rows('SHOW TABLES'));
    if ($tables && !in_array('_prisma_migrations', $tables, true)) throw new ApiError(409, 'db_not_empty');
    migrate(!$tables);

    // A copied database already has its admin: that account stays as it is.
    $admin = row("SELECT id, email FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
    seed($email, $password);
    saveEnv($url, $admin['email'] ?? $email);
    @unlink(SETUP_CODE);

    if ($admin) return ['existing' => true];
    return ['token' => startSession((int) row('SELECT id FROM users WHERE email = ?', [$email])['id'])];
}

/** Checks the sign-in, and makes the database when it does not exist yet. */
function openDatabase(string $server, int $port, string $name, string $user, string $secret): void
{
    $options = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5];
    try {
        try {
            new PDO("mysql:host=$server;port=$port;dbname=$name;charset=utf8mb4", $user, $secret, $options);
        } catch (PDOException $e) {
            if ($e->getCode() !== 1049) throw $e; // 1049: no database with this name
            (new PDO("mysql:host=$server;port=$port;charset=utf8mb4", $user, $secret, $options))
                ->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        }
    } catch (PDOException $e) {
        error_log('Setup: ' . $e->getMessage());
        throw new ApiError(422, match ((int) ($e->errorInfo[1] ?? $e->getCode())) {
            1045, 1698 => 'db_login',
            1044, 1049 => 'db_access',
            default => 'db_unreachable',
        });
    }
}

/**
 * Runs the migrations of server/prisma/migrations that this database does not have yet, and notes
 * them the way Prisma does, so "npx prisma migrate" keeps working later.
 */
function migrate(bool $fresh): void
{
    $files = glob(ROOT . '/prisma/migrations/*/migration.sql') ?: throw new RuntimeException('server/prisma/migrations is missing');
    sort($files);
    db()->exec('CREATE TABLE IF NOT EXISTS _prisma_migrations (
        id VARCHAR(36) NOT NULL PRIMARY KEY, checksum VARCHAR(64) NOT NULL, finished_at DATETIME(3) NULL,
        migration_name VARCHAR(255) NOT NULL, logs TEXT NULL, rolled_back_at DATETIME(3) NULL,
        started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), applied_steps_count INTEGER UNSIGNED NOT NULL DEFAULT 0
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    $done = array_column(rows('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL'), 'migration_name');
    $made = ['_prisma_migrations'];
    try {
        foreach ($files as $file) {
            $name = basename(dirname($file));
            if (in_array($name, $done, true)) continue;
            $sql = str_replace("\r\n", "\n", (string) file_get_contents($file)); // Git on Windows changes the line ends
            foreach (preg_split('/;\s*(?:\n|$)/', preg_replace('/^--.*$/m', '', $sql)) as $statement) {
                if (trim($statement) === '') continue;
                db()->exec($statement);
                if (preg_match('/^\s*CREATE TABLE `(\w+)`/', $statement, $m)) $made[] = $m[1];
            }
            $id = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex(random_bytes(16)), 4));
            insert('_prisma_migrations', ['id' => $id, 'checksum' => hash('sha256', $sql), 'migration_name' => $name, 'finished_at' => now(), 'applied_steps_count' => 1]);
        }
    } catch (Throwable $e) {
        // The database was empty a moment ago: leave it empty, so the button can be pressed again.
        if ($fresh) {
            db()->exec('SET FOREIGN_KEY_CHECKS = 0');
            foreach ($made as $table) db()->exec("DROP TABLE IF EXISTS `$table`");
            db()->exec('SET FOREIGN_KEY_CHECKS = 1');
        }
        throw $e;
    }
}

/** First data: site texts, categories, sample books, the admin. Only fills what is empty. Returns what it did. */
function seed(string $email, string $password): array
{
    // In the project the website's own files are used; on a host they are copied to maktabad-server/data.
    $dir = is_dir(ROOT . '/data') ? ROOT . '/data' : ROOT . '/../src/data';
    $json = fn (string $f) => json_decode((string) file_get_contents("$dir/$f"), true, 512, JSON_THROW_ON_ERROR);
    $empty = fn (string $table) => (int) row("SELECT COUNT(*) AS n FROM $table")['n'] === 0;

    return transaction(function () use ($json, $empty, $email, $password) {
        $did = [];
        $site = $json('site.json');
        if ($empty('categories')) {
            foreach ($site['categories'] as $i => $c) insert('categories', ['id' => $c['id'], 'sort' => $i] + triColumns('name', $c['name']));
            $did[] = 'categories added';
        }
        if ($empty('settings')) {
            insert('settings', ['id' => 'site', 'value' => json_encode($site['settings'], JSON_UNESCAPED_UNICODE)]);
            $did[] = 'site texts added';
            // Only on the very first run, so deleted sample books never come back.
            foreach ($json('books.json') as $i => $b) {
                insert('books', triColumns('title', $b['title']) + triColumns('author', array_fill_keys(LANGS, $b['author'])) + triColumns('description', $b['description']) + [
                    'id' => $b['id'], 'category_id' => $b['cat'], 'price' => $b['price'], 'pages' => $b['pages'], 'rating' => $b['rating'],
                    'color_1' => $b['colors']['c1'], 'color_2' => $b['colors']['c2'], 'color_ink' => $b['colors']['ink'],
                    'status' => 'published', 'created_at' => now(-$i * 86400),
                ]);
            }
            $did[] = 'sample books added';
        }
        if (!row("SELECT id FROM users WHERE role = 'admin'")) {
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
                throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD (8 letters or more) in server/.env');
            }
            insert('users', ['name' => 'مدير الماهر', 'email' => $email, 'password_hash' => password_hash($password, PASSWORD_BCRYPT), 'role' => 'admin', 'created_at' => now()]);
            $did[] = "admin account added: $email";
        }
        return $did;
    });
}

/** Written last: once this file exists the setup page is closed. The admin password is not kept in it. */
function saveEnv(string $url, string $email): void
{
    $demo = onThisComputer() ? 1 : 0;
    $text = <<<ENV
        # Made by the setup page. Keep this file private.
        DATABASE_URL="$url"

        # The account "npm run api:password" changes when no other email is given.
        ADMIN_EMAIL="$email"
        ADMIN_PASSWORD=""

        # 1 = orders are paid without money, for trying the website. Must be 0 online.
        PAYMENTS_DEMO=$demo

        # Other origins allowed to call the API (the phone apps). Separate with commas.
        CORS_ORIGINS="https://localhost,capacitor://localhost"

        # Email, for "forgot password". Example for Gmail (needs an "app password"): smtps://smtp.gmail.com:465
        SMTP_URL=""
        SMTP_USER=""
        SMTP_PASSWORD=""
        MAIL_FROM=""

        # 1 = emails are only written to storage/mail-demo.txt. Must be 0 online.
        MAIL_DEMO=$demo

        ENV;
    $file = @fopen(ENV_FILE, 'x') ?: throw new ApiError(500, 'not_writable');
    fwrite($file, $text);
    fclose($file);
    @chmod(ENV_FILE, 0600);
}
