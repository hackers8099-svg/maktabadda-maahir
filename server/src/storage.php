<?php
// Files on the disk: pictures (public) and book files (buyers and the admin only).
// Both get a random name, and they live in server/storage, which has no web address of its own.
declare(strict_types=1);

const PICTURES = ROOT . '/storage/media';
const BOOK_FILES = ROOT . '/storage/files';
const PICTURE_NAME = '[a-f0-9]{32}\.(?:jpg|png|webp)';
const PICTURE_TYPES = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
const PICTURE_MAX_BYTES = 5_000_000;

// ---- pictures: covers and the logo ----

/**
 * A picture field, as the website sends it, is one of three things:
 * empty (removed), the address we gave out (unchanged), or a data URL (a new picture).
 * Returns the name of the stored file, or ''.
 */
function storePicture(mixed $value): string
{
    if (!is_string($value) || $value === '') return '';
    if (preg_match('~media/(' . PICTURE_NAME . ')$~', $value, $match)) {
        return is_file(PICTURES . '/' . $match[1]) ? $match[1] : '';
    }

    if (!preg_match('~^data:image/[a-z+]+;base64,(.+)$~s', $value, $match)) throw new ApiError(422, 'bad_image');
    $bytes = base64_decode($match[1], true);
    if ($bytes === false || strlen($bytes) > PICTURE_MAX_BYTES) throw new ApiError(422, 'bad_image');

    // PHP looks inside the picture: the type the browser claims does not count.
    $info = @getimagesizefromstring($bytes);
    $extension = $info ? array_search($info['mime'], PICTURE_TYPES, true) : false;
    if (!$extension) throw new ApiError(422, 'bad_image');

    $name = bin2hex(random_bytes(16)) . '.' . $extension;
    if (file_put_contents(PICTURES . '/' . $name, $bytes) === false) throw new ApiError(500, 'server_error');
    return $name;
}

function removePicture(string $name): void
{
    if (preg_match('~^' . PICTURE_NAME . '$~', $name)) @unlink(PICTURES . '/' . $name);
}

/** A new picture always gets a new name, so browsers may keep this one for a year. */
function sendPicture(string $name): never
{
    $type = PICTURE_TYPES[pathinfo($name, PATHINFO_EXTENSION)];
    sendFile(PICTURES . '/' . $name, $type, 'public, max-age=31536000, immutable');
}

// ---- book files: PDF, EPUB, audio ----

/** Receives one file from the admin. It belongs to no book until the book form is saved. */
function uploadBookFile(): array
{
    requireAdmin();
    removeForgottenUploads();

    $file = $_FILES['file'] ?? null;
    // PHP drops the whole request when it is over post_max_size, so "no file" means too big here.
    if (!$file || in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) throw new ApiError(413, 'file_too_big');
    if ($file['error'] !== UPLOAD_ERR_OK) throw new ApiError(400, 'bad_file');

    [$kind, $type] = bookFileKind($file['tmp_name'], $file['name']);
    $id = bin2hex(random_bytes(16));
    if (!move_uploaded_file($file['tmp_name'], BOOK_FILES . '/' . $id)) throw new ApiError(500, 'server_error');

    $name = text($file['name'], 255);
    $size = (int) $file['size'];
    insert('book_files', ['id' => $id, 'book_id' => null, 'name' => $name, 'kind' => $kind, 'mime' => $type, 'size' => $size, 'created_at' => now()]);
    return ['key' => $id, 'name' => $name, 'kind' => $kind, 'type' => $type, 'size' => $size];
}

/** Files uploaded more than a day ago whose book form was never saved. */
function removeForgottenUploads(): void
{
    foreach (rows('SELECT id FROM book_files WHERE book_id IS NULL AND created_at < ?', [now(-86400)]) as $file) {
        removeBookFile($file['id']);
    }
}

/** What the file really is, from its first bytes. The name alone can lie. Returns [kind, type]. */
function bookFileKind(string $path, string $name): array
{
    $start = (string) file_get_contents($path, false, null, 0, 64);
    $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $isMp3 = str_starts_with($start, 'ID3') || (strlen($start) > 1 && $start[0] === "\xFF" && (ord($start[1]) & 0xE0) === 0xE0);

    return match (true) {
        str_starts_with($start, '%PDF-') => ['PDF', 'application/pdf'],
        str_starts_with($start, "PK\x03\x04") && $extension === 'epub' => ['EPUB', 'application/epub+zip'],
        $isMp3 => ['Audio', 'audio/mpeg'],
        str_starts_with($start, 'OggS') => ['Audio', 'audio/ogg'],
        substr($start, 4, 4) === 'ftyp' && in_array($extension, ['m4a', 'm4b'], true) => ['Audio', 'audio/mp4'],
        str_starts_with($start, 'RIFF') && substr($start, 8, 4) === 'WAVE' => ['Audio', 'audio/wav'],
        default => throw new ApiError(422, 'bad_file'),
    };
}

function removeBookFile(string $id): void
{
    run('DELETE FROM book_files WHERE id = ?', [$id]);
    if (preg_match('/^[a-f0-9]{32}$/', $id)) @unlink(BOOK_FILES . '/' . $id);
}

/** Book files go to people who own the book, and to the admin. */
function sendBookFile(string $id): never
{
    $user = requireUser();
    $file = row('SELECT * FROM book_files WHERE id = ?', [$id]) ?? throw new ApiError(404, 'not_found');
    $owns = $file['book_id'] && row('SELECT book_id FROM library_items WHERE user_id = ? AND book_id = ?', [$user['id'], $file['book_id']]);
    if (!$owns && $user['role'] !== 'admin') throw new ApiError(403, 'forbidden');
    sendFile(BOOK_FILES . '/' . $id, $file['mime'], 'private, no-store');
}

/** Sends a file from the disk and ends the program. $cache says whether browsers may keep a copy. */
function sendFile(string $path, string $type, string $cache): never
{
    if (!is_file($path)) throw new ApiError(404, 'not_found');
    header('Content-Type: ' . $type);
    header('Content-Length: ' . filesize($path));
    header('Cache-Control: ' . $cache);
    readfile($path);
    exit;
}
