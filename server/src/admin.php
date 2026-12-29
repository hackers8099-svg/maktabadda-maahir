<?php
// The admin panel. Every function here that answers an address starts with requireAdmin().
declare(strict_types=1);

// ---- books ----

/** Adds a book ($id is null) or changes one. */
function saveBook(?int $id): array
{
    requireAdmin();
    $input = body();
    $oldCover = '';
    if ($id) {
        $old = row('SELECT cover FROM books WHERE id = ? AND deleted_at IS NULL', [$id]) ?? throw new ApiError(404, 'not_found');
        $oldCover = $old['cover'];
    }
    $data = bookDataFrom($input);
    $data['cover'] = storePicture($input['cover'] ?? '');
    $fileIds = fileIdsFrom($input);

    [$id, $removedFiles] = transaction(function () use ($id, $data, $fileIds) {
        if ($id) update('books', $data, 'id = ?', [$id]);
        else $id = insert('books', $data + ['created_at' => now()]);
        return [$id, attachFiles($id, $fileIds)];
    });

    // Files are deleted last, when the database has accepted everything.
    foreach ($removedFiles as $fileId) removeBookFile($fileId);
    if ($oldCover !== $data['cover']) removePicture($oldCover);
    return ['id' => $id];
}

/** Checks the book form and returns the columns to store. */
function bookDataFrom(array $input): array
{
    $title = threeLanguages($input['title'] ?? null, 255);
    if (implode('', $title) === '') throw new ApiError(422, 'required'); // one language is enough

    $free = !empty($input['free']);
    $price = $free ? 0.0 : round((float) ($input['price'] ?? 0), 2);
    if (!$free && ($price <= 0 || $price > 99999)) throw new ApiError(422, 'bad_price');

    $category = text($input['category'] ?? '', 40);
    $categoryExists = $category !== '' && row('SELECT id FROM categories WHERE id = ?', [$category]);

    return languageColumns('title', $title)
        + languageColumns('author', threeLanguages($input['author'] ?? null, 255))
        + languageColumns('description', threeLanguages($input['description'] ?? null, 10000))
        + [
            'category_id' => $categoryExists ? $category : null,
            'price' => number_format($price, 2, '.', ''),
            'free' => (int) $free,
            'pages' => max(1, min(100000, (int) ($input['pages'] ?? 1))),
            'preview_pages' => max(0, min(1000, (int) ($input['previewPages'] ?? 0))),
            'color_1' => colorFrom($input, 'c1', '#ff8a00'),
            'color_2' => colorFrom($input, 'c2', '#5e2a0d'),
            'color_ink' => colorFrom($input, 'ink', '#fff4e2'),
            'status' => ($input['status'] ?? '') === 'published' ? 'published' : 'draft',
        ];
}

/** A colour such as #ff8a00, or the usual one when it is not valid. */
function colorFrom(array $input, string $name, string $default): string
{
    $color = (string) ($input['colors'][$name] ?? '');
    return preg_match('/^#[0-9a-f]{6}$/i', $color) ? $color : $default;
}

/** The ids of the files the form still shows. */
function fileIdsFrom(array $input): array
{
    $files = is_array($input['files'] ?? null) ? $input['files'] : [];
    return array_values(array_filter(array_column($files, 'key'), 'is_string'));
}

/** Gives newly uploaded files to the book. Returns the ids of its files that the admin took away. */
function attachFiles(int $bookId, array $fileIds): array
{
    foreach ($fileIds as $fileId) {
        run('UPDATE book_files SET book_id = ? WHERE id = ? AND book_id IS NULL', [$bookId, $fileId]);
    }
    $all = array_column(rows('SELECT id FROM book_files WHERE book_id = ?', [$bookId]), 'id');
    return array_diff($all, $fileIds);
}

function deleteBook(int $id): void
{
    requireAdmin();
    $book = row('SELECT cover FROM books WHERE id = ? AND deleted_at IS NULL', [$id]) ?? throw new ApiError(404, 'not_found');

    $sold = row('SELECT book_id FROM library_items WHERE book_id = ?', [$id]) || row('SELECT book_id FROM order_items WHERE book_id = ?', [$id]);
    if ($sold) {
        // People paid for it: take it out of the shop, keep it in their libraries.
        update('books', ['deleted_at' => now()], 'id = ?', [$id]);
        return;
    }
    foreach (rows('SELECT id FROM book_files WHERE book_id = ?', [$id]) as $file) removeBookFile($file['id']);
    run('DELETE FROM books WHERE id = ?', [$id]);
    removePicture($book['cover']);
}

