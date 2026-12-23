# Maktabadda Maahir / مكتبة الماهر / Mahir Library

Book store with glass (Apple-style) design, 3D book animations, three languages
(Arabic default, English, Somali) and a checkout sheet. React + Vite, ready for
Capacitor (Google Play and App Store).

## Run

First time only (XAMPP installed, MySQL started in its Control Panel):

```
npm install
npm --prefix server install
npm run api:setup    # makes server/.env, the tables, the first data and the admin account
```

Every time, in two terminals:

```
npm run api      # PHP API on http://127.0.0.1:8090
npm run dev      # website on http://127.0.0.1:5190
```

The first admin email and password are in `server/.env`. To choose another one: `npm run api:password`. Build: `npm run build` -> `dist/`.

## Server (PHP + MySQL)

- `server/prisma/schema.prisma` - the tables. Prisma only creates and migrates them.
  After a change: `cd server`, then `npx prisma migrate dev --name what_changed`
- `server/public/index.php` - all API addresses in one list
- `server/src/` - `actions.php` (what each address does), `state.php` (what each visitor may see),
  `storage.php` (covers, book files), `mail.php` (email), `lib.php` (database, sign-in)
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
