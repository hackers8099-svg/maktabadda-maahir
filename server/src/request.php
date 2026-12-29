<?php
// Reading what the browser sent. Nothing from it is trusted: every value goes through one of these.
declare(strict_types=1);

/** The JSON of the request, as an array. */
function body(): array
{
    static $body = null;
    if ($body === null) {
        $body = json_decode(file_get_contents('php://input') ?: '[]', true);
        if (!is_array($body)) throw new ApiError(400, 'bad_request');
    }
    return $body;
}

/** Text without spaces around it, cut to $max characters. Anything that is not text becomes ''. */
function text(mixed $value, int $max): string
{
    if (!is_string($value) && !is_int($value) && !is_float($value)) return '';
    return mb_substr(trim((string) $value), 0, $max, 'UTF-8');
}

/** Only web links. Anything else, such as javascript:, becomes ''. */
function webLink(mixed $value): string
{
    $link = text($value, 500);
    return preg_match('~^https?://~i', $link) ? $link : '';
}

// ---- texts in three languages ----
// The website uses  title: {ar, en, so}  and the tables use  title_ar, title_en, title_so.

/** {ar, en, so} from the request. A missing language becomes ''. */
function threeLanguages(mixed $value, int $max): array
{
    $texts = [];
    foreach (LANGS as $lang) $texts[$lang] = text(is_array($value) ? ($value[$lang] ?? '') : '', $max);
    return $texts;
}

/** Website to table: languageColumns('title', {ar, en, so}) gives title_ar, title_en, title_so. */
function languageColumns(string $name, array $texts): array
{
    $columns = [];
    foreach (LANGS as $lang) $columns[$name . '_' . $lang] = $texts[$lang];
    return $columns;
}

/** Table to website: the opposite of languageColumns(). */
function languagesFromRow(array $row, string $name): array
{
    $texts = [];
    foreach (LANGS as $lang) $texts[$lang] = $row[$name . '_' . $lang];
    return $texts;
}

// ---- too many tries ----
// A "bucket" names what is counted, for example  login|email|address.  Only its hash is stored.

function visitorIp(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '';
}

/** Were there already $max tries in the last $minutes? */
function tooManyTries(string $bucket, int $max, int $minutes): bool
{
    $found = row('SELECT COUNT(*) AS n FROM rate_hits WHERE bucket = ? AND created_at > ?', [hash('sha256', $bucket), now(-60 * $minutes)]);
    return (int) $found['n'] >= $max;
}

/** Counts one try. Tries older than a day are removed on the way. */
function countTry(string $bucket): void
{
    run('DELETE FROM rate_hits WHERE created_at < ?', [now(-86400)]);
    insert('rate_hits', ['bucket' => hash('sha256', $bucket), 'created_at' => now()]);
}
