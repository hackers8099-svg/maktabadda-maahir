<?php require_once '../config/config.php'; ?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= $title ?> | Almahir Library</title>
  <link rel="stylesheet" href="../styles/style.css">
</head>
<body>

<!-- The menu changes with the user: visitor, reader or admin -->
<header>
  <a class="brand" href="home.php">Almahir Library</a>
  <nav>
    <a href="home.php">Books</a>
    <?php if (isAdmin()) { ?>
      <a href="admin.php">Manage</a>
    <?php } ?>
    <?php if (isLoggedIn()) { ?>
      <a href="library.php">My Library</a>
      <button id="logout" class="button light">Logout</button>
    <?php } else { ?>
      <a href="login.php">Login</a>
      <a class="button" href="register.php">Register</a>
    <?php } ?>
  </nav>
</header>
<main>
