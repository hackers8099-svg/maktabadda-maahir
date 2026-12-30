<?php
header('Content-Type: application/json');
require '../config/config.php';

// BUY: add a book to the user's library
function buyBook($conn) {
    if (!isLoggedIn()) {
        return ['status' => false, 'message' => 'Please log in first'];
    }
    $user_id = (int) $_SESSION['user_id'];
    $book_id = (int) ($_POST['book_id'] ?? 0);

    // Read the price from the database, never from the page
    $result = $conn->query("SELECT price FROM books WHERE id = $book_id");
    if ($result->num_rows == 0) {
        return ['status' => false, 'message' => 'Book not found'];
    }
    $price = $result->fetch_assoc()['price'];

    // The same user cannot buy the same book twice (UNIQUE in the table)
    $sql = "INSERT INTO purchases (user_id, book_id, price) VALUES ($user_id, $book_id, $price)";
    if ($conn->query($sql)) {
        return ['status' => true, 'message' => 'The book was added to your library'];
    }
    return ['status' => false, 'message' => 'You already have this book'];
}

// MY BOOKS: the books that this user bought
function myBooks($conn) {
    if (!isLoggedIn()) {
        return ['status' => false, 'message' => 'Please log in first'];
    }
    $user_id = (int) $_SESSION['user_id'];
    $sql = "SELECT books.id, title, author, purchases.price,
                   (SELECT COUNT(*) FROM files WHERE book_id = books.id AND type = 'cover') AS has_cover
            FROM purchases JOIN books ON books.id = purchases.book_id
            WHERE user_id = $user_id
            ORDER BY purchases.id DESC";
    $result = $conn->query($sql);

    $books = [];
    while ($row = $result->fetch_assoc()) {
        $books[] = $row;
    }
    return ['status' => true, 'message' => count($books) . ' books found', 'data' => $books];
}

// Run the function that the page asked for
$action  = $_POST['action'] ?? '';
$allowed = ['buyBook', 'myBooks'];
if (in_array($action, $allowed)) {
    $response = $action($conn);
} else {
    $response = ['status' => false, 'message' => 'Invalid action'];
}
echo json_encode($response);
$conn->close();
