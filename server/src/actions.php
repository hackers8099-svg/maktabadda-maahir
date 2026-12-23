<?php
// What visitors, readers and the admin can do. Each function answers one address in public/index.php.
declare(strict_types=1);

// ---- accounts ----

function emailFrom(array $in): string
{
    $email = strtolower(text($in['email'] ?? '', 190));
    return filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : throw new ApiError(422, 'invalid_email');
}

function newPasswordFrom(array $in): string
{
    $password = is_string($in['password'] ?? null) ? $in['password'] : '';
    // bcrypt ignores everything after 72 bytes
    return strlen($password) >= 8 && strlen($password) <= 72 ? $password : throw new ApiError(422, 'weak_password');
}

function register(): array
{
    if (limited('register|' . ip(), 10, 60)) throw new ApiError(429, 'too_many');
    $in = body();
    $email = emailFrom($in);
    $password = newPasswordFrom($in);
    if (row('SELECT id FROM users WHERE email = ?', [$email])) throw new ApiError(409, 'email_taken');
    hit('register|' . ip());
    $id = insert('users', [
        'name' => text($in['name'] ?? '', 120) ?: strstr($email, '@', true), 'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_BCRYPT), 'role' => 'user', 'created_at' => now(),
    ]);
    return ['token' => startSession($id)];
}

function login(): array
{
    $in = body();
    $email = emailFrom($in);
    $bucket = 'login|' . $email . '|' . ip();
    $perIp = 'login|' . ip(); // one address trying many emails
    if (limited($bucket, 8, 15) || limited($perIp, 50, 15)) throw new ApiError(429, 'too_many');
    $user = row('SELECT id, password_hash FROM users WHERE email = ?', [$email]);
    // Always check one hash, so the time taken does not tell whether the email exists.
    $hash = $user['password_hash'] ?? '$2y$10$OBmJsACs73RDN6Fqw2oK1OeCaZWW/m0boQthD2t2HC1dXjGIJnOMu';
    $ok = password_verify(is_string($in['password'] ?? null) ? $in['password'] : '', $hash);
    if (!$user || !$ok) {
        hit($bucket);
        hit($perIp);
        throw new ApiError(401, 'wrong_login');
    }
    return ['token' => startSession((int) $user['id'])];
}

function logout(): void { run('DELETE FROM auth_tokens WHERE token_hash = ?', [hash('sha256', bearer())]); }

const RESET_MINUTES = 15;
const RESET_TRIES = 5;

/** Emails a 6-digit code. The answer is the same whether or not the email has an account. */
function forgotPassword(): void
{
    if (!mailReady()) throw new ApiError(503, 'mail_off');
    $in = body();
    $email = emailFrom($in);
    $bucket = 'forgot|' . $email;
    $perIp = 'forgot|' . ip();
    if (limited($bucket, 3, 60) || limited($bucket, 10, 1440) || limited($perIp, 20, 60)) throw new ApiError(429, 'too_many');
    hit($bucket);
    hit($perIp);
    $user = row('SELECT id FROM users WHERE email = ?', [$email]);
    if (!$user) return;

    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    transaction(function () use ($user, $code) {
        run('DELETE FROM password_resets WHERE user_id = ?', [$user['id']]);
        insert('password_resets', ['user_id' => $user['id'], 'code_hash' => password_hash($code, PASSWORD_BCRYPT), 'tries' => 0, 'expires_at' => now(RESET_MINUTES * 60)]);
    });
    sendResetCode($email, $code, in_array($in['lang'] ?? '', LANGS, true) ? $in['lang'] : 'ar');
}

