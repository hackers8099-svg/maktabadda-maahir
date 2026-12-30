<?php
// Start the session, so every page knows who is logged in
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);

// Return query errors as false instead of stopping the page
mysqli_report(MYSQLI_REPORT_OFF);

// Connect to the database
$conn = new mysqli('localhost', 'root', '', 'bookstore');
if ($conn->connect_error) {
    die(json_encode(['status' => false, 'message' => 'Connection failed']));
}

// Support every language, such as Arabic and Somali
$conn->set_charset('utf8mb4');

// Read one value from the form and make it safe to use inside SQL
function clean($conn, $key) {
    return $conn->real_escape_string(trim($_POST[$key] ?? ''));
}

// Check if the visitor is logged in
function isLoggedIn() {
    return isset($_SESSION['user_id']);
}

// Check if the logged-in user is the admin
function isAdmin() {
    return isLoggedIn() && $_SESSION['role'] == 'admin';
}
