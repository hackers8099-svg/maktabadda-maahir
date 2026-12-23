<?php
// First data: site texts, categories, the sample books and the admin account.
// Safe to run again: it only fills what is empty.
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/../src/lib.php';

$json = fn (string $f) => json_decode(file_get_contents(ROOT . '/../src/data/' . $f), true, 512, JSON_THROW_ON_ERROR);
$empty = fn (string $table) => (int) row("SELECT COUNT(*) AS n FROM $table")['n'] === 0;

try {
    transaction(function () use ($json, $empty) {
        $site = $json('site.json');
        if ($empty('categories')) {
            foreach ($site['categories'] as $i => $c) insert('categories', ['id' => $c['id'], 'sort' => $i] + triColumns('name', $c['name']));
            echo "categories added\n";
        }
        if ($empty('settings')) {
            insert('settings', ['id' => 'site', 'value' => json_encode($site['settings'], JSON_UNESCAPED_UNICODE)]);
            echo "site texts added\n";
            // Only on the very first run, so deleted sample books never come back.
            foreach ($json('books.json') as $i => $b) {
                insert('books', triColumns('title', $b['title']) + triColumns('author', array_fill_keys(LANGS, $b['author'])) + triColumns('description', $b['description']) + [
                    'id' => $b['id'], 'category_id' => $b['cat'], 'price' => $b['price'], 'pages' => $b['pages'], 'rating' => $b['rating'],
                    'color_1' => $b['colors']['c1'], 'color_2' => $b['colors']['c2'], 'color_ink' => $b['colors']['ink'],
                    'status' => 'published', 'created_at' => now(-$i * 86400),
                ]);
            }
            echo "sample books added\n";
        }
        if (!row("SELECT id FROM users WHERE role = 'admin'")) {
            $email = strtolower(env('ADMIN_EMAIL'));
            $password = env('ADMIN_PASSWORD');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
                throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD (8 letters or more) in server/.env');
            }
            insert('users', ['name' => 'مدير الماهر', 'email' => $email, 'password_hash' => password_hash($password, PASSWORD_BCRYPT), 'role' => 'admin', 'created_at' => now()]);
            echo "admin account added: $email\n";
        }
    });
    echo "Database is ready.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Failed: ' . ($e instanceof ApiError && $e->key === 'db_down' ? 'cannot reach MySQL. Start it in the XAMPP Control Panel.' : $e->getMessage()) . "\n");
    exit(1);
}
