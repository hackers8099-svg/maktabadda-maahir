<?php
header('Content-Type: application/json');
require '../config/config.php';

// READ ALL: every book, or only the books that match the search
function readAll($conn) {
    $search = clean($conn, 'search');
    $sql = "SELECT id, title, author, price,
                   (SELECT COUNT(*) FROM files WHERE book_id = books.id AND type = 'cover') AS has_cover
            FROM books
            WHERE title LIKE '%$search%' OR author LIKE '%$search%'
            ORDER BY id DESC";
    $result = $conn->query($sql);

    $books = [];
    while ($row = $result->fetch_assoc()) {
        $books[] = $row;
    }
    return ['status' => true, 'message' => count($books) . ' books found', 'data' => $books];
}

// READ ONE: the details of one book
function readOne($conn) {
    $id      = (int) ($_POST['id'] ?? 0);
    $user_id = (int) ($_SESSION['user_id'] ?? 0);

    // "owned" is 1 when this user already bought the book
    $sql = "SELECT id, title, author, description, price,
                   (SELECT COUNT(*) FROM files WHERE book_id = $id AND type = 'cover') AS has_cover,
                   (SELECT COUNT(*) FROM purchases WHERE book_id = $id AND user_id = $user_id) AS owned
            FROM books WHERE id = $id";
    $result = $conn->query($sql);
    if ($result->num_rows == 0) {
        return ['status' => false, 'message' => 'Book not found'];
    }
    return ['status' => true, 'message' => 'Book found', 'data' => $result->fetch_assoc()];
}

// SAVE: add a new book (id is empty) or update an old one
function saveBook($conn) {
    if (!isAdmin()) {
        return ['status' => false, 'message' => 'Access denied: admins only'];
    }

    // Read the form
    $id          = (int) ($_POST['id'] ?? 0);
    $title       = clean($conn, 'title');
    $author      = clean($conn, 'author');
    $description = clean($conn, 'description');
    $price       = $_POST['price'] ?? '';

    // Check the input
    if ($title == '' || $author == '') {
        return ['status' => false, 'message' => 'Title and author are required'];
    }
    if (!is_numeric($price) || $price < 0 || $price > 9999) {
        return ['status' => false, 'message' => 'Price must be a number from 0 to 9999'];
    }
    if ($id == 0 && empty($_FILES['book']['name'])) {
        return ['status' => false, 'message' => 'Please choose the PDF file of the book'];
    }
    if (!isFileAllowed('cover', ['jpg', 'jpeg', 'png']) || !isFileAllowed('book', ['pdf'])) {
        return ['status' => false, 'message' => 'The cover must be JPG or PNG, and the book must be PDF'];
    }

    // Save the information of the book
    $price = (float) $price;
    if ($id == 0) {
        $sql = "INSERT INTO books (title, author, description, price)
                VALUES ('$title', '$author', '$description', $price)";
    } else {
        $sql = "UPDATE books SET title = '$title', author = '$author',
                description = '$description', price = $price WHERE id = $id";
    }
    if (!$conn->query($sql)) {
        return ['status' => false, 'message' => 'Saving failed'];
    }
    if ($id == 0) {
        $id = $conn->insert_id;
    }

    // Save the files that were chosen
    if (!saveFile($conn, $id, 'cover') || !saveFile($conn, $id, 'book')) {
        return ['status' => false, 'message' => 'The book was saved, but the file was not'];
    }
    return ['status' => true, 'message' => 'Book saved successfully'];
}

// DELETE: remove a book that nobody bought
function deleteBook($conn) {
    if (!isAdmin()) {
        return ['status' => false, 'message' => 'Access denied: admins only'];
    }
    $id = (int) ($_POST['id'] ?? 0);

    // Buyers must keep the books they paid for
    $check = $conn->query("SELECT id FROM purchases WHERE book_id = $id");
    if ($check->num_rows > 0) {
        return ['status' => false, 'message' => 'This book has buyers, so it cannot be deleted'];
    }

    // The files are deleted with the book (ON DELETE CASCADE)
    $conn->query("DELETE FROM books WHERE id = $id");
    if ($conn->affected_rows == 0) {
        return ['status' => false, 'message' => 'Book not found'];
    }
    return ['status' => true, 'message' => 'Book deleted successfully'];
}

// Check the type of a chosen file. No file chosen is also allowed
function isFileAllowed($type, $extensions) {
    if (empty($_FILES[$type]['name'])) {
        return true;
    }
    $extension = strtolower(pathinfo($_FILES[$type]['name'], PATHINFO_EXTENSION));
    return $_FILES[$type]['error'] == 0 && in_array($extension, $extensions);
}

// Save a chosen file (cover or book) in the database
function saveFile($conn, $book_id, $type) {
    if (empty($_FILES[$type]['name'])) {
        return true;
    }

    // Remove the old file
    $conn->query("DELETE FROM files WHERE book_id = $book_id AND type = '$type'");

    // MySQL accepts about 1 MB in one query, so the file is saved in small parts
    $content = file_get_contents($_FILES[$type]['tmp_name']);
    foreach (str_split($content, 500000) as $part) {
        $part = $conn->real_escape_string($part);
        if (!$conn->query("INSERT INTO files (book_id, type, content) VALUES ($book_id, '$type', '$part')")) {
            return false;
        }
    }
    return true;
}

// Run the function that the page asked for
$action  = $_POST['action'] ?? '';
$allowed = ['readAll', 'readOne', 'saveBook', 'deleteBook'];
if (in_array($action, $allowed)) {
    $response = $action($conn);
} else {
    $response = ['status' => false, 'message' => 'Invalid action'];
}
echo json_encode($response);
$conn->close();
