<?php
// Sets a new password for one account. Called by "npm run api:password".
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/../src/lib.php';

try {
    $email = strtolower(trim($argv[1] ?? '')) ?: strtolower(env('ADMIN_EMAIL'));
    $password = (string) getenv('NEW_PASSWORD');
    if (strlen($password) < 8 || strlen($password) > 72) throw new RuntimeException('Use a password of 8 to 72 characters.');
    $user = row('SELECT id FROM users WHERE email = ?', [$email]) ?? throw new RuntimeException("No account with the email $email");
    transaction(function () use ($user, $password) {
        update('users', ['password_hash' => password_hash($password, PASSWORD_BCRYPT)], 'id = ?', [$user['id']]);
        run('DELETE FROM auth_tokens WHERE user_id = ?', [$user['id']]); // signs out everywhere
        run('DELETE FROM rate_hits');                                    // and lifts "too many tries"
    });
    echo "Password changed for $email\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Failed: ' . ($e instanceof ApiError ? 'cannot reach MySQL. Start it in the XAMPP Control Panel.' : $e->getMessage()) . "\n");
    exit(1);
}
