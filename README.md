# MSRCASC Digital Library

Website for the Library & Information Centre, M.S. Ramaiah College of Arts, Science & Commerce (Autonomous), Bengaluru.

Plain HTML, CSS and JavaScript for the pages, plus a few small server functions (`api/`) for the admin page. There is no build step.

## Deploy on Vercel

1. Sign in at [vercel.com](https://vercel.com) and choose **Add New > Project**.
2. Import this GitHub repository.
3. Leave every setting at its default (Framework Preset: **Other**, no build command, no output directory) and click **Deploy**.
4. Set up the admin page (next section), then redeploy once.

Every later push to `main` is published automatically.

## Admin page: adding question papers later

The library staff sign in at `/admin` and add papers whenever they like. Each paper has a course, subject, exam type, optional semester and exam month, and either an uploaded PDF (up to 4 MB) or a Google Drive link. Added papers show on the home page under **Recently added papers**. The existing Google Drive course folders in `assets/data.js` keep working as before.

One-time setup on the Vercel project (**Settings > Environment Variables**, Production):

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | A Postgres connection string. Add a free Neon database from **Storage > Create Database > Neon**; Vercel fills this in. |
| `ADMIN_CODE` | The code staff type to sign in. At least 8 characters, letters are not case-sensitive. Share it only with library staff. |
| `SESSION_SECRET` | Optional. Any long random text; signs the sign-in cookie. |

Until `DATABASE_URL` and `ADMIN_CODE` are set, the public site works as before, the home page shows no "Recently added" section, and `/admin` says what is missing. To change the code later, change `ADMIN_CODE` and redeploy; everyone is signed out. Five wrong codes lock that address out for 15 minutes.

## Run locally

```
npm install
ADMIN_CODE=choose-a-code npm run dev
```

Then open http://localhost:5173 and http://localhost:5173/admin. With no `DATABASE_URL`, papers are kept in an embedded database in `.data/` (not committed). `npm test` runs the checks.

## Update content

- **Question-paper folders:** edit `assets/data.js`. Each entry has a name, level (UG or PG), scheme (Autonomous or Non-Autonomous), subject area and Google Drive link.
- **Text, contacts and links:** edit `index.html`.
- **Colours and fonts:** edit the variables at the top of `assets/styles.css`.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page content |
| `assets/styles.css` | Styling |
| `assets/app.js` | Search, filters, pinning and menu |
| `assets/data.js` | Question-paper folder list |
| `admin.html`, `assets/admin.js`, `assets/admin.css` | Admin page |
| `api/` | Server functions: public paper list, PDF download, admin sign-in and paper add/remove |
| `lib/` | Database, sign-in and validation code used by `api/` |
| `tests/`, `scripts/dev-server.js` | Tests and the local preview server |
| `vercel.json` | Vercel headers, clean URLs and the `/files/<id>` route |
