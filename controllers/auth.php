<?php
header('Content-Type: application/json');
require '../config/config.php';

// REGISTER: create a new account
function register($conn) {
    $fullname = clean($conn, 'fullname');
    $username = clean($conn, 'username');
    $password = clean($conn, 'password');

    // Check the input
    if ($fullname == '' || $username == '' || $password == '') {
        return ['status' => false, 'message' => 'All fields are required'];
    }
    if (strlen($password) < 6) {
        return ['status' => false, 'message' => 'Password must be at least 6 characters'];
    }

    // The username must not be used by another account
    $check = $conn->query("SELECT id FROM users WHERE username = '$username'");
    if ($check->num_rows > 0) {
        return ['status' => false, 'message' => 'Username already exists'];
    }

    // Save the user. PASSWORD() stores a hash, not the real password
    $sql = "INSERT INTO users (fullname, username, password)
            VALUES ('$fullname', '$username', PASSWORD('$password'))";
    if ($conn->query($sql)) {
        return login($conn);   // log the new user in
    }
    return ['status' => false, 'message' => 'Registration failed'];
}

// LOGIN: check the username and password
function login($conn) {
    $username = clean($conn, 'username');
    $password = clean($conn, 'password');

    // Find the user with this username and password
    $sql = "SELECT id, fullname, role FROM users
            WHERE username = '$username' AND password = PASSWORD('$password')";
    $result = $conn->query($sql);
    if ($result->num_rows == 0) {
        return ['status' => false, 'message' => 'Invalid username or password'];
    }

    // Remember the user in the session
    $user = $result->fetch_assoc();
    session_regenerate_id(true);
    $_SESSION['user_id']  = $user['id'];
    $_SESSION['fullname'] = $user['fullname'];
    $_SESSION['role']     = $user['role'];
    return ['status' => true, 'message' => 'Login successful'];
}

// LOGOUT: forget the user
function logout($conn) {
    session_unset();
    session_destroy();
    return ['status' => true, 'message' => 'Logged out'];
}

// Run the function that the page asked for
$action  = $_POST['action'] ?? '';
$allowed = ['register', 'login', 'logout'];
if (in_array($action, $allowed)) {
    $response = $action($conn);
} else {
    $response = ['status' => false, 'message' => 'Invalid action'];
}
echo json_encode($response);
$conn->close();