/** Changes the password with the emailed code, signs out every device and signs this one in. */
function resetPassword(): array
{
    $in = body();
    $email = emailFrom($in);
    $password = newPasswordFrom($in); // checked first: a weak password must not use up a try
    $perIp = 'reset|' . ip();
    if (limited($perIp, 30, 15)) throw new ApiError(429, 'too_many');
    $code = strtr(text($in['code'] ?? '', 20), array_combine(['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', ' '], ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '']));

    $reset = row('SELECT r.user_id, r.code_hash FROM password_resets r JOIN users u ON u.id = r.user_id WHERE u.email = ?', [$email]);
    // The try is counted before the code is checked, so many requests at once cannot get extra tries.
    $open = $reset && run('UPDATE password_resets SET tries = tries + 1 WHERE user_id = ? AND code_hash = ? AND tries < ? AND expires_at > ?',
        [$reset['user_id'], $reset['code_hash'], RESET_TRIES, now()])->rowCount() === 1;
    if (!$open || !password_verify($code, $reset['code_hash'])) {
        hit($perIp);
        throw new ApiError(422, 'bad_code');
    }
    $id = (int) $reset['user_id'];
    transaction(function () use ($id, $reset, $password, $email) {
        // Only one request can use the code.
        if (run('DELETE FROM password_resets WHERE user_id = ? AND code_hash = ?', [$id, $reset['code_hash']])->rowCount() !== 1) throw new ApiError(422, 'bad_code');
        update('users', ['password_hash' => password_hash($password, PASSWORD_BCRYPT)], 'id = ?', [$id]);
        run('DELETE FROM auth_tokens WHERE user_id = ?', [$id]);
        run('DELETE FROM rate_hits WHERE bucket = ?', [hash('sha256', 'login|' . $email . '|' . ip())]);
    });
    return ['token' => startSession($id)];
}

function saveMe(): void
{
    $user = needUser();
    $name = text(body()['name'] ?? '', 120);
    if ($name === '') throw new ApiError(422, 'required');
    update('users', ['name' => $name], 'id = ?', [$user['id']]);
}

// ---- readers ----

function createOrder(): array
{
    $user = needUser();
    $in = body();
    $ids = array_values(array_unique(array_map('intval', is_array($in['books'] ?? null) ? $in['books'] : [])));
    if (!$ids || count($ids) > 100) throw new ApiError(422, 'bad_request');

    return transaction(function () use ($user, $in, $ids) {
        // Prices come from the database, never from the browser.
        $books = rows(
            "SELECT id, price, free FROM books WHERE id IN (" . marks($ids) . ") AND status = 'published' AND deleted_at IS NULL
             AND id NOT IN (SELECT book_id FROM library_items WHERE user_id = ?)",
            [...$ids, $user['id']]
        );
        if (count($books) !== count($ids)) throw new ApiError(409, 'cart_changed');
        $cents = 0;
        foreach ($books as &$b) {
            $b['cents'] = $b['free'] ? 0 : (int) round((float) $b['price'] * 100);
            $cents += $b['cents'];
        }
        unset($b);

        // A paid order needs a payment company. Until one is connected only the demo can finish it.
        $demo = $cents > 0;
        if ($demo && env('PAYMENTS_DEMO') !== '1') throw new ApiError(503, 'payment_off');

        $code = strtoupper(bin2hex(random_bytes(4)));
        $orderId = insert('orders', [
            'code' => $code, 'user_id' => $user['id'], 'total' => number_format($cents / 100, 2, '.', ''),
            'method' => $cents ? text($in['method'] ?? '', 20) : 'free', 'status' => 'paid', 'demo' => (int) $demo, 'created_at' => now(),
        ]);
        foreach ($books as $b) {
            insert('order_items', ['order_id' => $orderId, 'book_id' => $b['id'], 'price' => number_format($b['cents'] / 100, 2, '.', '')]);
            insert('library_items', ['user_id' => $user['id'], 'book_id' => $b['id'], 'created_at' => now()]);
        }
        return ['id' => 'O-' . $code];
    });
}

function setFavorite(int $bookId, bool $on): void
{
    $user = needUser();
    run('DELETE FROM favorites WHERE user_id = ? AND book_id = ?', [$user['id'], $bookId]);
    if (!$on) return;
    if (!row('SELECT id FROM books WHERE id = ?', [$bookId])) throw new ApiError(404, 'not_found');
    insert('favorites', ['user_id' => $user['id'], 'book_id' => $bookId, 'created_at' => now()]);
}

