# BLENDU — design your own juice, watch it made in 3D, get it delivered

Next.js 15 (App Router) · TypeScript · Tailwind · three.js. Deploys to Vercel as-is.

```bash
npm install
cp .env.example .env     # set ADMIN_KEY
npm run dev              # http://localhost:3000
npm run build && npm start
```

## What's in it
| Route | What it does |
|---|---|
| `/` | Hero slider (Berry · Kiwi · Banana · Strawberry): measured panel-wipe + parallax, real bottle & fruit photos, "about" sidebar |
| `/studio` | **The builder.** Pick fruits → machine → finish/program/size/boosters, then watch the whole process in 3D, get your bottle, order it |
| `/menu` | Signature recipes → open pre-filled in the studio |
| `/track`, `/admin` | Order tracking (ID + phone) and the admin board (`ADMIN_KEY`) |
| `/api/*` | `catalog`, `quote` (server-side pricing), `orders`, `orders/[id]`, `admin/orders`, `health` |

## The studio engine (`lib/studio/`)
* `engine.ts` – scene, softbox studio lighting, **deterministic timeline director** (every frame is a pure function of time, so the scrubber, replay, speed and "seek" all work), cinematic camera with manual override, adaptive quality (drops pixel-ratio/shadows on slow devices), WebGL-failure message.
* `rigs.ts` – five machines with their own models and process: **Vortex blender**, **Personal bullet**, **Cold-press juicer** (visible auger), **Centrifugal extractor** (spinning basket), **Hydraulic citrus press** (lever + squash). Brushed-steel / clear-coat / rubber PBR materials, LCD countdown.
* `gfx.ts` – additive fresnel glass (cheap, sorts correctly with liquid, runs on phones), liquid shader (vortex funnel, foam, pulp flecks, clipped at a world-space level), pour/drip stream, **chopped fruit pieces made from crops of the real fruit photos**, bottle with generated "Blendu" label.
* `audio.ts` – procedural sound: motor that follows RPM, pouring, plop, chime (toggle in the HUD).

Process (all machines): fruit drops in → machine works (chopping / vortex / pressing) → juice pours or drips into the bottle → cap twists on → hero shot with **Save image**.

## Assets
`public/assets/photo` and `/fruit3d` are the real photos (backgrounds removed, groups split). The bottle photos were repainted from "Blendy" to **"Blendu"** (`scripts/prepare_assets.py`, re-runnable: `pip install pillow numpy scipy`). Fonts for that script live in `scripts/fonts` (Google Fonts, OFL).

## Deploying
**Vercel:** import the repo, set `ADMIN_KEY`, and add `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (free Upstash Redis) so orders persist — without them serverless storage is ephemeral.
**Docker / VPS:** `docker build -t blendu . && docker run -p 3000:3000 -e ADMIN_KEY=secret -v blendu-data:/app/data blendu` (file storage, no Redis needed).

## Honest status / next steps
* Payments are simulated (pay-on-delivery / test card). Add Stripe or M-Pesa Daraja inside `app/api/orders/route.ts`.
* Machine meshes are procedural (your supplied `blender.glb` was too low-poly to use). Swap in better GLB models per machine in `rigs.ts` if you commission/buy them.
* Verified in headless Chromium (software GL): every machine plays its full timeline with no runtime errors; blender, cold-press and citrus-press frames were reviewed. Centrifugal and bullet run the same code paths but were not visually reviewed. Test on a real phone before launch.
* No user accounts, e-mail/SMS notifications or rider app yet.
