# CampusLoop

A private marketplace for college students. Students can buy, sell, borrow and lend
used items on campus, request items from each other, and chat after a request is accepted.

Only `@gnits.ac.in` email addresses can register.

## Tech stack

- **Frontend:** React, Vite, React Router, Context API
- **Backend:** Node.js, Express, REST APIs
- **Database:** MySQL (`mysql2`), sessions stored in MySQL
- **Security:** bcryptjs password hashing, httpOnly session cookies, parameterized SQL, upload validation

## Project structure

```
CampusLoop/
  client/    React app (runs on port 5173)
  server/    Express API (runs on port 5000)
    config/       database connection pool
    controllers/  the logic for each feature
    middleware/   login guard and image upload checks
    routes/       API addresses
    sql/          schema.sql (database tables)
    uploads/      uploaded item photos (not tracked by Git)
```

## Setup on Windows

### 1. Requirements

- Node.js (v18 or newer) and npm
- MySQL Server 8.x, running as a Windows service
- Visual Studio Code

Check them in PowerShell:

```powershell
node --version
npm --version
mysql --version
```

### 2. Create the database

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS campusloop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 3. Configure the server

Inside `server/`, copy `.env.example` to `.env` and fill in your values:

```
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusloop
SESSION_SECRET=a_long_random_string
CLIENT_ORIGIN=http://localhost:5173
```

Never commit `.env` to Git.

### 4. Install packages and create the tables

```powershell
cd server
npm install
mysql -u root -p campusloop -e "source sql/schema.sql"

cd ../client
npm install
```

`schema.sql` is safe to run more than once. It never drops or deletes anything.

### 5. Run the app

Use two terminals.

Terminal 1 (server):

```powershell
cd server
npm run dev
```

Terminal 2 (client):

```powershell
cd client
npm run dev
```

Open http://localhost:5173.

## How the pieces connect

- The browser talks only to the Vite server on port 5173.
- Vite forwards `/api` and `/uploads` requests to Express on port 5000 (see `client/vite.config.js`).
- Express reads and writes MySQL through a connection pool.
- Login uses a session cookie. The cookie holds only a random ID, and the session data lives in the MySQL `sessions` table.

## Business rules

- One active request per student per item. You can't request your own item.
- A seller can accept only one request per item. Accepting reserves the item and rejects other pending requests.
- A requester can cancel a pending or accepted request. Cancelling an accepted request makes the item available again.
- Completing a request marks a sold item `sold` and a borrowed item `lent`. Neither returns to the marketplace until the owner relists it (lent items only).
- Chat opens when a request is accepted and closes when it is completed or cancelled. Old messages stay readable.
- Nothing is permanently deleted, so transaction history is preserved.

## Testing checklist

1. Register a student. An invalid email (not `@gnits.ac.in`) is rejected.
2. Duplicate email or roll number is rejected.
3. Log in, log out, wrong password rejected.
4. Create a listing with a photo. Check it in MySQL: `SELECT * FROM items;`
5. See it on Home, then search and filter.
6. Request it from a second account.
7. Accept, reject, cancel and complete requests.
8. Chat after acceptance, reload, and check messages persist.
9. Confirm completed items leave the marketplace and history stays in the database.
10. Try forbidden actions (editing someone else's item, reading someone else's chat) and confirm they are refused.

## Known limitations

- The photo of a listing can't be replaced when editing. Relist the item with a new photo instead.
- Chat uses polling every 3 seconds, not real-time sockets.
- No email verification, password reset or OTP (by design).
- No rate limiting on login attempts.
- Search uses simple `LIKE` matching.
- Automated tests are not included. Testing was done manually.

## Moving to production

- **Images:** local disk storage doesn't work on most hosts, because the disk can be wiped on every deploy. Store photos in object storage (for example Amazon S3 or Cloudflare R2), save the file URL in MySQL, and keep the type, size and content checks.
- **HTTPS and cookies:** set `NODE_ENV=production` so session cookies become `secure`. Serve the site over HTTPS and set `app.set("trust proxy", 1)` if you are behind a proxy.
- **Single origin:** run `npm run build` in `client/` and serve the files from `client/dist` behind the same domain as the API, or configure CORS and cookie settings for two domains.
- **Database:** create a dedicated MySQL user with only the permissions this app needs instead of `root`, and use a strong password.
- **Secrets:** use a long random `SESSION_SECRET` and set all values through the host's environment settings.
- **Hardening:** add login rate limiting and security headers (for example the `helmet` package) before real users arrive.