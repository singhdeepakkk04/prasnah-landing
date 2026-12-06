# Praśnaḥ — Market Research & Strategic Intelligence

Standalone landing page repository for **Praśnaḥ** (The Small Data Store), preserving the official brand kit (`Soft Wash`, `Deep Slate`, `Structured Green`, `Kirana Red`, `Red Hat Display`, and `Source Sans Pro`) with an automated **Share your brief** intake workflow delivering directly to `info@thesmalldatastore.com`.

## Quick Start (Local)

```bash
npm install
cp .env.example .env
# Add RESEND_API_KEY (or SMTP_* credentials) in .env to enable live email delivery
npm run dev
```

- Frontend dev server: `http://localhost:4173`
- Backend API server: `http://localhost:4000`
- Production build + single-server start:
  ```bash
  npm run build
  npm start
  ```

## Automated Brief Email Delivery

Submitting the **Share your brief** form posts to `POST /api/brief`:
1. Validates required fields and spam honeypot.
2. Saves an audit copy locally in `data/briefs.jsonl` (gitignored).
3. Sends a formatted notification email to `info@thesmalldatastore.com` (with `replyTo` set to the submitter's email) using **Resend** (`RESEND_API_KEY`) or **SMTP** (`SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`).

## Making brief emails actually send (Gmail App Password)

Every submission is archived to `data/briefs.jsonl`. It is emailed to `info@thesmalldatastore.com`
once Gmail credentials are present:

1. In the Google account that will *send* the mail, turn on **2-Step Verification**.
2. Go to **Google Account → Security → 2-Step Verification → App passwords**, create one called
   "Prasnah landing" and copy the 16-character code.
3. Create `prasnah-landing/.env` (copy `.env.example`) and fill in:
   ```
   GMAIL_USER=the-sending-address@gmail.com
   GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
   ```
   On Railway, add the same two variables under the landing service's **Variables** tab instead.
4. Restart the server and run `npm run test:email`. `GET /api/health` should show `"provider":"gmail"`.

Replies go to the person who submitted the brief (Reply-To). `.env` is gitignored, so the password is never committed.
