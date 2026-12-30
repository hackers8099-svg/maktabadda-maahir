<?php
// Sends a cover or a book from the database to the browser
// Example: file.php?id=5&type=cover
require '../config/config.php';

$id   = (int) ($_GET['id'] ?? 0);
$type = ($_GET['type'] ?? '') == 'book' ? 'book' : 'cover';

// Everyone can see covers, but only buyers and the admin can open the book
if ($type == 'book' && !isAdmin()) {
    $user_id = (int) ($_SESSION['user_id'] ?? 0);
    $check = $conn->query("SELECT id FROM purchases WHERE user_id = $user_id AND book_id = $id");
    if ($check->num_rows == 0) {
        http_response_code(403);
        die('Access denied: buy this book first');
    }
}

// Get the parts of the file in the right order
$result = $conn->query("SELECT content FROM files WHERE book_id = $id AND type = '$type' ORDER BY id");
if ($result->num_rows == 0) {
    http_response_code(404);
    die('File not found');
}

// Send the parts one after another
header('Content-Type: ' . ($type == 'book' ? 'application/pdf' : 'image/jpeg'));
while ($row = $result->fetch_assoc()) {
    echo $row['content'];
}
$conn->close();
