<?php
// The base of the server: settings, errors and time. It also loads the three groups of helpers,
// so any program that needs them (the API, the tools in bin/) only requires this one file.
declare(strict_types=1);

const ROOT = __DIR__ . '/..';
const LANGS = ['ar', 'en', 'so'];

require __DIR__ . '/database.php';
require __DIR__ . '/request.php';
require __DIR__ . '/auth.php';

/** An error the website knows how to show: an HTTP status and a key that the website translates. */
final class ApiError extends Exception
{
    public function __construct(public readonly int $status, public readonly string $key)
    {
        parent::__construct($key);
    }
}

/** One setting. A real environment variable wins over the line in server/.env. */
function env(string $key, string $default = ''): string
{
    static $settings = null; // the file is read once per request
    if ($settings === null) $settings = readEnvFile(ROOT . '/.env');

    $real = getenv($key);
    if ($real !== false) return $real;
    return $settings[$key] ?? $default;
}

/** Reads lines such as  NAME="value"  and skips everything else (empty lines, # notes). */
function readEnvFile(string $file): array
{
    if (!is_file($file)) return [];
    $settings = [];
    foreach (file($file, FILE_IGNORE_NEW_LINES) as $line) {
        if (preg_match('/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/', $line, $match)) {
            $settings[$match[1]] = trim($match[2], "\"'");
        }
    }
    return $settings;
}

// ---- time: stored in UTC, sent to the website as milliseconds ----

function now(int $plusSeconds = 0): string
{
    return gmdate('Y-m-d H:i:s', time() + $plusSeconds);
}

function toMilliseconds(string $utc): int
{
    return strtotime($utc . ' UTC') * 1000;
}
