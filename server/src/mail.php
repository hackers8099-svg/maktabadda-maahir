<?php
// Sends email through any SMTP account (.env: SMTP_URL, SMTP_USER, SMTP_PASSWORD, MAIL_FROM).
declare(strict_types=1);

const MAIL_DEMO_FILE = ROOT . '/storage/mail-demo.txt';

const RESET_MAIL = [
    'ar' => ['subject' => 'رمز تغيير كلمة المرور', 'text' => 'استخدم هذا الرمز لتغيير كلمة المرور:', 'end' => 'ينتهي الرمز بعد {n} دقيقة. إذا لم تطلبه فتجاهل هذه الرسالة، ولا تعطِ الرمز لأحد.'],
    'en' => ['subject' => 'Your password reset code', 'text' => 'Use this code to change your password:', 'end' => 'The code stops working after {n} minutes. If you did not ask for it, ignore this email. Never give the code to anyone.'],
    'so' => ['subject' => 'Koodka beddelidda furaha sirta', 'text' => 'Koodkan ku beddel furahaaga sirta ah:', 'end' => 'Koodku wuxuu dhacayaa {n} daqiiqo kaddib. Haddii aanad codsan, iska dhaaf iimaylkan. Koodka cidna ha siin.'],
];

function mailDemo(): bool { return env('MAIL_DEMO') === '1'; }
function mailReady(): bool { return mailDemo() || (env('SMTP_URL') !== '' && env('MAIL_FROM') !== ''); }

function sendResetCode(string $to, string $code, string $lang): void
{
    $m = RESET_MAIL[$lang];
    $end = str_replace('{n}', (string) RESET_MINUTES, $m['end']);
    $names = siteSettings()['name'] ?? [];
    $site = ($names[$lang] ?? '') ?: (($names['ar'] ?? '') ?: 'Maktabat Almahir');
    $h = fn (string $s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $dir = $lang === 'ar' ? 'rtl' : 'ltr';
    $html = "<!doctype html><html lang=\"$lang\" dir=\"$dir\"><body style=\"margin:0;padding:24px;background:#fff8ee;font-family:Arial,sans-serif;color:#5e2a0d\">"
        . "<div dir=\"$dir\" style=\"max-width:440px;margin:auto;padding:28px;background:#ffffff;border-radius:16px;border-top:6px solid #ff8a00\">"
        . "<h2 style=\"margin:0 0 16px\">{$h($site)}</h2><p style=\"font-size:16px\">{$h($m['text'])}</p>"
        . "<p dir=\"ltr\" style=\"margin:20px 0;font-size:34px;font-weight:bold;letter-spacing:8px;text-align:center\">$code</p>"
        . "<p style=\"font-size:14px;line-height:1.6\">{$h($end)}</p></div></body></html>";
    sendMail($to, $site, $m['subject'], "{$m['text']}\r\n\r\n$code\r\n\r\n$end\r\n\r\n$site", $html);
}

function sendMail(string $to, string $fromName, string $subject, string $text, string $html): void
{
    if (mailDemo()) { // for trying things on your own computer: nothing is sent
        file_put_contents(MAIL_DEMO_FILE, now() . " UTC\nTo: $to\nSubject: $subject\n\n$text\n", LOCK_EX);
        return;
    }
    $from = env('MAIL_FROM');
    $part = 'mk' . bin2hex(random_bytes(12));
    $word = fn (string $s) => mb_encode_mimeheader(preg_replace('/[\x00-\x1f\x7f]+/', ' ', $s), 'UTF-8', 'B', "\r\n");
    $body = fn (string $type, string $s) => "--$part\r\nContent-Type: $type; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($s)) . "\r\n";
    $mail = implode("\r\n", [
        'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
        'From: ' . $word($fromName) . " <$from>",
        "To: <$to>",
        'Subject: ' . $word($subject),
        'Message-ID: <' . bin2hex(random_bytes(16)) . strstr($from, '@') . '>',
        'MIME-Version: 1.0',
        "Content-Type: multipart/alternative; boundary=\"$part\"",
    ]) . "\r\n\r\n" . $body('text/plain', $text) . $body('text/html', $html) . "--$part--\r\n";

    $url = env('SMTP_URL');
    $local = in_array(parse_url($url, PHP_URL_HOST), ['127.0.0.1', 'localhost'], true);
    $stream = fopen('php://temp', 'r+');
    fwrite($stream, $mail);
    rewind($stream);
    $c = curl_init($url);
    curl_setopt_array($c, [
        CURLOPT_PROTOCOLS => CURLPROTO_SMTP | CURLPROTO_SMTPS,
        CURLOPT_USE_SSL => $local ? CURLUSESSL_TRY : CURLUSESSL_ALL, // never send the password unencrypted
        CURLOPT_MAIL_FROM => "<$from>",
        CURLOPT_MAIL_RCPT => ["<$to>"],
        CURLOPT_UPLOAD => true,
        CURLOPT_INFILE => $stream,
        CURLOPT_INFILESIZE => strlen($mail),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 20,
    ]);
    if (env('SMTP_USER') !== '') {
        curl_setopt($c, CURLOPT_USERNAME, env('SMTP_USER'));
        curl_setopt($c, CURLOPT_PASSWORD, env('SMTP_PASSWORD'));
    }
    $ok = curl_exec($c) !== false;
    if (!$ok) error_log('Email: ' . curl_error($c)); // no address, no code
    if (!$ok) throw new ApiError(503, 'mail_failed');
}
