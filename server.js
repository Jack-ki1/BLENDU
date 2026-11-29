import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';
const AUTO = process.env.AUTO_PROGRESS === 'true'; // demo: advance orders automatically
const DBF = path.join(process.env.DATA_DIR || path.join(__dir, 'data'), 'db.json');

/* ---------- persistence (single JSON file; swap for Postgres/SQLite when you scale) ---------- */
const db = fs.existsSync(DBF) ? JSON.parse(fs.readFileSync(DBF, 'utf8')) : { orders: [] };
const save = () => {
  fs.mkdirSync(path.dirname(DBF), { recursive: true });
  fs.writeFileSync(DBF + '.tmp', JSON.stringify(db, null, 1));
  fs.renameSync(DBF + '.tmp', DBF);
};

/* ---------- catalog: single source of truth for the studio and for pricing ---------- */
const F = (id, name, img, color, price, kcal, tag) => ({ id, name, img, color, price, kcal, tag });
const CATALOG = {
  currency: 'KES', baseFee: 100, deliveryFee: 200, freeOver: 2500, maxQty: 6,
  fruits: [
    F('banana', 'Banana', 'banana', '#f3d96b', 70, 89, 'Potassium'),
    F('strawberry', 'Strawberry', 'strawberry', '#ef4f6f', 110, 32, 'Vitamin C'),
    F('kiwi', 'Kiwi', 'kiwi_fruit', '#9ccc4a', 100, 61, 'Fibre'),
    F('blueberry', 'Blueberry', 'blueberries', '#5f63c4', 160, 57, 'Antioxidants'),
    F('mango', 'Mango', 'mango', '#ffb02e', 120, 60, 'Vitamin A'),
    F('pineapple', 'Pineapple', 'pineapple', '#f7d54a', 100, 50, 'Bromelain'),
    F('orange', 'Orange', 'tangerine', '#ff9a2e', 70, 47, 'Vitamin C'),
    F('apple', 'Green apple', 'green_apple', '#b7d86a', 60, 52, 'Fibre'),
    F('watermelon', 'Watermelon', 'watermelon', '#ff6b7f', 80, 30, 'Hydration'),
    F('peach', 'Peach', 'peach', '#ffb08a', 110, 39, 'Vitamin A'),
    F('lemon', 'Lemon', 'lemon', '#f6e24d', 60, 29, 'Zing'),
    F('cherry', 'Cherry', 'cherries', '#c4203f', 170, 63, 'Anthocyanins'),
    F('raspberry', 'Raspberry', 'cherries', '#d9284d', 170, 52, 'Manganese'),
    F('blackberry', 'Blackberry', 'blueberries', '#3a2256', 170, 43, 'Vitamin K'),
  ],
  machines: [{ id: 'countertop', name: 'Countertop Blender', desc: 'Blends whole fruit into thick, creamy smoothies', price: 0 }],
  colourways: [ // machine finishes, like the Vitamix / Breville ranges
    { id: 'steel', name: 'Brushed steel', hex: '#c9ccd1' },
    { id: 'onyx', name: 'Onyx', hex: '#2c2c31' },
    { id: 'red', name: 'Candy red', hex: '#c01f2f' },
    { id: 'pearl', name: 'Pearl', hex: '#f1eee6' },
  ],
  programs: [ // presets with a timer, like Blendtec / Vitamix preset cycles
    { id: 'smooth', name: 'Smoothie', desc: 'Thick & creamy · 0:45', secs: 45, price: 0 },
    { id: 'silky', name: 'Silky', desc: 'Extra-fine, light body · 1:00', secs: 60, price: 60 },
    { id: 'frappe', name: 'Iced frappé', desc: 'Crushed ice, extra chill · 0:30', secs: 30, price: 80 },
  ],
  sizes: [{ id: '350', ml: 350, mult: 0.8 }, { id: '500', ml: 500, mult: 1 }, { id: '750', ml: 750, mult: 1.4 }],
  slots: ['Today, 5–7 pm', 'Tomorrow, 8–10 am', 'Tomorrow, 5–7 pm'],
  payments: [{ id: 'cod', name: 'Pay on delivery' }, { id: 'card_test', name: 'Card (test mode — no charge)' }],
};
/* Real fruit photos are sliced from the brand sheets by `npm run assets` into public/assets/photo.
   If present they replace the 3D-render fallbacks; raspberry/blackberry only exist as photos. */
const PHOTO = { banana: 'banana-1', strawberry: 'strawberry-1', kiwi: 'kiwi-1', blueberry: 'berry-2', raspberry: 'berry-1', blackberry: 'berry-3' };
const photoOk = (f) => fs.existsSync(path.join(__dir, 'public', 'assets', 'photo', f + '.png'));
const catalog = () => ({
  ...CATALOG,
  fruits: CATALOG.fruits.flatMap((f) => { const p = PHOTO[f.id], ok = p && photoOk(p); return ok ? [{ ...f, photo: `/assets/photo/${p}.png` }] : (f.id === 'raspberry' || f.id === 'blackberry') ? [] : [f]; }),
});
const FLOW = ['received', 'pressing', 'bottled', 'out_for_delivery', 'delivered'];

