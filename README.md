# Maktabadda Maahir / مكتبة الماهر / Mahir Library

Book store with glass (Apple-style) design, 3D book animations, three languages
(Arabic default, English, Somali) and a checkout sheet. React + Vite, ready for
Capacitor (Google Play and App Store).

## Run

Install [Node.js](https://nodejs.org) 24 and [XAMPP](https://www.apachefriends.org) (PHP 8.2, in `C:\xampp`). Then:

- Windows: double click `start.bat`
- or in a terminal: `npm start`

It installs the packages the first time, starts MySQL, the API and the website, and opens the browser.
The first time the website shows its **setup page**: choose the admin email and password and press the button.
The page makes the database, the tables, the first books and `server/.env`, then closes for good.
If the database already holds a library (a copy of another one), it is connected as it is and keeps its own accounts.

The parts one by one, in two terminals:

```
npm run api      # PHP API on http://127.0.0.1:8090
npm run dev      # website on http://127.0.0.1:5190
```

Another admin password: `npm run api:password`. Build: `npm run build` -> `dist/`.

Without the setup page: `npm --prefix server install`, then `npm run api:setup` (the admin password is then in `server/.env`).

## Server (PHP + MySQL)

- `server/prisma/schema.prisma` - the tables. Prisma only creates and migrates them.
  After a change: `npm --prefix server install` once, `cd server`, then `npx prisma migrate dev --name what_changed`
- `server/src/setup.php` - the first-time setup page's work. It runs the same migrations without Prisma.
  On a real host the page also asks for the code in `storage/setup-code.txt`, so only the owner can use it
- `server/public/index.php` - every request enters here; `server/src/routes.php` - all API addresses in one list
- `server/src/` - `accounts.php`, `shop.php`, `admin.php` (what each address does), `state.php` (what each visitor may see),
  `storage.php` (covers, book files), `mail.php` (email), `lib.php` (settings), `database.php`, `request.php`, `auth.php` (sign-in)
- `docs/backend-ar.pdf` - the business logic and every server function explained, in Arabic; `docs/backend-summary-ar.pdf` is the 3-page summary
- `server/storage/` - uploaded files. Book files are given only to buyers and the admin

"Forgot password" emails a 6-digit code (15 minutes, 5 tries). With `MAIL_DEMO=1` nothing is sent:
the message is written to `server/storage/mail-demo.txt`. For real email fill `SMTP_URL`, `SMTP_USER`,
`SMTP_PASSWORD` and `MAIL_FROM` in `server/.env` and set `MAIL_DEMO=0`.

Before going online: a MySQL user with a password, `PAYMENTS_DEMO=0`, `MAIL_DEMO=0`, HTTPS, and only
`server/public` reachable from the web.

## Phone apps (later)

```
npm install @capacitor/android @capacitor/ios
npm run cap:add:android
npm run cap:add:ios
npm run cap:sync
```

## Where things are

- `src/App.jsx` — routes (HashRouter, so it works on the web and inside Capacitor)
- `src/pages/` — Home (9 sections), Books, BookPage, Cart, Login, Reader, account/*
- `src/admin/` — admin panel: overview, books + 3-language book form, categories, orders, users, messages, site settings
- `src/api/` — talks to the server: `client.js` (requests, sign-in token), `store.js` (data and actions), `files.js` (uploads)
- `src/lib/strings.js` — interface text in AR / EN / SO
- `src/styles/site.css` — design 4 «Qaanso», light + dark, responsive; `admin.css`, `book3d.css`
- `designs.html` — the 10 design explorations
