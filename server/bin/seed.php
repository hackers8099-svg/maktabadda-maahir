<?php
// First data: site texts, categories, the sample books and the admin account.
// Safe to run again: it only fills what is empty. The setup page uses the same seed().
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/../src/lib.php';
require __DIR__ . '/../src/setup.php';

try {
    foreach (seed(strtolower(env('ADMIN_EMAIL')), env('ADMIN_PASSWORD')) as $line) echo "$line\n";
    echo "Database is ready.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Failed: ' . ($e instanceof ApiError && $e->key === 'db_down' ? 'cannot reach MySQL. Start it in the XAMPP Control Panel.' : $e->getMessage()) . "\n");
    exit(1);
}
