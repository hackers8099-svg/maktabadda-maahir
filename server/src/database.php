<?php
// Talking to MySQL. Values always travel apart from the SQL text (the "?" marks),
// so nothing a visitor types can become an SQL command.
declare(strict_types=1);

/** The connection. It is opened the first time it is needed and reused until the request ends. */
function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;

    $url = parse_url(env('DATABASE_URL', 'mysql://root:@127.0.0.1:3306/maktabad'));
    $address = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $url['host'], $url['port'] ?? 3306, trim($url['path'], '/'));
    try {
        $pdo = new PDO($address, rawurldecode($url['user'] ?? 'root'), rawurldecode($url['pass'] ?? ''), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,      // a failed command throws
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, // rows as ['column' => value]
            PDO::ATTR_EMULATE_PREPARES => false,              // MySQL itself keeps SQL and values apart
        ]);
    } catch (PDOException $e) {
        error_log('Database: ' . $e->getMessage()); // the details stay in the server's log
        throw new ApiError(503, 'db_down');
    }
    return $pdo;
}

/** Runs one SQL command. Every other function here uses it. */
function run(string $sql, array $values = []): PDOStatement
{
    $statement = db()->prepare($sql);
    $statement->execute($values);
    return $statement;
}

/** All the rows found. */
function rows(string $sql, array $values = []): array
{
    return run($sql, $values)->fetchAll();
}

/** The first row found, or null. */
function row(string $sql, array $values = []): ?array
{
    return run($sql, $values)->fetch() ?: null;
}

/** Adds a row from ['column' => value] and returns its id. */
function insert(string $table, array $data): int
{
    $columns = implode(',', array_keys($data));
    run("INSERT INTO $table ($columns) VALUES (" . placeholders($data) . ')', array_values($data));
    return (int) db()->lastInsertId();
}

/** Changes the columns in $data, in the rows that match $where. */
function update(string $table, array $data, string $where, array $whereValues): void
{
    $changes = implode(',', array_map(fn ($column) => "$column = ?", array_keys($data)));
    run("UPDATE $table SET $changes WHERE $where", [...array_values($data), ...$whereValues]);
}

/** Does all of $work or none of it: any error puts the database back as it was. */
function transaction(callable $work): mixed
{
    db()->beginTransaction();
    try {
        $result = $work();
        db()->commit();
        return $result;
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}

/** "?,?,?" with one mark for each item. */
function placeholders(array $list): string
{
    return implode(',', array_fill(0, count($list), '?'));
}
