# Almahir Library

A simple online store for digital books, built with PHP, MySQL and jQuery.

## Features

- Visitors see the books and search by title or author.
- Users register, log in, buy books and read them in "My Library".
- The admin adds, edits and deletes books. Covers and PDF files are saved in the database.

Buying is a demo: no real money is paid.

## How to run

1. Start Apache and MySQL in XAMPP.
2. Copy this folder to `C:\xampp\htdocs\maktabad`.
3. Open http://localhost/phpmyadmin, choose Import, and import `config/database.sql`.
4. Open http://localhost/maktabad

Admin account: username `admin`, password `admin123`.

## Files

| File | Job |
|---|---|
| `config/config.php` | Connects to the database and starts the session |
| `config/database.sql` | Creates the tables and the sample books |
| `controllers/auth.php` | Register, login, logout |
| `controllers/books.php` | List, search, add, edit and delete books |
| `controllers/purchases.php` | Buy a book, list my books |
| `controllers/file.php` | Sends a cover or a PDF from the database |
| `views/` | The pages |
| `scripts/` | jQuery code of each page |
| `styles/style.css` | Colours and layout |

## How a request works

Page (`views`) → jQuery (`scripts`) → PHP (`controllers`) → MySQL → JSON → the page changes without reloading.
