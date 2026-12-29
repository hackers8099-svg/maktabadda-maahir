<?php
// Every address of the API in one list: [method, address after /api/, what answers it].
// (\d+) means "a number"; what is inside the brackets is passed to the function.
declare(strict_types=1);

const ID = '(\d+)';
const CATEGORY = '([\w-]+)';

function routes(): array
{
    return [
        // everyone
        ['GET', 'state', fn () => state()],
        ['GET', 'media/(' . PICTURE_NAME . ')', fn ($name) => sendPicture($name)],
        ['POST', 'messages', fn () => sendMessage()],

        // accounts
        ['POST', 'register', fn () => register()],
        ['POST', 'login', fn () => login()],
        ['POST', 'logout', fn () => logout()],
        ['POST', 'password/forgot', fn () => forgotPassword()],
        ['POST', 'password/reset', fn () => resetPassword()],
        ['POST', 'me', fn () => saveMyName()],

        // readers (signed in)
        ['POST', 'orders', fn () => createOrder()],
        ['POST', 'favorites/' . ID, fn ($id) => setFavorite((int) $id, true)],
        ['DELETE', 'favorites/' . ID, fn ($id) => setFavorite((int) $id, false)],
        ['POST', 'progress/' . ID, fn ($id) => saveProgress((int) $id)],
        ['GET', 'files/([a-f0-9]{32})', fn ($id) => sendBookFile($id)],

        // the admin
        ['POST', 'admin/files', fn () => uploadBookFile()],
        ['POST', 'admin/books', fn () => saveBook(null)],
        ['POST', 'admin/books/' . ID, fn ($id) => saveBook((int) $id)],
        ['DELETE', 'admin/books/' . ID, fn ($id) => deleteBook((int) $id)],
        ['POST', 'admin/categories', fn () => saveCategory(null)],
        ['POST', 'admin/categories/' . CATEGORY, fn ($id) => saveCategory($id)],
        ['DELETE', 'admin/categories/' . CATEGORY, fn ($id) => deleteCategory($id)],
        ['POST', 'admin/settings', fn () => saveSettings()],
        ['POST', 'admin/messages/' . ID, fn ($id) => markMessage((int) $id)],
        ['DELETE', 'admin/messages/' . ID, fn ($id) => deleteMessage((int) $id)],
    ];
}

/** Before the first setup only the setup page works. Afterwards these two do not exist. */
function setupRoutes(): array
{
    return [
        ['GET', 'setup', fn () => setupInfo()],
        ['POST', 'setup', fn () => setup()],
    ];
}
