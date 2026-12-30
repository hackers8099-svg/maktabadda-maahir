-- Creates the database of the book store. Import this file once in phpMyAdmin
CREATE DATABASE bookstore CHARACTER SET utf8mb4;
USE bookstore;

-- Accounts: readers and the admin
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullname VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Information of the books
CREATE TABLE books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(100) NOT NULL,
  description TEXT,
  price DECIMAL(6,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Covers and PDF files. A big file is saved in many rows (parts)
CREATE TABLE files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  type ENUM('cover', 'book') NOT NULL,
  content MEDIUMBLOB NOT NULL,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);

-- Who bought which book, and the price on that day
CREATE TABLE purchases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  book_id INT NOT NULL,
  price DECIMAL(6,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, book_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (book_id) REFERENCES books(id)
);

-- The first admin. Username: admin, password: admin123
INSERT INTO users (fullname, username, password, role)
VALUES ('Admin', 'admin', PASSWORD('admin123'), 'admin');

-- Sample books
INSERT INTO books (title, author, description, price) VALUES
('Tajweed Mushaf', 'Machadka Maahir', 'A colour-coded Mushaf that marks every tajweed rule clearly.', 9.99),
('Tafsir of Juz Amma', 'Cabdullaahi Xasan', 'A clear, ayah-by-ayah explanation written for every reader.', 6.99),
('Life of the Prophet ﷺ', 'Aamina Yuusuf', 'The life of the Prophet ﷺ from his birth to his passing.', 7.99),
('Daily Adhkar', 'Maxamed Cali', 'Morning, evening, sleep and travel adhkar — short and portable.', 3.99),
('Stories of the Prophets', 'Hodan Axmed', 'Illustrated stories made easy for children.', 4.99),
('Arabic for Beginners', 'Yuusuf Nuur', 'Learn letters, words and basic grammar step by step.', 5.49),
('The Fiqh of Prayer', 'Cumar Faarax', 'The conditions, pillars and sunnahs of prayer, clearly explained.', 4.49),
('My Arabic Letters', 'Sahra Maxamuud', 'A colourful book that teaches children the Arabic letters through play.', 2.99);

-- A one-page sample PDF for every sample book
INSERT INTO files (book_id, type, content)
SELECT id, 'book', 0x255044462d312e340a312030206f626a3c3c2f547970652f436174616c6f672f50616765732032203020523e3e656e646f626a0a322030206f626a3c3c2f547970652f50616765732f4b6964735b33203020525d2f436f756e7420313e3e656e646f626a0a332030206f626a3c3c2f547970652f506167652f506172656e742032203020522f4d65646961426f785b30203020343230203539355d2f436f6e74656e74732034203020522f5265736f75726365733c3c2f466f6e743c3c2f46312035203020523e3e3e3e3e3e656e646f626a0a342030206f626a3c3c2f4c656e6774682034333e3e73747265616d0a4254202f46312032342054662031333020333030205464202853616d706c6520626f6f6b2920546a2045540a656e6473747265616d656e646f626a0a352030206f626a3c3c2f547970652f466f6e742f537562747970652f54797065312f42617365466f6e742f48656c7665746963613e3e656e646f626a0a787265660a3020360a303030303030303030302036353533352066200a30303030303030303039203030303030206e200a30303030303030303532203030303030206e200a30303030303030313031203030303030206e200a30303030303030323131203030303030206e200a30303030303030323939203030303030206e200a747261696c65723c3c2f53697a6520362f526f6f742031203020523e3e0a7374617274787265660a3336300a2525454f46 FROM books;
