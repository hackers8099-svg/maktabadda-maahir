<?php
// Email, through any SMTP account (.env: SMTP_URL, SMTP_USER, SMTP_PASSWORD, MAIL_FROM).
// With MAIL_DEMO=1 nothing is sent: the message is written to storage/mail-demo.txt.
declare(strict_types=1);

const MAIL_DEMO_FILE = ROOT . '/storage/mail-demo.txt';

const RESET_MAIL = [
    'ar' => ['subject' => 'رمز تغيير كلمة المرور', 'text' => 'استخدم هذا الرمز لتغيير كلمة المرور:', 'end' => 'ينتهي الرمز بعد {n} دقيقة. إذا لم تطلبه فتجاهل هذه الرسالة، ولا تعطِ الرمز لأحد.'],
    'en' => ['subject' => 'Your password reset code', 'text' => 'Use this code to change your password:', 'end' => 'The code stops working after {n} minutes. If you did not ask for it, ignore this email. Never give the code to anyone.'],
    'so' => ['subject' => 'Koodka beddelidda furaha sirta', 'text' => 'Koodkan ku beddel furahaaga sirta ah:', 'end' => 'Koodku wuxuu dhacayaa {n} daqiiqo kaddib. Haddii aanad codsan, iska dhaaf iimaylkan. Koodka cidna ha siin.'],
];

function mailDemo(): bool
{
    return env('MAIL_DEMO') === '1';
}

/** Can the "forgot password" page work at all? */
function mailReady(): bool
{
    return mailDemo() || (env('SMTP_URL') !== '' && env('MAIL_FROM') !== '');
}

// ---- the message with the code ----

function sendResetCode(string $to, string $code, string $lang): void
{
    $words = RESET_MAIL[$lang];
    $end = str_replace('{n}', (string) RESET_MINUTES, $words['end']);
    $names = siteSettings()['name'] ?? [];
    $site = ($names[$lang] ?? '') ?: (($names['ar'] ?? '') ?: 'Maktabat Almahir');

    $plain = "{$words['text']}\r\n\r\n$code\r\n\r\n$end\r\n\r\n$site";
    sendMail($to, $site, $words['subject'], $plain, resetHtml($lang, $site, $words['text'], $code, $end));
}

/** The same message as a small page in the site's colours. */
function resetHtml(string $lang, string $site, string $text, string $code, string $end): string
{
    $safe = fn (string $s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $dir = $lang === 'ar' ? 'rtl' : 'ltr';
    return "<!doctype html><html lang=\"$lang\" dir=\"$dir\"><body style=\"margin:0;padding:24px;background:#fff8ee;font-family:Arial,sans-serif;color:#5e2a0d\">"
        . "<div dir=\"$dir\" style=\"max-width:440px;margin:auto;padding:28px;background:#ffffff;border-radius:16px;border-top:6px solid #ff8a00\">"
        . "<h2 style=\"margin:0 0 16px\">{$safe($site)}</h2><p style=\"font-size:16px\">{$safe($text)}</p>"
        . "<p dir=\"ltr\" style=\"margin:20px 0;font-size:34px;font-weight:bold;letter-spacing:8px;text-align:center\">$code</p>"
        . "<p style=\"font-size:14px;line-height:1.6\">{$safe($end)}</p></div></body></html>";
}

// ---- sending ----

function sendMail(string $to, string $fromName, string $subject, string $text, string $html): void
{
    if (mailDemo()) {
        file_put_contents(MAIL_DEMO_FILE, now() . " UTC\nTo: $to\nSubject: $subject\n\n$text\n", LOCK_EX);
        return;
    }
    $from = env('MAIL_FROM');
    deliver($from, $to, mailSource($from, $fromName, $to, $subject, $text, $html));
}

/** The email as it travels: headers, then the plain text and the HTML. The reader's program picks one. */
function mailSource(string $from, string $fromName, string $to, string $subject, string $text, string $html): string
{
    $boundary = 'mk' . bin2hex(random_bytes(12)); // separates the two parts
    // Headers may not hold line breaks: someone could use them to add headers of their own.
    $word = fn (string $s) => mb_encode_mimeheader(preg_replace('/[\x00-\x1f\x7f]+/', ' ', $s), 'UTF-8', 'B', "\r\n");
    $part = fn (string $type, string $content) => "--$boundary\r\nContent-Type: $type; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($content)) . "\r\n";

    $headers = implode("\r\n", [
        'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
        'From: ' . $word($fromName) . " <$from>",
        "To: <$to>",
        'Subject: ' . $word($subject),
        'Message-ID: <' . bin2hex(random_bytes(16)) . strstr($from, '@') . '>',
        'MIME-Version: 1.0',
        "Content-Type: multipart/alternative; boundary=\"$boundary\"",
    ]);
    return "$headers\r\n\r\n" . $part('text/plain', $text) . $part('text/html', $html) . "--$boundary--\r\n";
}

/** Hands the email to the SMTP server. */
function deliver(string $from, string $to, string $source): void
{
    $stream = fopen('php://temp', 'r+'); // curl reads the email from a stream
    fwrite($stream, $source);
    rewind($stream);

    $url = env('SMTP_URL');
    $isLocal = in_array(parse_url($url, PHP_URL_HOST), ['127.0.0.1', 'localhost'], true);
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_PROTOCOLS => CURLPROTO_SMTP | CURLPROTO_SMTPS,
        CURLOPT_USE_SSL => $isLocal ? CURLUSESSL_TRY : CURLUSESSL_ALL, // never send the password unencrypted
        CURLOPT_MAIL_FROM => "<$from>",
        CURLOPT_MAIL_RCPT => ["<$to>"],
        CURLOPT_UPLOAD => true,
        CURLOPT_INFILE => $stream,
        CURLOPT_INFILESIZE => strlen($source),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 20,
    ]);
    if (env('SMTP_USER') !== '') {
        curl_setopt($curl, CURLOPT_USERNAME, env('SMTP_USER'));
        curl_setopt($curl, CURLOPT_PASSWORD, env('SMTP_PASSWORD'));
    }
    if (curl_exec($curl) === false) {
        error_log('Email: ' . curl_error($curl)); // no address, no code
        throw new ApiError(503, 'mail_failed');
    }
}
