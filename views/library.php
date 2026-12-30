<?php
// Only logged-in users can open this page
require '../config/config.php';
if (!isLoggedIn()) {
    header('Location: login.php');
    exit;
}
$title  = 'My Library';
$script = 'library.js';
require 'header.php';
?>
<h1>My Library</h1>

<!-- library.js puts the user's books here -->
<div id="books" class="grid"></div>
<p id="message" class="message"></p>
<?php require 'footer.php'; ?>
