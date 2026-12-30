<?php
// Only the admin can open this page
require '../config/config.php';
if (!isLoggedIn()) {
    header('Location: login.php');
    exit;
}
if (!isAdmin()) {
    die('Access denied: admins only');
}
$title  = 'Manage books';
$script = 'admin.js';
require 'header.php';
?>
<h1>Manage books</h1>

<!-- The hidden id is empty when adding a book, and filled when editing -->
<form id="bookForm" class="card">
  <h2 id="formTitle">Add a book</h2>
  <input type="hidden" name="id" id="id">
  <label>Title <input type="text" name="title" id="title" maxlength="200" dir="auto" required></label>
  <label>Author <input type="text" name="author" id="author" maxlength="100" dir="auto" required></label>
  <label>Price ($) <input type="number" name="price" id="price" min="0" max="9999" step="0.01" required></label>
  <label>Description <textarea name="description" id="description" rows="4" dir="auto"></textarea></label>
  <label>Cover (JPG or PNG) <input type="file" name="cover" accept=".jpg,.jpeg,.png"></label>
  <label>Book file (PDF, up to 30 MB) <input type="file" name="book" id="bookFile" accept=".pdf"></label>
  <div>
    <button type="submit" class="button">Save</button>
    <button type="reset" class="button light">Clear</button>
  </div>
  <p id="message" class="message"></p>
</form>

<!-- admin.js puts the books here -->
<div class="card">
  <table id="booksTable">
    <thead>
      <tr><th>Title</th><th>Author</th><th>Price</th><th>Actions</th></tr>
    </thead>
    <tbody></tbody>
  </table>
</div>
<?php require 'footer.php'; ?>
