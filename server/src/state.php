<?php
// GET /api/state: everything the website needs to draw itself, in one answer.
// Each function here gives only what this person may see.
//   visitor: books on sale      reader: also their own books and orders      admin: everything
declare(strict_types=1);

function state(): array
{
    $user = currentUser();
    $userId = $user ? (int) $user['id'] : 0; // 0 belongs to nobody, so it finds nothing
    $isAdmin = $user && $user['role'] === 'admin';

    return [
        'settings' => siteSettings(),
        'demoPayments' => env('PAYMENTS_DEMO') === '1',
        'categories' => categoriesForWebsite(),
        'books' => booksFor($userId, $isAdmin),
        'session' => $user ? $userId : null,
        'users' => usersFor($user, $isAdmin),
        'orders' => ordersFor($userId, $isAdmin),
        'messages' => $isAdmin ? messagesForAdmin() : [],
        // Objects, so that empty ones reach JavaScript as {} and not [].
        'library' => (object) libraryFor($userId, $isAdmin),
        'favorites' => (object) favoritesOf($userId),
        'progress' => (object) progressOf($userId),
    ];
}

/** The site's texts, logo and contacts: one row that holds JSON. */
function siteSettings(): array
{
    $row = row("SELECT value FROM settings WHERE id = 'site'") ?? throw new ApiError(503, 'not_seeded');
    return json_decode($row['value'], true);
}

function categoriesForWebsite(): array
{
    return array_map(
        fn ($category) => ['id' => $category['id'], 'name' => languagesFromRow($category, 'name')],
        rows('SELECT * FROM categories ORDER BY sort, id')
    );
}

// ---- books ----

function booksFor(int $userId, bool $isAdmin): array
{
    // A reader keeps the books they own, even when they are no longer on sale.
    $books = $isAdmin
        ? rows('SELECT * FROM books ORDER BY created_at DESC, id DESC')
        : rows("SELECT * FROM books
                WHERE (status = 'published' AND deleted_at IS NULL)
                   OR id IN (SELECT book_id FROM library_items WHERE user_id = ?)
                ORDER BY created_at DESC, id DESC", [$userId]);
    $files = filesByBook();
    return array_map(fn ($book) => bookForWebsite($book, $files[$book['id']] ?? []), $books);
}

/** [book id => its files]. Only their names and sizes: the files themselves need sendBookFile(). */
function filesByBook(): array
{
    $files = [];
    foreach (rows('SELECT * FROM book_files WHERE book_id IS NOT NULL ORDER BY created_at, id') as $file) {
        $files[$file['book_id']][] = [
            'key' => $file['id'], 'name' => $file['name'], 'kind' => $file['kind'],
            'type' => $file['mime'], 'size' => (int) $file['size'],
        ];
    }
    return $files;
}

/** A row of the table, in the shape the website uses. */
function bookForWebsite(array $book, array $files): array
{
    return [
        'id' => (int) $book['id'],
        'title' => languagesFromRow($book, 'title'),
        'author' => languagesFromRow($book, 'author'),
        'description' => languagesFromRow($book, 'description'),
        'price' => (float) $book['price'],
        'free' => (bool) $book['free'],
        'category' => $book['category_id'] ?? '',
        'pages' => (int) $book['pages'],
        'previewPages' => (int) $book['preview_pages'],
        'rating' => (float) $book['rating'],
        'cover' => $book['cover'] === '' ? '' : 'media/' . $book['cover'],
        'colors' => ['c1' => $book['color_1'], 'c2' => $book['color_2'], 'ink' => $book['color_ink']],
        'status' => $book['deleted_at'] ? 'deleted' : $book['status'],
        'createdAt' => toMilliseconds($book['created_at']),
        'files' => $files,
    ];
}

// ---- people ----

function usersFor(?array $user, bool $isAdmin): array
{
    if ($isAdmin) return array_map('userForWebsite', rows('SELECT * FROM users ORDER BY id DESC'));
    return $user ? [userForWebsite($user)] : [];
}

/** The password hash is left out on purpose: it never leaves the server. */
function userForWebsite(array $user): array
{
    return [
        'id' => (int) $user['id'], 'name' => $user['name'], 'email' => $user['email'],
        'role' => $user['role'], 'joined' => toMilliseconds($user['created_at']),
    ];
}

function messagesForAdmin(): array
{
    return array_map(fn ($message) => [
        'id' => (int) $message['id'], 'name' => $message['name'], 'email' => $message['email'], 'phone' => $message['phone'],
        'subject' => $message['subject'], 'message' => $message['message'],
        'read' => (bool) $message['is_read'], 'date' => toMilliseconds($message['created_at']),
    ], rows('SELECT * FROM messages ORDER BY id DESC'));
}

// ---- orders ----

function ordersFor(int $userId, bool $isAdmin): array
{
    $orders = $isAdmin
        ? rows('SELECT * FROM orders ORDER BY id DESC')
        : rows('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [$userId]);
    if (!$orders) return [];

    $items = $isAdmin
        ? rows('SELECT * FROM order_items')
        : rows('SELECT i.* FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.user_id = ?', [$userId]);
    $itemsByOrder = [];
    foreach ($items as $item) {
        $itemsByOrder[$item['order_id']][] = ['id' => (int) $item['book_id'], 'price' => (float) $item['price']];
    }

    return array_map(fn ($order) => [
        'id' => 'O-' . $order['code'],
        'userId' => (int) $order['user_id'],
        'items' => $itemsByOrder[$order['id']] ?? [],
        'total' => (float) $order['total'],
        'method' => $order['method'],
        'status' => $order['status'],
        'demo' => (bool) $order['demo'],
        'date' => toMilliseconds($order['created_at']),
    ], $orders);
}

// ---- what belongs to a reader: [user id => ...] ----

function libraryFor(int $userId, bool $isAdmin): array
{
    $owned = $isAdmin
        ? rows('SELECT user_id, book_id FROM library_items ORDER BY created_at')
        : rows('SELECT user_id, book_id FROM library_items WHERE user_id = ? ORDER BY created_at', [$userId]);
    $library = [];
    foreach ($owned as $item) $library[$item['user_id']][] = (int) $item['book_id'];
    return $library;
}

function favoritesOf(int $userId): array
{
    $found = rows('SELECT book_id FROM favorites WHERE user_id = ? ORDER BY created_at', [$userId]);
    if (!$found) return [];
    return [$userId => array_map(fn ($favorite) => (int) $favorite['book_id'], $found)];
}

/** [user id => {book id: page}] */
function progressOf(int $userId): array
{
    $pages = [];
    foreach (rows('SELECT book_id, page FROM progress WHERE user_id = ?', [$userId]) as $item) {
        $pages[$item['book_id']] = (int) $item['page'];
    }
    return $pages ? [$userId => (object) $pages] : [];
}
