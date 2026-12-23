<?php
// Everything the website needs to draw itself, limited to what this visitor may see.
declare(strict_types=1);

function bookOut(array $b, array $files): array
{
    return [
        'id' => (int) $b['id'],
        'title' => triFrom($b, 'title'),
        'author' => triFrom($b, 'author'),
        'description' => triFrom($b, 'description'),
        'price' => (float) $b['price'],
        'free' => (bool) $b['free'],
        'category' => $b['category_id'] ?? '',
        'pages' => (int) $b['pages'],
        'previewPages' => (int) $b['preview_pages'],
        'rating' => (float) $b['rating'],
        'cover' => $b['cover'] === '' ? '' : 'media/' . $b['cover'],
        'colors' => ['c1' => $b['color_1'], 'c2' => $b['color_2'], 'ink' => $b['color_ink']],
        'status' => $b['deleted_at'] ? 'deleted' : $b['status'],
        'createdAt' => ms($b['created_at']),
        'files' => $files,
    ];
}

function userOut(array $u): array
{
    return ['id' => (int) $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'joined' => ms($u['created_at'])];
}

function siteSettings(): array
{
    $s = row("SELECT value FROM settings WHERE id = 'site'");
    return $s ? json_decode($s['value'], true) : throw new ApiError(503, 'not_seeded');
}

function state(): array
{
    $me = currentUser();
    $id = $me ? (int) $me['id'] : 0;
    $admin = $me && $me['role'] === 'admin';

    // Visitors: published books. Readers: also what they own. Admin: everything.
    $books = $admin
        ? rows('SELECT * FROM books ORDER BY created_at DESC, id DESC')
        : rows("SELECT * FROM books WHERE (status = 'published' AND deleted_at IS NULL) OR id IN (SELECT book_id FROM library_items WHERE user_id = ?) ORDER BY created_at DESC, id DESC", [$id]);
    $files = [];
    foreach (rows('SELECT * FROM book_files WHERE book_id IS NOT NULL ORDER BY created_at, id') as $f) {
        $files[$f['book_id']][] = ['key' => $f['id'], 'name' => $f['name'], 'kind' => $f['kind'], 'type' => $f['mime'], 'size' => (int) $f['size']];
    }

    $library = $favorites = $progress = [];
    foreach ($admin ? rows('SELECT user_id, book_id FROM library_items ORDER BY created_at') : rows('SELECT user_id, book_id FROM library_items WHERE user_id = ? ORDER BY created_at', [$id]) as $x) {
        $library[$x['user_id']][] = (int) $x['book_id'];
    }
    foreach (rows('SELECT book_id FROM favorites WHERE user_id = ? ORDER BY created_at', [$id]) as $x) $favorites[$id][] = (int) $x['book_id'];
    foreach (rows('SELECT book_id, page FROM progress WHERE user_id = ?', [$id]) as $x) $progress[$id][$x['book_id']] = (int) $x['page'];

    $items = [];
    $orders = $admin ? rows('SELECT * FROM orders ORDER BY id DESC') : rows('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [$id]);
    if ($orders) {
        foreach (rows('SELECT i.* FROM order_items i JOIN orders o ON o.id = i.order_id' . ($admin ? '' : ' WHERE o.user_id = ?'), $admin ? [] : [$id]) as $i) {
            $items[$i['order_id']][] = ['id' => (int) $i['book_id'], 'price' => (float) $i['price']];
        }
    }

    return [
        'settings' => siteSettings(),
        'demoPayments' => env('PAYMENTS_DEMO') === '1',
        'categories' => array_map(fn ($c) => ['id' => $c['id'], 'name' => triFrom($c, 'name')], rows('SELECT * FROM categories ORDER BY sort, id')),
        'books' => array_map(fn ($b) => bookOut($b, $files[$b['id']] ?? []), $books),
        'session' => $me ? $id : null,
        'users' => $admin ? array_map('userOut', rows('SELECT * FROM users ORDER BY id DESC')) : ($me ? [userOut($me)] : []),
        'orders' => array_map(fn ($o) => [
            'id' => 'O-' . $o['code'], 'userId' => (int) $o['user_id'], 'items' => $items[$o['id']] ?? [], 'total' => (float) $o['total'],
            'method' => $o['method'], 'status' => $o['status'], 'demo' => (bool) $o['demo'], 'date' => ms($o['created_at']),
        ], $orders),
        'messages' => $admin ? array_map(fn ($m) => [
            'id' => (int) $m['id'], 'name' => $m['name'], 'email' => $m['email'], 'phone' => $m['phone'], 'subject' => $m['subject'],
            'message' => $m['message'], 'read' => (bool) $m['is_read'], 'date' => ms($m['created_at']),
        ], rows('SELECT * FROM messages ORDER BY id DESC')) : [],
        // Objects, so that empty ones reach JavaScript as {} and not [].
        'library' => (object) $library,
        'favorites' => (object) $favorites,
        'progress' => (object) array_map(fn ($p) => (object) $p, $progress),
    ];
}
