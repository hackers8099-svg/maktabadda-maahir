// Load the books that the user bought. A click opens the PDF
$.post('../controllers/purchases.php', { action: 'myBooks' }, function (res) {
  if (!res.status) return $('#message').text(res.message);
  let cards = '';
  res.data.forEach(function (book) {
    cards += bookCard(book, '../controllers/file.php?type=book&id=' + book.id);
  });
  $('#books').html(cards);
  $('#message').text(cards == '' ? 'You have no books yet' : '');
}, 'json');
