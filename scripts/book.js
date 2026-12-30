// The id of the book comes from the address: book.php?id=5
const id = new URLSearchParams(window.location.search).get('id');

// Load the book and show its details
function loadBook() {
  $.post('../controllers/books.php', { action: 'readOne', id: id }, function (res) {
    if (!res.status) return $('#message').text(res.message);
    let book = res.data;
    $('#cover').html(bookCover(book));
    $('#title').text(book.title);
    $('#author').text(book.author);
    $('#price').text(showPrice(book.price));
    $('#description').text(book.description);

    // The owner sees "Read", the others see "Buy"
    $('#read').attr('href', '../controllers/file.php?type=book&id=' + book.id);
    $('#read').prop('hidden', book.owned == 0);
    $('#buy').prop('hidden', book.owned > 0);
    $('#book').prop('hidden', false);
  }, 'json');
}

// Buy the book
$('#buy').click(function () {
  if (!confirm('Buy this book?')) return;
  $.post('../controllers/purchases.php', { action: 'buyBook', book_id: id }, function (res) {
    $('#message').text(res.message);
    if (res.status) loadBook();
  }, 'json');
});

loadBook();   // run when the page opens
