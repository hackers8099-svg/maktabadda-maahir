// Send the form to auth.php, then open the home page
function sendForm(form, action) {
  $.post('../controllers/auth.php', $(form).serialize() + '&action=' + action, function (res) {
    if (res.status) window.location = 'home.php';
    else $('#message').text(res.message);
  }, 'json');
}

// Login form
$('#loginForm').submit(function (e) {
  e.preventDefault();   // stop page reload
  sendForm(this, 'login');
});

// Register form
$('#registerForm').submit(function (e) {
  e.preventDefault();
  sendForm(this, 'register');
});