// ---- categories ----

/** Adds a category ($id is null) or renames one. */
function saveCategory(?string $id): array
{
    requireAdmin();
    $name = threeLanguages(body()['name'] ?? null, 120);
    if (implode('', $name) === '') throw new ApiError(422, 'required');

    if ($id !== null) {
        if (!row('SELECT id FROM categories WHERE id = ?', [$id])) throw new ApiError(404, 'not_found');
        update('categories', languageColumns('name', $name), 'id = ?', [$id]);
        return ['id' => $id];
    }
    $id = 'cat-' . bin2hex(random_bytes(4));
    $last = row('SELECT MAX(sort) AS n FROM categories');
    insert('categories', ['id' => $id, 'sort' => (int) $last['n'] + 1] + languageColumns('name', $name));
    return ['id' => $id];
}

/** The books of the category stay, without a category (the table's foreign key does that). */
function deleteCategory(string $id): void
{
    requireAdmin();
    run('DELETE FROM categories WHERE id = ?', [$id]);
}

// ---- site settings ----

function saveSettings(): void
{
    requireAdmin();
    $input = body();
    $oldLogo = siteSettings()['logo'] ?? '';

    $settings = settingsFrom($input);
    $logo = storePicture($input['logo'] ?? '');
    $settings['logo'] = $logo === '' ? '' : 'media/' . $logo;

    update('settings', ['value' => json_encode($settings, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)], "id = 'site'", []);
    if ($oldLogo !== $settings['logo']) removePicture(basename($oldLogo));
}

/** Only the fields named here are kept, each one cleaned and cut to its longest length. */
function settingsFrom(array $input): array
{
    $settings = [];
    foreach (['name' => 120, 'sub' => 200, 'heroTitle' => 200, 'heroSub' => 500, 'about' => 5000] as $field => $max) {
        $settings[$field] = threeLanguages($input[$field] ?? null, $max);
    }

    $settings['stats'] = array_map(
        fn ($stat) => ['value' => text($stat['value'] ?? '', 20), 'label' => threeLanguages($stat['label'] ?? null, 80)],
        listFrom($input, 'stats', 8)
    );
    $settings['faq'] = array_map(
        fn ($item) => ['q' => threeLanguages($item['q'] ?? null, 300), 'a' => threeLanguages($item['a'] ?? null, 3000)],
        listFrom($input, 'faq', 40)
    );

    $contact = is_array($input['contact'] ?? null) ? $input['contact'] : [];
    $settings['contact'] = [
        'phone' => text($contact['phone'] ?? '', 40),
        'whatsapp' => text($contact['whatsapp'] ?? '', 40),
        'email' => text($contact['email'] ?? '', 190),
        'address' => threeLanguages($contact['address'] ?? null, 300),
    ];

    $social = is_array($input['social'] ?? null) ? $input['social'] : [];
    foreach (['facebook', 'instagram', 'youtube', 'telegram', 'x', 'tiktok'] as $site) {
        $settings['social'][$site] = webLink($social[$site] ?? '');
    }
    $appLinks = is_array($input['appLinks'] ?? null) ? $input['appLinks'] : [];
    foreach (['play', 'appstore'] as $store) $settings['appLinks'][$store] = webLink($appLinks[$store] ?? '');

    $settings['heroBookId'] = (int) ($input['heroBookId'] ?? 0);
    $settings['weekBookId'] = (int) ($input['weekBookId'] ?? 0);
    return $settings;
}

/** A list of objects from the request, at most $max of them. */
function listFrom(array $input, string $field, int $max): array
{
    $list = is_array($input[$field] ?? null) ? $input[$field] : [];
    return array_slice(array_values(array_filter($list, 'is_array')), 0, $max);
}

// ---- messages from the contact form ----

function markMessage(int $id): void
{
    requireAdmin();
    update('messages', ['is_read' => empty(body()['read']) ? 0 : 1], 'id = ?', [$id]);
}

function deleteMessage(int $id): void
{
    requireAdmin();
    run('DELETE FROM messages WHERE id = ?', [$id]);
}
