<?php
$title  = 'Books';
$script = 'home.js';
require 'header.php';
?>
<section class="hero">
  <h1>Read. Learn. Grow.</h1>
  <p>Digital books you can buy once and read any time.</p>
  <input type="search" id="search" placeholder="Search by title or author" aria-label="Search">
</section>

<!-- home.js puts the books here -->
<div id="books" class="grid"></div>
<p id="message" class="message"></p>
<?php require 'footer.php'; ?>
