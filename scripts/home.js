// Load the books that match the search box
function loadBooks() {
  $.post('../controllers/books.php', { action: 'readAll', search: $('#search').val() }, function (res) {
    let cards = '';
    res.data.forEach(function (book) {
      cards += bookCard(book, 'book.php?id=' + book.id);
    });
    $('#books').html(cards);
    $('#message').text(cards == '' ? 'No books found' : '');
  }, 'json');
}

// Search 300 ms after the user stops typing
let timer;
$('#search').on('input', function () {
  clearTimeout(timer);
  timer = setTimeout(loadBooks, 300);
});

loadBooks();   // run when the page opens
