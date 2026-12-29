<?php
// First-time setup: the website shows a setup page while there is no server/.env.
// The page asks for the database and the admin account; this file makes the tables, the first
// data and server/.env. After that the setup address is closed for good.
declare(strict_types=1);

const ENV_FILE = ROOT . '/.env';
const SETUP_CODE = ROOT . '/storage/setup-code.txt';

function installed(): bool
{
    return is_file(ENV_FILE) || getenv('DATABASE_URL') !== false;
}

/** "npm run api" listens on this computer only. On a real host a stranger could open the page first. */
function onThisComputer(): bool
{
    return PHP_SAPI === 'cli-server';
}

/** What the setup page needs to know before it asks anything. */
function setupInfo(): array
{
    if (!onThisComputer() && !is_file(SETUP_CODE)) {
        @file_put_contents(SETUP_CODE, bin2hex(random_bytes(8)) . "\n", LOCK_EX);
    }
    return ['needsCode' => !onThisComputer(), 'writable' => is_writable(ROOT) && is_writable(ROOT . '/storage')];
}

/** The button of the setup page. Every step stops with an error when something is not right. */
function setup(): array
{
    checkSetupOrigin();
    $input = body();
    checkSetupCode($input);

    $email = emailFrom($input);
    if (str_contains($email, '"')) throw new ApiError(422, 'invalid_email'); // it is written between quotes in .env
    $password = newPasswordFrom($input);
    $database = databaseFrom($input);
    if (!setupInfo()['writable']) throw new ApiError(500, 'not_writable');

    openDatabase($database);
    $url = databaseUrl($database);
    putenv("DATABASE_URL=$url"); // db() uses it for the rest of this request
    waitForOtherSetups();

    $tables = array_map(fn ($row) => (string) reset($row), rows('SHOW TABLES'));
    if ($tables && !in_array('_prisma_migrations', $tables, true)) throw new ApiError(409, 'db_not_empty');
    migrate(!$tables);

    // A copied database already has its admin: that account stays as it is.
    $admin = row("SELECT id, email FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
    seed($email, $password);
    saveEnv($url, $admin['email'] ?? $email);
    @unlink(SETUP_CODE);

    if ($admin) return ['existing' => true];
    $newAdmin = row('SELECT id FROM users WHERE email = ?', [$email]);
    return ['token' => startSession((int) $newAdmin['id'])];
}

// ---- the steps of setup() ----

/**
 * Another website open in the same browser must not be able to fill this in. On this computer the
 * website and the API have different ports, so there any local address will do.
 */
function checkSetupOrigin(): void
{
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $from = preg_replace('~^https?://~', '', $_SERVER['HTTP_ORIGIN'] ?? $host);
    $local = '~^(localhost|127\.0\.0\.1)(:\d+)?$~';
    $allowed = onThisComputer() ? preg_match($local, $host) && preg_match($local, $from) : $from === $host;
    if (!$allowed) throw new ApiError(403, 'forbidden');
}

/** On a real host the owner copies a code from a private file, to prove the site is theirs. */
function checkSetupCode(array $input): void
{
    if (onThisComputer()) return;
    $code = is_file(SETUP_CODE) ? trim((string) file_get_contents(SETUP_CODE)) : '';
    if ($code === '' || !hash_equals($code, text($input['code'] ?? '', 100))) throw new ApiError(403, 'setup_code');
}

/** The database part of the form, checked. */
function databaseFrom(array $input): array
{
    $database = [
        'host' => text($input['host'] ?? '', 190) ?: '127.0.0.1',
        'port' => (int) ($input['port'] ?? 3306),
        'name' => text($input['name'] ?? '', 64),
        'user' => text($input['user'] ?? '', 128),
        'password' => is_string($input['dbPassword'] ?? null) ? $input['dbPassword'] : '',
    ];
    $valid = preg_match('/^[A-Za-z0-9.-]+$/', $database['host'])
        && $database['port'] >= 1 && $database['port'] <= 65535
        && preg_match('/^[A-Za-z0-9_-]+$/', $database['name'])
        && $database['user'] !== '';
    if (!$valid) throw new ApiError(422, 'db_fields');
    return $database;
}

/** mysql://user:password@host:port/name, with special characters made safe. */
function databaseUrl(array $database): string
{
    return sprintf('mysql://%s:%s@%s:%d/%s', rawurlencode($database['user']), rawurlencode($database['password']),
        $database['host'], $database['port'], $database['name']);
}

/** Two tabs pressing the button together: the second one waits, then finds the work done. */
function waitForOtherSetups(): void
{
    if ((int) row("SELECT GET_LOCK('maktabad_setup', 20) AS ok")['ok'] !== 1) throw new ApiError(409, 'conflict');
    clearstatcache();
    if (is_file(ENV_FILE)) throw new ApiError(409, 'setup_done');
}

/** Checks the sign-in, and makes the database when it does not exist yet. */
function openDatabase(array $database): void
{
    ['host' => $host, 'port' => $port, 'name' => $name, 'user' => $user, 'password' => $password] = $database;
    $options = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5];
    try {
        try {
            new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4", $user, $password, $options);
        } catch (PDOException $e) {
            if ($e->getCode() !== 1049) throw $e; // 1049: no database with this name
            (new PDO("mysql:host=$host;port=$port;charset=utf8mb4", $user, $password, $options))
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
 * Makes the tables: runs the files of server/prisma/migrations that this database does not have yet,
 * and notes them the way Prisma does, so "npx prisma migrate" keeps working later.
 */
function migrate(bool $fresh): void
{
    $files = glob(ROOT . '/prisma/migrations/*/migration.sql') ?: throw new RuntimeException('server/prisma/migrations is missing');
    sort($files); // their names start with the date
    db()->exec('CREATE TABLE IF NOT EXISTS _prisma_migrations (
        id VARCHAR(36) NOT NULL PRIMARY KEY, checksum VARCHAR(64) NOT NULL, finished_at DATETIME(3) NULL,
        migration_name VARCHAR(255) NOT NULL, logs TEXT NULL, rolled_back_at DATETIME(3) NULL,
        started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), applied_steps_count INTEGER UNSIGNED NOT NULL DEFAULT 0
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    $done = array_column(rows('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL'), 'migration_name');
    try {
        foreach ($files as $file) {
            $name = basename(dirname($file));
            if (!in_array($name, $done, true)) runMigration($name, $file);
        }
    } catch (Throwable $e) {
        if ($fresh) dropAllTables(); // it was empty a moment ago: leave it empty, so the button can be pressed again
        throw $e;
    }
}

function runMigration(string $name, string $file): void
{
    $sql = str_replace("\r\n", "\n", (string) file_get_contents($file)); // Git on Windows changes the line ends
    $withoutNotes = preg_replace('/^--.*$/m', '', $sql);
    foreach (preg_split('/;\s*(?:\n|$)/', $withoutNotes) as $command) {
        if (trim($command) !== '') db()->exec($command);
    }
    insert('_prisma_migrations', [
        'id' => vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex(random_bytes(16)), 4)), // a UUID
        'checksum' => hash('sha256', $sql),
        'migration_name' => $name,
        'finished_at' => now(),
        'applied_steps_count' => 1,
    ]);
}

/** Only for a database that was empty when the setup began. */
function dropAllTables(): void
{
    db()->exec('SET FOREIGN_KEY_CHECKS = 0');
    foreach (rows('SHOW TABLES') as $row) db()->exec('DROP TABLE `' . reset($row) . '`');
    db()->exec('SET FOREIGN_KEY_CHECKS = 1');
}

/** First data. It only fills what is empty, so it is safe to run again. Returns what it did. */
function seed(string $email, string $password): array
{
    return transaction(function () use ($email, $password) {
        $did = [];
        $site = seedFile('site.json');
        if (isEmptyTable('categories')) {
            foreach ($site['categories'] as $i => $category) {
                insert('categories', ['id' => $category['id'], 'sort' => $i] + languageColumns('name', $category['name']));
            }
            $did[] = 'categories added';
        }
        if (isEmptyTable('settings')) {
            insert('settings', ['id' => 'site', 'value' => json_encode($site['settings'], JSON_UNESCAPED_UNICODE)]);
            $did[] = 'site texts added';
            seedBooks(); // only on the very first run, so deleted sample books never come back
            $did[] = 'sample books added';
        }
        if (!row("SELECT id FROM users WHERE role = 'admin'")) {
            seedAdmin($email, $password);
            $did[] = "admin account added: $email";
        }
        return $did;
    });
}

/** In the project the website's own files are used; on a host they are copied to maktabad-server/data. */
function seedFile(string $name): array
{
    $folder = is_dir(ROOT . '/data') ? ROOT . '/data' : ROOT . '/../src/data';
    return json_decode((string) file_get_contents("$folder/$name"), true, 512, JSON_THROW_ON_ERROR);
}

function isEmptyTable(string $table): bool
{
    return (int) row("SELECT COUNT(*) AS n FROM $table")['n'] === 0;
}

function seedBooks(): void
{
    foreach (seedFile('books.json') as $i => $book) {
        insert('books', languageColumns('title', $book['title'])
            + languageColumns('author', array_fill_keys(LANGS, $book['author'])) // one name for all languages
            + languageColumns('description', $book['description'])
            + [
                'id' => $book['id'], 'category_id' => $book['cat'], 'price' => $book['price'],
                'pages' => $book['pages'], 'rating' => $book['rating'],
                'color_1' => $book['colors']['c1'], 'color_2' => $book['colors']['c2'], 'color_ink' => $book['colors']['ink'],
                'status' => 'published', 'created_at' => now(-$i * 86400), // one day apart, so they have an order
            ]);
    }
}

function seedAdmin(string $email, string $password): void
{
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
        throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD (8 letters or more) in server/.env');
    }
    insert('users', [
        'name' => 'مدير الماهر',
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_BCRYPT),
        'role' => 'admin',
        'created_at' => now(),
    ]);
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
