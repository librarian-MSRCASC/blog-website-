# MSRCASC Digital Library

Website for the Library & Information Centre, M.S. Ramaiah College of Arts, Science & Commerce (Autonomous), Bengaluru.

Plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Deploy on Vercel

1. Sign in at [vercel.com](https://vercel.com) and choose **Add New > Project**.
2. Import this GitHub repository.
3. Leave every setting at its default (Framework Preset: **Other**, no build command, no output directory) and click **Deploy**.

Every later push to `main` is published automatically.

## Run locally

```
python -m http.server 5173
```

Then open http://localhost:5173.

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
| `vercel.json` | Vercel headers and clean URLs |
