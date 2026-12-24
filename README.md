# FOGM Inquiry Leads

Admin dashboard for Open an Account submissions from the FOGM website. It is a Next.js app, separate from the public Vite site, so lead data, email templates, and mail credentials stay on the server.

Submissions are stored in Supabase. New submissions can send an email notification through Gmail SMTP using a Google app password. Telegram alerts can be sent with a bot token from BotFather.

## Features

- Administrator login with Supabase Auth. Only users listed in `inquiry_admin_profiles` can open the dashboard.
- Submission inbox with search and status filters.
- Detail page for every submitted field: name, email, phone, country, account type, platform, notes, consent, source, and submission time.
- Status workflow: New, Contacted, Closed.
- Notification methods with on/off switches. Email can send through Gmail. Telegram can send to a saved chat ID when `TELEGRAM_BOT_TOKEN` is set on the server. Each site can edit a separate Telegram message for its main form and its call back form.
- Email template editor for the team notification and the applicant confirmation, with placeholders such as `{{firstName}}`, `{{email}}`, `{{phone}}`, and `{{accountType}}`.
- Delivery log showing sent, failed, and skipped notifications.

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set local values. For development without Supabase:

   ```bash
   LEADS_DATA_STORE=local
   SESSION_SECRET=a-random-string-of-at-least-32-characters
   LOCAL_ADMIN_EMAIL=admin@example.com
   LOCAL_ADMIN_PASSWORD=choose-a-long-password
   ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   ```

   Local storage writes to `.data/store.json`. It is disabled in production unless `ALLOW_LOCAL_STORE_IN_PRODUCTION=true`.

3. Start the dashboard:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` and sign in.

5. In the marketing site at the repository root, set `VITE_LEADS_API_URL=http://localhost:3000` and start it with `npm run dev`. Submit the form at `/open-account`.

If Gmail SMTP is not configured, submissions are still saved and the delivery log records the failed notification.

To send Telegram alerts locally, add `TELEGRAM_BOT_TOKEN` to `.env.local`. Open the bot in Telegram, tap Start, then save that chat ID under Configuration and turn Telegram on.

## Security

- Row level security is enabled and forced on every inquiry table. Anonymous visitors cannot read leads.
- The service role key and Gmail app password are used only on the server.
- The public ingest endpoints accept requests only from `ALLOWED_ORIGINS`, validate fields, ignore honeypot submissions, require a Cloudflare Turnstile captcha, allow 2 attempts per IP every 10 minutes, and allow one successful submission per IP per form each day.
- Admin changes require a signed-in administrator and a same-origin request.
- Submitted values are escaped before insertion into HTML email.
- Responses include headers that block framing and MIME sniffing.
- Administrator authorization comes from `inquiry_admin_profiles`, not from user-editable metadata.

## Deploy on Vercel with Supabase

1. Create a dedicated Supabase project.
2. Create the inquiry tables in the Supabase project. Schema changes are applied directly on Supabase.
3. In Supabase Authentication, disable public sign-ups so visitors cannot create accounts.
4. Create the first administrator under Authentication, then add that user to the admin table:

   ```sql
   insert into public.inquiry_admin_profiles (user_id, email)
   select id, email from auth.users where email = 'admin@example.com';
   ```

5. Create a Google app password:
   - Turn on 2-Step Verification for the Gmail account that will send notifications.
   - Open Google Account → Security → App passwords and create a password for mail.
6. Import this `inquiry-leads` folder as a Vercel project. If the repository root is the marketing site, set the Vercel root directory to `inquiry-leads`.
7. Add these Vercel environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ALLOWED_ORIGINS`, including the live marketing site origins
   - `TURNSTILE_SECRET_KEY`
   - `SESSION_SECRET`
   - `RATE_LIMIT_SALT`
   - `SMTP_HOST=smtp.gmail.com`
   - `SMTP_PORT=465`
   - `SMTP_USER` and `SMTP_APP_PASSWORD` as a shared fallback
   - `SMTP_USER_AE` and `SMTP_APP_PASSWORD_AE` for FOGM.AE mail
   - `SMTP_USER_COM` and `SMTP_APP_PASSWORD_COM` for FOGM.COM mail
   - `TELEGRAM_BOT_TOKEN` if Telegram alerts should be sent
8. Do not set `LEADS_DATA_STORE=local` in production. Vercel's filesystem is temporary.
9. Deploy, then set the marketing site build variables `VITE_LEADS_API_URL` to the dashboard URL, for example `https://your-dashboard.vercel.app`, and `VITE_TURNSTILE_SITE_KEY` to the Turnstile site key, then rebuild the marketing site.
10. Sign in to the dashboard and confirm the notification recipients under Notifications.

Gmail limits how many messages an account can send each day. That limit is sufficient for lead alerts.
