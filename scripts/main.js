// Shared code: every page uses this file

// Show text as text, so HTML inside a title cannot run on the page
function safe(text) {
  return $('<div>').text(text).html().replace(/"/g, '&quot;');
}

// Write the price, for example $9.99 or Free
function showPrice(price) {
  return Number(price) == 0 ? 'Free' : '$' + price;
}

// The cover picture, or the title when the book has no picture
function bookCover(book) {
  if (book.has_cover > 0) {
    return `<div class="cover"><img src="../controllers/file.php?id=${book.id}&type=cover" alt=""></div>`;
  }
  return `<div class="cover"><span dir="auto">${safe(book.title)}</span></div>`;
}

// One book in the list. "link" is the page that opens when the user clicks it
function bookCard(book, link) {
  return `<a class="book" href="${link}">
    ${bookCover(book)}
    <h3 dir="auto">${safe(book.title)}</h3>
    <p class="author" dir="auto">${safe(book.author)}</p>
    <p class="price">${showPrice(book.price)}</p>
  </a>`;
}

// Tell the user when the server does not answer correctly
$(document).ajaxError(function () {
  $('#message').text('Something went wrong. Please try again.');
});

// Logout button
$('#logout').click(function () {
  $.post('../controllers/auth.php', { action: 'logout' }, function () {
    window.location = 'home.php';
  }, 'json');
});
