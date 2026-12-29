<?php
// Accounts: sign-up, sign-in, sign-out and "forgot password".
declare(strict_types=1);

const RESET_MINUTES = 15;
const RESET_TRIES = 5;

// A hash of nothing useful, compared when the email has no account (see login).
const FAKE_HASH = '$2y$10$OBmJsACs73RDN6Fqw2oK1OeCaZWW/m0boQthD2t2HC1dXjGIJnOMu';

// ---- reading the form ----

function emailFrom(array $input): string
{
    $email = strtolower(text($input['email'] ?? '', 190));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new ApiError(422, 'invalid_email');
    return $email;
}

function passwordFrom(array $input): string
{
    return is_string($input['password'] ?? null) ? $input['password'] : '';
}

/** A password for a new account or a change: 8 to 72 bytes, because bcrypt ignores everything after 72. */
function newPasswordFrom(array $input): string
{
    $password = passwordFrom($input);
    if (strlen($password) < 8 || strlen($password) > 72) throw new ApiError(422, 'weak_password');
    return $password;
}

// ---- sign-up, sign-in, sign-out ----

function register(): array
{
    $bucket = 'register|' . visitorIp();
    if (tooManyTries($bucket, 10, 60)) throw new ApiError(429, 'too_many');

    $input = body();
    $email = emailFrom($input);
    $password = newPasswordFrom($input);
    if (row('SELECT id FROM users WHERE email = ?', [$email])) throw new ApiError(409, 'email_taken');

    countTry($bucket);
    $id = insert('users', [
        'name' => text($input['name'] ?? '', 120) ?: strstr($email, '@', true), // no name: the part before @
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_BCRYPT),
        'role' => 'user', // never taken from the browser
        'created_at' => now(),
    ]);
    return ['token' => startSession($id)];
}

function login(): array
{
    $input = body();
    $email = emailFrom($input);

    // Two limits: guessing one account, and one address trying many accounts.
    $perAccount = 'login|' . $email . '|' . visitorIp();
    $perAddress = 'login|' . visitorIp();
    if (tooManyTries($perAccount, 8, 15) || tooManyTries($perAddress, 50, 15)) throw new ApiError(429, 'too_many');

    // One hash is always checked, so the time taken does not tell whether the email exists.
    $user = row('SELECT id, password_hash FROM users WHERE email = ?', [$email]);
    $correct = password_verify(passwordFrom($input), $user['password_hash'] ?? FAKE_HASH);
    if (!$user || !$correct) {
        countTry($perAccount);
        countTry($perAddress);
        throw new ApiError(401, 'wrong_login');
    }
    return ['token' => startSession((int) $user['id'])];
}

function logout(): void
{
    run('DELETE FROM auth_tokens WHERE token_hash = ?', [hash('sha256', tokenFromRequest())]);
}

function saveMyName(): void
{
    $user = requireUser();
    $name = text(body()['name'] ?? '', 120);
    if ($name === '') throw new ApiError(422, 'required');
    update('users', ['name' => $name], 'id = ?', [$user['id']]);
}

// ---- forgot password ----

/** Step 1: emails a 6-digit code. The answer is the same whether or not the email has an account. */
function forgotPassword(): void
{
    if (!mailReady()) throw new ApiError(503, 'mail_off');
    $input = body();
    $email = emailFrom($input);

    $perEmail = 'forgot|' . $email;
    $perAddress = 'forgot|' . visitorIp();
    if (tooManyTries($perEmail, 3, 60) || tooManyTries($perEmail, 10, 1440) || tooManyTries($perAddress, 20, 60)) {
        throw new ApiError(429, 'too_many');
    }
    countTry($perEmail);
    countTry($perAddress);

    $user = row('SELECT id FROM users WHERE email = ?', [$email]);
    if (!$user) return; // say nothing about it

    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    transaction(function () use ($user, $code) {
        run('DELETE FROM password_resets WHERE user_id = ?', [$user['id']]); // a new code replaces the old one
        insert('password_resets', [
            'user_id' => $user['id'],
            'code_hash' => password_hash($code, PASSWORD_BCRYPT),
            'tries' => 0,
            'expires_at' => now(RESET_MINUTES * 60),
        ]);
    });
    $lang = in_array($input['lang'] ?? '', LANGS, true) ? $input['lang'] : 'ar';
    sendResetCode($email, $code, $lang);
}

/** Step 2: changes the password with the code, signs out every device and signs this one in. */
function resetPassword(): array
{
    $input = body();
    $email = emailFrom($input);
    $password = newPasswordFrom($input); // checked first: a weak password must not use up a try
    $perAddress = 'reset|' . visitorIp();
    if (tooManyTries($perAddress, 30, 15)) throw new ApiError(429, 'too_many');

    $reset = row('SELECT r.user_id, r.code_hash FROM password_resets r JOIN users u ON u.id = r.user_id WHERE u.email = ?', [$email]);
    if (!$reset || !takeResetTry($reset) || !password_verify(resetCodeFrom($input), $reset['code_hash'])) {
        countTry($perAddress);
        throw new ApiError(422, 'bad_code');
    }

    $userId = (int) $reset['user_id'];
    transaction(function () use ($userId, $reset, $password, $email) {
        // Only one request can use the code: the second one finds nothing to delete.
        $used = run('DELETE FROM password_resets WHERE user_id = ? AND code_hash = ?', [$userId, $reset['code_hash']]);
        if ($used->rowCount() !== 1) throw new ApiError(422, 'bad_code');

        update('users', ['password_hash' => password_hash($password, PASSWORD_BCRYPT)], 'id = ?', [$userId]);
        run('DELETE FROM auth_tokens WHERE user_id = ?', [$userId]);
        run('DELETE FROM rate_hits WHERE bucket = ?', [hash('sha256', 'login|' . $email . '|' . visitorIp())]);
    });
    return ['token' => startSession($userId)];
}

/** The typed code, with Arabic digits turned into 0-9 and spaces removed. */
function resetCodeFrom(array $input): string
{
    $arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', ' '];
    $latin = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ''];
    return str_replace($arabic, $latin, text($input['code'] ?? '', 20));
}

/**
 * Uses one of the code's tries. False when none is left or the time is over.
 * The try is counted before the code is checked, so many requests at once cannot get extra tries.
 */
function takeResetTry(array $reset): bool
{
    $counted = run(
        'UPDATE password_resets SET tries = tries + 1 WHERE user_id = ? AND code_hash = ? AND tries < ? AND expires_at > ?',
        [$reset['user_id'], $reset['code_hash'], RESET_TRIES, now()]
    );
    return $counted->rowCount() === 1;
}
