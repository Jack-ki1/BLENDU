# Blendu — design-your-own-juice store

Full-stack project: **Express API + persistent orders + three.js 3D studio + order tracking + admin dashboard**.

```
npm install
cp .env.example .env      # set ADMIN_KEY
npm start                 # http://localhost:3000
```
`npm start` first runs `scripts/fetch-assets.mjs`, which downloads the brand cut-out sheets and slices every bottle / fruit
into local PNGs (`public/assets/photo`). Offline? It skips quietly and the site uses the bundled MIT-licensed 3D fruit renders.
Run `npm run assets` to retry. `npm test` runs the API test-suite. `AUTO_PROGRESS=true` advances orders every 15 s for demos.

| Page | What it does |
|---|---|
| `/` | Hero slider (Berry / Kiwi / Banana / Strawberry), about sidebar, links into the studio |
| `/studio.html` | Pick fruits → blender finish → program → size. Watch it blended in 3D, get a bottle render, order it |
| `/track.html` | Live order tracking (order ID + phone), polls every 5 s |
| `/admin.html` | Orders table, set status (needs `ADMIN_KEY`) |

## API
`GET /api/catalog` · `POST /api/quote` · `POST /api/orders` · `GET /api/orders/:id?phone=` · `GET /api/admin/orders` · `PATCH /api/admin/orders/:id` (header `x-admin-key`).
Prices are always calculated on the server (`quote()` in `server.js`); the browser only displays them. Currency/prices/slots live in `CATALOG`.

## The blender model
`public/assets/models/blender.glb` is your uploaded model. The studio upgrades its materials at runtime (PBR glass, clearcoat plastic,
tinted finishes), splits the lid off so it can lift, and builds the liquid from the jar's real profile. Replace the file with a better model
(keep the material names `Glass`, `Steel`, `Steel_Polished`, `Plastic_Black`, or adapt `loadGlb()` in `studio.html`). If the file is missing a procedural blender is used.

## What is simulated / not built yet
* **Payments**: "Pay on delivery" and "Card (test mode)" only — nothing is charged. Add Stripe or M-Pesa (Daraja STK push) inside `POST /api/orders`.
* **Storage**: one JSON file (`data/db.json`, atomic writes). Move to Postgres/SQLite before real traffic.
* **Not built**: customer accounts, e-mail/SMS notifications, rider app, more machines (juicers, personal cups) — each needs its own 3D model.
* Fruit images: Fluent Emoji 3D (MIT, Microsoft) bundled as fallback; brand photos fetched from the source URLs in `scripts/fetch-assets.mjs`.

Docker: `docker build -t blendu . && docker run -p 3000:3000 -e ADMIN_KEY=secret -v blendu-data:/app/data blendu`
# BLENDU
