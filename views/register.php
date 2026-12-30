<?php
$title  = 'Register';
$script = 'auth.js';
require 'header.php';
?>
<form id="registerForm" class="card small">
  <h1>Create an account</h1>
  <label>Full name <input type="text" name="fullname" maxlength="100" autocomplete="name" required></label>
  <label>Username <input type="text" name="username" maxlength="50" autocomplete="username" required></label>
  <label>Password <input type="password" name="password" minlength="6" autocomplete="new-password" required></label>
  <button type="submit" class="button">Register</button>
  <p id="message" class="message"></p>
  <p>Already have an account? <a href="login.php">Login</a></p>
</form>
<?php require 'footer.php'; ?>
