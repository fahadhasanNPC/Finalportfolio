# MERN Portfolio + Dashboard

A personal portfolio built with **MongoDB, Express, React and Node.js**. It has a private dashboard for editing everything on the site, plus four Batman-inspired themes. It deploys to **Vercel** as a single project: the React site and the Express API serve from the same domain.

## Features

**Public site**
- Sections: hero, about (with live stats), experience timeline, projects (tag filters, featured cards, detail popup), education + certifications, skills, interests (Movies, Music, Sports, Books & Learning, Other) and a contact form
- 4 themes: **Dark Knight** (black and gold, default), **Signal** (midnight navy), **Asylum** (green), **Manor** (light). Visitors' choice is remembered
- Pointer "searchlight" in the hero, smooth scroll reveals, respects reduced-motion settings
- **Command menu**: press `Ctrl/Cmd + K` to jump to sections, switch themes, download your resume, email you
- **Easter egg**: type `batman` anywhere to light the signal
- SEO title/description pulled from your profile, Open Graph tags, accessible skip link, keyboard focus states
- Loading skeletons. Falls back to the blank starter profile if the API is down

**Dashboard** (`/admin`, or your own secret address)
- Single owner account. There is no sign-up, so nobody else can create an account
- Secure login: bcrypt-hashed password, JWT sessions (7 days), every edit verified on the server
- **Two-factor authentication** with any authenticator app (QR code setup) plus 8 one-time recovery codes
- **Lockout**: 5 wrong attempts lock sign-in for 15 minutes
- **Sign out of all devices** with one click. Changing your password also signs out every other device
- **Owner-only Dashboard button** on your site: appears only on devices where you have signed in (toggle it off on shared computers)
- Secret word shortcut: type `batcave` anywhere on your site to jump to the sign-in page
- Edit your profile, photo, bio, resume (PDF upload or link) and social links
- Add, edit, delete, hide/show and reorder experience, projects, education, certifications, skills and interests
- Image upload with automatic in-browser compression, stored in MongoDB (no image host needed)
- Contact form inbox with unread badge, reply, mark read, delete (spam honeypot included)
- Visit counter (today / 7 days)
- Choose the default theme, turn sections on or off and reorder them, set the SEO description
- Change password, download a JSON backup, restore from backup

## Project structure

```
api/index.js          Vercel serverless entry (wraps the Express app)
server/               Express app, Mongoose models, routes, auth
shared/               Content schemas + sample data (used by API and dashboard)
client/               React (Vite) + Tailwind CSS v4 + Motion
vercel.json           Build + routing config
```

Content types are defined once in `shared/schemas.js`. Add a field there and it appears in the dashboard form and the API validation automatically.

## 1. Run it locally

Requirements: **Node.js 22+**.

```bash
npm install                  # API dependencies
npm --prefix client install  # frontend dependencies
cp .env.example .env         # then fill in the values (see step 2)
```

Then open **two terminals** in the project folder:

```bash
npm run dev:server           # terminal 1: API on http://localhost:5000
npm --prefix client run dev  # terminal 2: site on http://localhost:5173
```

Check the database connection at http://localhost:5000/api/health (it should say `"database": "connected"`).

Without `MONGODB_URI` the site still runs with the blank starter profile. The dashboard needs the database.

## 2. Create a free MongoDB database

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. **Database Access**: add a user with a password.
3. **Network Access**: add `0.0.0.0/0` (Vercel uses changing IPs).
4. **Connect > Drivers**: copy the connection string, put your password in, and add `/portfolio` before the `?`.

## 3. Deploy to Vercel

1. Push this folder to a new GitHub repository.
2. On [vercel.com](https://vercel.com) choose **Add New > Project** and import the repo. Leave the framework preset as "Other". `vercel.json` already sets the build.
3. Add these **Environment Variables**:

| Name | Value |
|---|---|
| `MONGODB_URI` | your Atlas connection string |
| `ADMIN_EMAIL` | the email you will log in with |
| `ADMIN_PASSWORD` | a strong password (used once to create your account) |
| `JWT_SECRET` | a long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

   Optional:

| Name | Value |
|---|---|
| `VITE_ADMIN_PATH` | a secret dashboard address, e.g. `gotham-hq-7f3k` (default `admin`) |
| `VITE_OWNER_WORD` | your secret shortcut word (default `batcave`) |

4. Click **Deploy**. Your site will be live at `https://<project>.vercel.app`.
5. Go to `/admin` (or your `VITE_ADMIN_PATH`), sign in, and fill in your profile and content.
6. In **Settings**: change your password, turn on **two-factor authentication**, and save your recovery codes.

## Security notes

- The real protection is your password + two-factor code. All dashboard data and actions go through `/api/admin` and `/api/auth`, which reject anything without your valid session.
- The secret address and secret word only keep the sign-in page out of sight. They are built into the site's code, so treat them as a convenience, not a lock.
- Locked out? Wait 15 minutes. Lost your phone? Use a recovery code. Lost everything? Delete the single document in the `admins` collection in MongoDB Atlas; your next sign-in recreates the account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (two-factor will be off, so turn it on again).

To use your own domain, add it in Vercel under **Project > Settings > Domains**.

## Notes

- Uploaded images are compressed to WebP in the browser before saving. Keep the resume PDF under 3 MB, or paste a Google Drive link instead.
- The site starts blank: a placeholder name and no items. It contains no sample person or fake data. Sections appear on the homepage as soon as you add content to them.
- Back up regularly from **Settings > Backup**.
