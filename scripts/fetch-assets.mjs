// Downloads the four brand "cut-out sheets" (2048×2048 transparent PNG) and slices every bottle / fruit piece
// into its own local PNG under public/assets/photo, so the site never hot-links images at runtime (no CORS, no CSP issues).
//   npm run assets        – fetch + slice (re-run any time)
//   node scripts/fetch-assets.mjs --soft   – used by `npm start`: skips if already done, never fails the start
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'photo');
const HOST = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_';
const SHEETS = {
  berry: ['20261117_053958_8803e421-29b1-4c24-8efd-54cae3f479b4', [[233, 60, 598, 917], [1209, 272, 569, 573], [265, 1230, 579, 572], [1192, 1192, 626, 641]]],
  kiwi: ['20261117_053958_b5695e60-72da-4b5b-bfb7-a091d528af75', [[217, 90, 610, 874], [1204, 257, 619, 601], [250, 1197, 619, 522], [1200, 1186, 633, 650]]],
  banana: ['20261117_053958_6cf14029-4bce-4c9a-b9fc-1c5b185082e3', [[194, 76, 579, 873], [1205, 228, 596, 597], [230, 1181, 624, 648], [1193, 1182, 646, 659]]],
  strawberry: ['20261117_055135_cbfb5a8d-c52b-4358-a6ee-d941c6c42285', [[226, 88, 594, 887], [1190, 216, 561, 653], [257, 1168, 604, 662], [1240, 1169, 632, 686]]],
};
export async function slice(buf, key) {
  const { default: sharp } = await import('sharp');
  const out = {};
  for (const [i, [left, top, width, height]] of SHEETS[key][1].entries()) {
    await sharp(buf).extract({ left, top, width, height }).png({ compressionLevel: 9 }).toFile(path.join(OUT, `${key}-${i}.png`));
    out[`${key}-${i}`] = `/assets/photo/${key}-${i}.png`;
  }
  return out;
}
export async function main(soft) {
  const manifest = path.join(OUT, 'manifest.json');
  if (soft && fs.existsSync(manifest)) return;
  fs.mkdirSync(OUT, { recursive: true });
  const all = {};
  for (const key of Object.keys(SHEETS)) {
    const res = await fetch(HOST + SHEETS[key][0] + '.png');
    if (!res.ok) throw new Error(`${key}: HTTP ${res.status}`);
    Object.assign(all, await slice(Buffer.from(await res.arrayBuffer()), key));
    console.log('sliced', key);
  }
  fs.writeFileSync(manifest, JSON.stringify(all, null, 1));
  console.log('Photo assets ready →', OUT);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const soft = process.argv.includes('--soft');
  main(soft).catch((e) => { console.warn('[assets] skipped:', e.message, '— the site falls back to bundled 3D fruit renders.'); process.exit(soft ? 0 : 1); });
}