function saveProgress(int $bookId): void
{
    $user = needUser();
    $book = row('SELECT pages FROM books WHERE id = ?', [$bookId]) ?? throw new ApiError(404, 'not_found');
    $page = max(1, min((int) $book['pages'], (int) (body()['page'] ?? 1)));
    transaction(function () use ($user, $bookId, $page) {
        run('DELETE FROM progress WHERE user_id = ? AND book_id = ?', [$user['id'], $bookId]);
        insert('progress', ['user_id' => $user['id'], 'book_id' => $bookId, 'page' => $page, 'updated_at' => now()]);
    });
}

function sendMessage(): void
{
    if (limited('message|' . ip(), 5, 10)) throw new ApiError(429, 'too_many');
    $in = body();
    $m = ['name' => text($in['name'] ?? '', 120), 'email' => text($in['email'] ?? '', 190), 'phone' => text($in['phone'] ?? '', 40),
        'subject' => text($in['subject'] ?? '', 200), 'message' => text($in['message'] ?? '', 5000)];
    if ($m['name'] === '' || $m['message'] === '' || $m['email'] . $m['phone'] === '') throw new ApiError(422, 'required');
    if ($m['email'] !== '' && !filter_var($m['email'], FILTER_VALIDATE_EMAIL)) throw new ApiError(422, 'invalid_email');
    hit('message|' . ip());
    insert('messages', $m + ['is_read' => 0, 'created_at' => now()]);
}

// ---- admin ----

function saveBook(?int $id): array
{
    needAdmin();
    $in = body();
    $old = $id ? (row('SELECT * FROM books WHERE id = ? AND deleted_at IS NULL', [$id]) ?? throw new ApiError(404, 'not_found')) : null;
    $title = tri($in['title'] ?? null, 255);
    if (implode('', $title) === '') throw new ApiError(422, 'required');
    $free = !empty($in['free']);
    $price = $free ? 0.0 : round((float) ($in['price'] ?? 0), 2);
    if (!$free && ($price <= 0 || $price > 99999)) throw new ApiError(422, 'bad_price');
    $category = text($in['category'] ?? '', 40);
    $color = fn (string $k, string $default) => preg_match('/^#[0-9a-f]{6}$/i', (string) ($in['colors'][$k] ?? '')) ? $in['colors'][$k] : $default;

    $data = triColumns('title', $title) + triColumns('author', tri($in['author'] ?? null, 255)) + triColumns('description', tri($in['description'] ?? null, 10000)) + [
        'category_id' => $category !== '' && row('SELECT id FROM categories WHERE id = ?', [$category]) ? $category : null,
        'price' => number_format($price, 2, '.', ''), 'free' => (int) $free,
        'pages' => max(1, min(100000, (int) ($in['pages'] ?? 1))), 'preview_pages' => max(0, min(1000, (int) ($in['previewPages'] ?? 0))),
        'color_1' => $color('c1', '#ff8a00'), 'color_2' => $color('c2', '#5e2a0d'), 'color_ink' => $color('ink', '#fff4e2'),
        'status' => ($in['status'] ?? '') === 'published' ? 'published' : 'draft',
    ];
    $data['cover'] = storePicture($in['cover'] ?? '');

    $keep = array_values(array_filter(array_column(is_array($in['files'] ?? null) ? $in['files'] : [], 'key'), 'is_string'));
    [$id, $dropped] = transaction(function () use ($id, $data, $keep) {
        if ($id) update('books', $data, 'id = ?', [$id]);
        else $id = insert('books', $data + ['created_at' => now()]);
        foreach ($keep as $key) run('UPDATE book_files SET book_id = ? WHERE id = ? AND book_id IS NULL', [$id, $key]);
        return [$id, array_diff(array_column(rows('SELECT id FROM book_files WHERE book_id = ?', [$id]), 'id'), $keep)];
    });
    foreach ($dropped as $key) removeBookFile($key);
    if ($old && $old['cover'] !== $data['cover']) removePicture($old['cover']);
    return ['id' => $id];
}

