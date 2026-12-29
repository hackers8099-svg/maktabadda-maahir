<?php
// What readers do: buy books, keep favourites, save the page they reached, write to us.
declare(strict_types=1);

// ---- buying ----
// Money is counted in whole cents, because fractions such as 0.1 + 0.2 are not exact in a computer.

/** The browser sends only the numbers of the books. What they cost is decided here. */
function createOrder(): array
{
    $user = requireUser();
    $input = body();
    $bookIds = bookIdsFrom($input);

    return transaction(function () use ($user, $input, $bookIds) {
        $books = booksToBuy($bookIds, (int) $user['id']);
        $totalCents = array_sum(array_map('priceInCents', $books));

        // A paid order needs a payment company. Until one is connected only the demo can finish it.
        $isDemo = $totalCents > 0;
        if ($isDemo && env('PAYMENTS_DEMO') !== '1') throw new ApiError(503, 'payment_off');

        $method = $totalCents > 0 ? text($input['method'] ?? '', 20) : 'free';
        return ['id' => 'O-' . saveOrder((int) $user['id'], $books, $totalCents, $method, $isDemo)];
    });
}

/** The wanted book numbers, each one once. */
function bookIdsFrom(array $input): array
{
    $list = is_array($input['books'] ?? null) ? $input['books'] : [];
    $ids = array_values(array_unique(array_map('intval', $list)));
    if (!$ids || count($ids) > 100) throw new ApiError(422, 'bad_request');
    return $ids;
}

/** Reads the books and their prices from the database. All must be on sale and not owned yet. */
function booksToBuy(array $bookIds, int $userId): array
{
    $books = rows(
        'SELECT id, price, free FROM books
         WHERE id IN (' . placeholders($bookIds) . ")
           AND status = 'published' AND deleted_at IS NULL
           AND id NOT IN (SELECT book_id FROM library_items WHERE user_id = ?)",
        [...$bookIds, $userId]
    );
    if (count($books) !== count($bookIds)) throw new ApiError(409, 'cart_changed');
    return $books;
}

function priceInCents(array $book): int
{
    return $book['free'] ? 0 : (int) round((float) $book['price'] * 100);
}

/** 1050 becomes "10.50", the way the tables store money. */
function centsToPrice(int $cents): string
{
    return number_format($cents / 100, 2, '.', '');
}

/** Writes the order, its books, and puts the books in the reader's library. Returns the order code. */
function saveOrder(int $userId, array $books, int $totalCents, string $method, bool $isDemo): string
{
    $code = strtoupper(bin2hex(random_bytes(4)));
    $orderId = insert('orders', [
        'code' => $code,
        'user_id' => $userId,
        'total' => centsToPrice($totalCents),
        'method' => $method,
        'status' => 'paid',
        'demo' => (int) $isDemo,
        'created_at' => now(),
    ]);
    foreach ($books as $book) {
        // The price is copied: if it changes later, old orders still show what was paid.
        insert('order_items', ['order_id' => $orderId, 'book_id' => $book['id'], 'price' => centsToPrice(priceInCents($book))]);
        insert('library_items', ['user_id' => $userId, 'book_id' => $book['id'], 'created_at' => now()]);
    }
    return $code;
}

// ---- favourites and reading ----

function setFavorite(int $bookId, bool $on): void
{
    $user = requireUser();
    run('DELETE FROM favorites WHERE user_id = ? AND book_id = ?', [$user['id'], $bookId]);
    if (!$on) return;
    if (!row('SELECT id FROM books WHERE id = ?', [$bookId])) throw new ApiError(404, 'not_found');
    insert('favorites', ['user_id' => $user['id'], 'book_id' => $bookId, 'created_at' => now()]);
}

function saveProgress(int $bookId): void
{
    $user = requireUser();
    $book = row('SELECT pages FROM books WHERE id = ?', [$bookId]) ?? throw new ApiError(404, 'not_found');
    $page = max(1, min((int) $book['pages'], (int) (body()['page'] ?? 1))); // between 1 and the last page
    transaction(function () use ($user, $bookId, $page) {
        run('DELETE FROM progress WHERE user_id = ? AND book_id = ?', [$user['id'], $bookId]);
        insert('progress', ['user_id' => $user['id'], 'book_id' => $bookId, 'page' => $page, 'updated_at' => now()]);
    });
}

// ---- the contact form ----

/** Anyone may write, without an account. A name, a message and one way to answer are needed. */
function sendMessage(): void
{
    $bucket = 'message|' . visitorIp();
    if (tooManyTries($bucket, 5, 10)) throw new ApiError(429, 'too_many');

    $input = body();
    $message = [
        'name' => text($input['name'] ?? '', 120),
        'email' => text($input['email'] ?? '', 190),
        'phone' => text($input['phone'] ?? '', 40),
        'subject' => text($input['subject'] ?? '', 200),
        'message' => text($input['message'] ?? '', 5000),
    ];
    $canAnswer = $message['email'] !== '' || $message['phone'] !== '';
    if ($message['name'] === '' || $message['message'] === '' || !$canAnswer) throw new ApiError(422, 'required');
    if ($message['email'] !== '' && !filter_var($message['email'], FILTER_VALIDATE_EMAIL)) throw new ApiError(422, 'invalid_email');

    countTry($bucket);
    insert('messages', $message + ['is_read' => 0, 'created_at' => now()]);
}
