# Portfolio

React + Vite front end, Express API, MongoDB. The portfolio is at `/`, the admin portal at `/admin`.

## Run locally (Node 22.9 or newer)

    npm install
    cp .env.example .env     # set ADMIN_PASSWORD and JWT_SECRET
    npm run dev

Open http://localhost:5173 and http://localhost:5173/admin.
With `MONGODB_URI` empty, data is saved in `.data/db.json`.

## Deploy on Vercel

1. Create a free MongoDB Atlas cluster and copy its connection string. Under Network Access, allow `0.0.0.0/0` (Vercel has no fixed IP), and use a strong database password.
2. Push this folder to a GitHub repository and import it in Vercel.
3. Add environment variables in Vercel:
   - `MONGODB_URI`
   - `ADMIN_PASSWORD` (long and unique)
   - `JWT_SECRET` (output of `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
4. Deploy.

Starting content is written to the database on the first request. Locally saved content is not copied to Atlas.

## Using the admin portal

- **Projects**: add, edit, delete, upload a screenshot, set order, hide. Without a screenshot, the card shows the project name on black or red.
- **Experience**: your roles and dates.
- **Profile**: name, headline, about, skills, email, social and résumé links. Empty links are not shown.
- **Messages**: contact form submissions. They are stored here and are not emailed to you.

Content changes appear on the next page load, with no redeploy.

## Where to change things

- Colours: top of `src/shared/base.css`
- Portfolio layout: `src/site/`
- Admin: `src/admin/`
- API: `server/app.js`
