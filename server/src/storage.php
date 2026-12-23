<?php
// Pictures (public) and book files (buyers only).
declare(strict_types=1);

const MEDIA = ROOT . '/storage/media';
const FILES = ROOT . '/storage/files';
const MEDIA_NAME = '[a-f0-9]{32}\.(?:jpg|png|webp)';
const MIME = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];

/**
 * A picture field as the website sends it: a new one is a data URL, an unchanged one
 * is the address we gave out, an empty one was removed. Returns the stored file name.
 */
function storePicture(mixed $value): string
{
    if (!is_string($value) || $value === '') return '';
    if (preg_match('~media/(' . MEDIA_NAME . ')$~', $value, $m)) return is_file(MEDIA . '/' . $m[1]) ? $m[1] : '';
    if (!preg_match('~^data:image/[a-z+]+;base64,(.+)$~s', $value, $m)) throw new ApiError(422, 'bad_image');
    $bytes = base64_decode($m[1], true);
    $info = $bytes === false || strlen($bytes) > 5_000_000 ? false : @getimagesizefromstring($bytes);
    $ext = $info ? array_search($info['mime'], MIME, true) : false;
    if (!$ext) throw new ApiError(422, 'bad_image');
    $name = bin2hex(random_bytes(16)) . '.' . $ext;
    if (file_put_contents(MEDIA . '/' . $name, $bytes) === false) throw new ApiError(500, 'server_error');
    return $name;
}
function removePicture(string $name): void
{
    if (preg_match('~^' . MEDIA_NAME . '$~', $name)) @unlink(MEDIA . '/' . $name);
}
function removeBookFile(string $id): void
{
    run('DELETE FROM book_files WHERE id = ?', [$id]);
    if (preg_match('/^[a-f0-9]{32}$/', $id)) @unlink(FILES . '/' . $id);
}

/** Decides what a file is from its first bytes, not from its name. */
function bookFileKind(string $path, string $name): array
{
    $h = (string) file_get_contents($path, false, null, 0, 64);
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    return match (true) {
        str_starts_with($h, '%PDF-') => ['PDF', 'application/pdf'],
        str_starts_with($h, "PK\x03\x04") && $ext === 'epub' => ['EPUB', 'application/epub+zip'],
        str_starts_with($h, 'ID3') || (strlen($h) > 1 && $h[0] === "\xFF" && (ord($h[1]) & 0xE0) === 0xE0) => ['Audio', 'audio/mpeg'],
        str_starts_with($h, 'OggS') => ['Audio', 'audio/ogg'],
        substr($h, 4, 4) === 'ftyp' && in_array($ext, ['m4a', 'm4b'], true) => ['Audio', 'audio/mp4'],
        str_starts_with($h, 'RIFF') && substr($h, 8, 4) === 'WAVE' => ['Audio', 'audio/wav'],
        default => throw new ApiError(422, 'bad_file'),
    };
}

function uploadBookFile(): array
{
    // Uploads whose form was never saved.
    foreach (rows('SELECT id FROM book_files WHERE book_id IS NULL AND created_at < ?', [now(-86400)]) as $old) removeBookFile($old['id']);

    $f = $_FILES['file'] ?? null;
    // PHP drops the whole request when it is over post_max_size, so "no file" means too big here.
    if (!$f || in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) throw new ApiError(413, 'file_too_big');
    if ($f['error'] !== UPLOAD_ERR_OK) throw new ApiError(400, 'bad_file');
    [$kind, $mime] = bookFileKind($f['tmp_name'], $f['name']);
    $id = bin2hex(random_bytes(16));
    if (!move_uploaded_file($f['tmp_name'], FILES . '/' . $id)) throw new ApiError(500, 'server_error');
    $name = text($f['name'], 255);
    insert('book_files', ['id' => $id, 'book_id' => null, 'name' => $name, 'kind' => $kind, 'mime' => $mime, 'size' => (int) $f['size'], 'created_at' => now()]);
    return ['key' => $id, 'name' => $name, 'kind' => $kind, 'type' => $mime, 'size' => (int) $f['size']];
}

function sendFile(string $path, string $mime, string $cache): never
{
    if (!is_file($path)) throw new ApiError(404, 'not_found');
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . filesize($path));
    header('Cache-Control: ' . $cache);
    readfile($path);
    exit;
}

/** Book files go to people who own the book, and to the admin. */
function sendBookFile(string $id): never
{
    $user = needUser();
    $f = row('SELECT * FROM book_files WHERE id = ?', [$id]) ?? throw new ApiError(404, 'not_found');
    $owns = $f['book_id'] && row('SELECT 1 AS x FROM library_items WHERE user_id = ? AND book_id = ?', [$user['id'], $f['book_id']]);
    if (!$owns && $user['role'] !== 'admin') throw new ApiError(403, 'forbidden');
    sendFile(FILES . '/' . $id, $f['mime'], 'private, no-store');
}
