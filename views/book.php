<?php
$title  = 'Book';
$script = 'book.js';
require 'header.php';
?>
<!-- book.js fills in the details of the book -->
<article id="book" class="book-page" hidden>
  <div id="cover"></div>
  <div>
    <h1 id="title" dir="auto"></h1>
    <p id="author" class="author" dir="auto"></p>
    <p id="price" class="price"></p>
    <p id="description" class="description" dir="auto"></p>

    <a id="read" class="button" target="_blank" hidden>Read the book</a>
    <?php if (isLoggedIn()) { ?>
      <button id="buy" class="button" hidden>Buy now</button>
    <?php } else { ?>
      <a class="button" href="login.php">Login to buy</a>
    <?php } ?>
  </div>
</article>
<p id="message" class="message"></p>
<?php require 'footer.php'; ?>
