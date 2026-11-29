import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3999, URL = `http://localhost:${PORT}`, DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'blendu-'));
let srv;
const j = async (p, o) => { const r = await fetch(URL + p, o && { ...o, headers: { 'Content-Type': 'application/json', ...(o.headers || {}) }, body: o.body && JSON.stringify(o.body) }); return { s: r.status, b: await r.json() }; };
const design = { fruits: ['mango', 'banana'], machine: 'countertop', colourway: 'steel', program: 'smooth', size: '500', qty: 2 };
const customer = { name: 'Amina Otieno', phone: '+254712345678', address: '12 Kimathi Street', city: 'Nairobi' };

before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: DIR, ADMIN_KEY: 'k' }, stdio: 'pipe' });
  for (let i = 0; i < 40; i++) { try { await fetch(URL + '/api/health'); return; } catch { await new Promise((r) => setTimeout(r, 150)); } }
});
after(() => srv.kill());

test('catalog + server-side quote', async () => {
  assert.ok((await j('/api/catalog')).b.fruits.length >= 12);
  const q = await j('/api/quote', { method: 'POST', body: design });
  assert.equal(q.s, 200); assert.equal(q.b.sub, q.b.unit * 2); assert.equal(q.b.total, q.b.sub + q.b.delivery);
  assert.equal((await j('/api/quote', { method: 'POST', body: { ...design, fruits: ['mango'] } })).s, 422);
});
test('order lifecycle: validate → create → track → admin status', async () => {
  assert.equal((await j('/api/orders', { method: 'POST', body: { design, customer: { name: 'x' }, slot: 'nope', payment: 'cod' } })).s, 422);
  const o = await j('/api/orders', { method: 'POST', body: { design: { ...design, name: 'Mango Rush' }, customer, slot: 'Today, 5–7 pm', payment: 'cod' } });
  assert.equal(o.s, 201); assert.match(o.b.id, /^BLD-[0-9A-F]{6}$/); assert.ok(!('phone' in o.b));
  assert.equal((await j(`/api/orders/${o.b.id}?phone=0799999999`)).s, 404);
  assert.equal((await j(`/api/orders/${o.b.id}?phone=0712345678`)).b.status, 'received');
  assert.equal((await j('/api/admin/orders')).s, 401);
  const a = await j(`/api/admin/orders/${o.b.id}`, { method: 'PATCH', headers: { 'x-admin-key': 'k' }, body: { status: 'delivered' } });
  assert.equal(a.s, 200); assert.equal(a.b.payment.paid, true);
});
