// Load all books into the table
function loadBooks() {
  $.post('../controllers/books.php', { action: 'readAll' }, function (res) {
    let rows = '';
    res.data.forEach(function (book) {
      rows += `<tr>
        <td dir="auto">${safe(book.title)}</td>
        <td dir="auto">${safe(book.author)}</td>
        <td>${showPrice(book.price)}</td>
        <td><a class="button light" target="_blank" href="../controllers/file.php?type=book&id=${book.id}">Open</a>
            <button class="edit button light" data-id="${book.id}">Edit</button>
            <button class="delete button light" data-id="${book.id}">Delete</button></td>
      </tr>`;
    });
    $('#booksTable tbody').html(rows);
  }, 'json');
}

// Save: add a new book or update an old one
$('#bookForm').submit(function (e) {
  e.preventDefault();   // stop page reload
  let file = $('#bookFile')[0].files[0];
  if (file && file.size > 30 * 1024 * 1024) return $('#message').text('The PDF is bigger than 30 MB');

  // FormData is used instead of serialize(), because the form has files
  let data = new FormData(this);
  data.append('action', 'saveBook');
  $('#message').text('Saving...');
  $.ajax({
    url: '../controllers/books.php',
    method: 'POST',
    data: data,
    dataType: 'json',
    processData: false,
    contentType: false,
    success: function (res) {
      if (res.status) {
        $('#bookForm')[0].reset();
        loadBooks();
      }
      $('#message').text(res.message);
    }
  });
});

// Clear: empty the hidden id too, so the next save adds a new book
$('#bookForm').on('reset', function () {
  $('#id').val('');
  $('#formTitle').text('Add a book');
  $('#message').text('');
});

// Edit: load one book into the form
$(document).on('click', '.edit', function () {
  $.post('../controllers/books.php', { action: 'readOne', id: $(this).data('id') }, function (res) {
    if (!res.status) return alert(res.message);
    let book = res.data;
    $('#bookForm')[0].reset();
    $('#id').val(book.id);
    $('#title').val(book.title);
    $('#author').val(book.author);
    $('#price').val(book.price);
    $('#description').val(book.description);
    $('#formTitle').text('Edit the book');
    window.scrollTo(0, 0);
  }, 'json');
});

// Delete: ask first, then delete
$(document).on('click', '.delete', function () {
  if (!confirm('Delete this book?')) return;
  $.post('../controllers/books.php', { action: 'deleteBook', id: $(this).data('id') }, function (res) {
    alert(res.message);
    if (res.status) loadBooks();
  }, 'json');
});

loadBooks();   // run when the page opens