/* ---------- pricing is ALWAYS computed here, never trusted from the browser ---------- */
const by = (list, id) => list.find((x) => x.id === id);
function quote(d = {}) {
  const ids = [...new Set(Array.isArray(d.fruits) ? d.fruits : [])];
  const fr = ids.map((id) => by(CATALOG.fruits, id));
  const pr = by(CATALOG.programs, d.program), sz = by(CATALOG.sizes, d.size);
  const mc = by(CATALOG.machines, d.machine), cw = by(CATALOG.colourways, d.colourway);
  const qty = Math.round(+d.qty || 1);
  if (fr.length < 2 || fr.length > 4 || fr.some((x) => !x) || !pr || !sz || !mc || !cw || qty < 1 || qty > CATALOG.maxQty) return null;
  const unit = Math.round(((fr.reduce((a, x) => a + x.price, 0) + CATALOG.baseFee + pr.price + mc.price) * sz.mult) / 10) * 10;
  const sub = unit * qty, delivery = sub >= CATALOG.freeOver ? 0 : CATALOG.deliveryFee;
  return { fruits: ids, machine: mc.id, colourway: cw.id, program: pr.id, size: sz.id, ml: sz.ml, qty, unit, sub, delivery, total: sub + delivery };
}

/* ---------- helpers ---------- */
const norm = (p) => String(p || '').replace(/\D/g, '').slice(-9);
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
const pub = (o) => ({ id: o.id, status: o.status, timeline: o.timeline, design: o.design, totals: o.totals, slot: o.slot, payment: o.payment, city: o.city, address: o.address, name: o.name.split(' ')[0], createdAt: o.createdAt });
const hits = new Map();
const limited = (ip) => { const n = Date.now(), a = (hits.get(ip) || []).filter((t) => n - t < 3.6e6); a.push(n); hits.set(ip, a); return a.length > 20; };
const safeEq = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
const admin = (req, res, next) => (safeEq(req.get('x-admin-key') || '', ADMIN_KEY) ? next() : res.status(401).json({ error: 'Unauthorized' }));

/* ---------- app ---------- */
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' }); next(); });

app.get('/api/health', (req, res) => res.json({ ok: true, orders: db.orders.length }));
app.get('/api/catalog', (req, res) => res.json(catalog()));
app.post('/api/quote', (req, res) => { const q = quote(req.body); q ? res.json(q) : res.status(422).json({ error: 'Choose 2–4 fruits, a program, size and colourway.' }); });

app.post('/api/orders', (req, res) => {
  if (limited(req.ip)) return res.status(429).json({ error: 'Too many orders from this address. Try again later.' });
  const b = req.body || {}, q = quote(b.design), c = b.customer || {}, errors = {};
  if (!q) errors.design = 'Invalid juice design.';
  const name = clean(c.name, 60), phone = String(c.phone || '').replace(/[^\d+]/g, ''), address = clean(c.address, 160), city = clean(c.city, 40) || 'Nairobi';
  if (name.length < 2) errors.name = 'Enter your name.';
  if (norm(phone).length < 9) errors.phone = 'Enter a valid phone number.';
  if (address.length < 5) errors.address = 'Enter your delivery address.';
  if (!CATALOG.slots.includes(b.slot)) errors.slot = 'Choose a delivery slot.';
  if (!by(CATALOG.payments, b.payment)) errors.payment = 'Choose a payment method.';
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Please fix the highlighted fields.', errors });
  const now = new Date().toISOString();
  const o = {
    id: 'BLD-' + crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase(),
    status: 'received', timeline: [{ status: 'received', at: now }],
    design: { ...q, name: clean(b.design.name, 26) || 'My Mix' },
    totals: { unit: q.unit, qty: q.qty, sub: q.sub, delivery: q.delivery, total: q.total, currency: CATALOG.currency },
    name, phone, address, city, slot: b.slot,
    payment: { method: b.payment, paid: b.payment === 'card_test', note: b.payment === 'card_test' ? 'Test mode: no money was charged' : 'Collect on delivery' },
    createdAt: now,
  };
  db.orders.push(o); save();
  res.status(201).json(pub(o));
});

app.get('/api/orders/:id', (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id.toUpperCase());
  if (!o || norm(o.phone) !== norm(req.query.phone)) return res.status(404).json({ error: 'No order found for that ID and phone number.' });
  res.json(pub(o));
});

app.get('/api/admin/orders', admin, (req, res) => res.json(db.orders.slice().reverse()));
app.patch('/api/admin/orders/:id', admin, (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Not found' });
  if (!FLOW.includes(req.body?.status)) return res.status(422).json({ error: 'Bad status' });
  if (o.status !== req.body.status) { o.status = req.body.status; o.timeline.push({ status: o.status, at: new Date().toISOString() }); if (o.status === 'delivered' && o.payment.method === 'cod') o.payment.paid = true; save(); }
  res.json(o);
});

app.use('/vendor/three', express.static(path.join(__dir, 'node_modules/three'), { maxAge: '7d' }));
app.use(express.static(path.join(__dir, 'public'), { extensions: ['html'] }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => { console.error(err); res.status(err.status || 500).json({ error: 'Server error' }); });

if (AUTO) setInterval(() => {
  let ch = false;
  for (const o of db.orders) { const i = FLOW.indexOf(o.status); if (i < FLOW.length - 1) { o.status = FLOW[i + 1]; o.timeline.push({ status: o.status, at: new Date().toISOString() }); ch = true; } }
  if (ch) save();
}, 15000);

app.listen(PORT, HOST, () => {
  console.log(`Blendu running on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (ADMIN_KEY === 'change-me') console.warn('WARNING: set ADMIN_KEY in .env before deploying');
});
