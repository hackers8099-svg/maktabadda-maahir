<?php
$title  = 'Login';
$script = 'auth.js';
require 'header.php';
?>
<form id="loginForm" class="card small">
  <h1>Login</h1>
  <label>Username <input type="text" name="username" autocomplete="username" required></label>
  <label>Password <input type="password" name="password" autocomplete="current-password" required></label>
  <button type="submit" class="button">Login</button>
  <p id="message" class="message"></p>
  <p>New here? <a href="register.php">Create an account</a></p>
</form>
<?php require 'footer.php'; ?>