function deleteBook(int $id): void
{
    needAdmin();
    $book = row('SELECT cover FROM books WHERE id = ? AND deleted_at IS NULL', [$id]) ?? throw new ApiError(404, 'not_found');
    if (row('SELECT book_id FROM library_items WHERE book_id = ?', [$id]) || row('SELECT book_id FROM order_items WHERE book_id = ?', [$id])) {
        // People paid for it: take it out of the shop, keep it in their libraries.
        update('books', ['deleted_at' => now()], 'id = ?', [$id]);
        return;
    }
    foreach (rows('SELECT id FROM book_files WHERE book_id = ?', [$id]) as $f) removeBookFile($f['id']);
    run('DELETE FROM books WHERE id = ?', [$id]);
    removePicture($book['cover']);
}

function saveCategory(?string $id): array
{
    needAdmin();
    $name = tri(body()['name'] ?? null, 120);
    if (implode('', $name) === '') throw new ApiError(422, 'required');
    if ($id !== null) {
        if (!row('SELECT id FROM categories WHERE id = ?', [$id])) throw new ApiError(404, 'not_found');
        update('categories', triColumns('name', $name), 'id = ?', [$id]);
        return ['id' => $id];
    }
    $id = 'cat-' . bin2hex(random_bytes(4));
    $last = row('SELECT MAX(sort) AS n FROM categories');
    insert('categories', ['id' => $id, 'sort' => (int) $last['n'] + 1] + triColumns('name', $name));
    return ['id' => $id];
}
function deleteCategory(string $id): void
{
    needAdmin();
    run('DELETE FROM categories WHERE id = ?', [$id]);
}

/** Only web links; anything else (such as javascript:) is dropped. */
function link_(mixed $v): string
{
    $v = text($v, 500);
    return preg_match('~^https?://~i', $v) ? $v : '';
}

function saveSettings(): void
{
    needAdmin();
    $in = body();
    $old = siteSettings();
    $arr = fn (string $k) => is_array($in[$k] ?? null) ? $in[$k] : [];
    $s = [];
    foreach (['name' => 120, 'sub' => 200, 'heroTitle' => 200, 'heroSub' => 500, 'about' => 5000] as $k => $max) $s[$k] = tri($in[$k] ?? null, $max);
    $s['stats'] = array_map(fn ($x) => ['value' => text($x['value'] ?? '', 20), 'label' => tri($x['label'] ?? null, 80)], array_slice(array_values(array_filter($arr('stats'), 'is_array')), 0, 8));
    $s['faq'] = array_map(fn ($x) => ['q' => tri($x['q'] ?? null, 300), 'a' => tri($x['a'] ?? null, 3000)], array_slice(array_values(array_filter($arr('faq'), 'is_array')), 0, 40));
    $c = $arr('contact');
    $s['contact'] = ['phone' => text($c['phone'] ?? '', 40), 'whatsapp' => text($c['whatsapp'] ?? '', 40), 'email' => text($c['email'] ?? '', 190), 'address' => tri($c['address'] ?? null, 300)];
    foreach (['facebook', 'instagram', 'youtube', 'telegram', 'x', 'tiktok'] as $k) $s['social'][$k] = link_($arr('social')[$k] ?? '');
    foreach (['play', 'appstore'] as $k) $s['appLinks'][$k] = link_($arr('appLinks')[$k] ?? '');
    $s['heroBookId'] = (int) ($in['heroBookId'] ?? 0);
    $s['weekBookId'] = (int) ($in['weekBookId'] ?? 0);
    $logo = storePicture($in['logo'] ?? '');
    $s['logo'] = $logo === '' ? '' : 'media/' . $logo;
    update('settings', ['value' => json_encode($s, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)], "id = 'site'", []);
    if (($old['logo'] ?? '') !== $s['logo']) removePicture(basename($old['logo'] ?? ''));
}

function markMessage(int $id): void
{
    needAdmin();
    update('messages', ['is_read' => empty(body()['read']) ? 0 : 1], 'id = ?', [$id]);
}
function deleteMessage(int $id): void
{
    needAdmin();
    run('DELETE FROM messages WHERE id = ?', [$id]);
}
