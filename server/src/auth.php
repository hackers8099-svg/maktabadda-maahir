<?php
// Who is asking? After signing in, the browser sends a secret token with every request.
// The database keeps only the token's hash, so a stolen database does not let anyone in.
declare(strict_types=1);

const TOKEN_DAYS = 60;

/** Makes a token for this user, stores its hash and returns the token itself. */
function startSession(int $userId): string
{
    run('DELETE FROM auth_tokens WHERE expires_at < ?', [now()]);
    $token = bin2hex(random_bytes(32));
    insert('auth_tokens', [
        'token_hash' => hash('sha256', $token),
        'user_id' => $userId,
        'created_at' => now(),
        'expires_at' => now(TOKEN_DAYS * 86400),
    ]);
    return $token;
}

/** The token in the header  Authorization: Bearer ...  or ''. */
function tokenFromRequest(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    return preg_match('/^Bearer ([a-f0-9]{64})$/', $header, $match) ? $match[1] : '';
}

/** The signed-in user, or null for a visitor. The database is asked once per request. */
function currentUser(): ?array
{
    static $user = false; // false = not looked up yet
    if ($user !== false) return $user;

    $token = tokenFromRequest();
    if ($token === '') return $user = null;
    return $user = row(
        'SELECT u.id, u.name, u.email, u.role, u.created_at
         FROM auth_tokens t JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > ?',
        [hash('sha256', $token), now()]
    );
}

/** Guard: stops the request unless someone is signed in. */
function requireUser(): array
{
    return currentUser() ?? throw new ApiError(401, 'sign_in');
}

/** Guard: stops the request unless the admin is signed in. */
function requireAdmin(): array
{
    $user = requireUser();
    if ($user['role'] !== 'admin') throw new ApiError(403, 'forbidden');
    return $user;
}
