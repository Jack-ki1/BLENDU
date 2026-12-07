import fs from 'node:fs';
import path from 'node:path';

export interface OrderRecord {
  id: string;
  status: 'received' | 'pressing' | 'bottled' | 'out_for_delivery' | 'delivered';
  timeline: Array<{ status: string; at: string }>;
  design: {
    name: string;
    fruits: string[];
    machine: string;
    colourway: string;
    program: string;
    size: string;
    ml: number;
    boosters?: string[];
    qty: number;
    unit: number;
    sub: number;
    delivery: number;
    total: number;
    totalKcal?: number;
  };
  totals: {
    unit: number;
    qty: number;
    sub: number;
    delivery: number;
    total: number;
    currency: string;
  };
  name: string;
  phone: string;
  address: string;
  city: string;
  slot: string;
  payment: {
    method: string;
    paid: boolean;
    note: string;
    transactionId?: string;
  };
  createdAt: string;
}

interface DatabaseSchema {
  orders: OrderRecord[];
}

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// In-memory cache for ultra-fast response and serverless fallback
let memDb: DatabaseSchema = { orders: [] };

function loadDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf8');
      memDb = JSON.parse(content);
      return memDb;
    }
  } catch (err) {
    console.warn('[DB] Failed reading disk DB, using in-memory state:', (err as Error).message);
  }
  return memDb;
}

function persistDb(): void {
  try {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    const tmp = DB_FILE + '.' + Date.now() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(memDb, null, 1), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    // In read-only serverless runtimes like Vercel, writing to local disk is skipped gracefully
    console.info('[DB] Note: Serverless environment write to disk bypassed (persisted in session memory).');
  }
}

// Initial seed
loadDb();

/* ---------- optional durable backend: Upstash Redis (REST) ----------
   Serverless hosts (Vercel/Netlify) have no persistent disk, so set UPSTASH_REDIS_REST_URL and
   UPSTASH_REDIS_REST_TOKEN (free tier) and orders are stored in Redis instead of local files. */
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const HASH = 'blendu:orders';
async function redis<T = unknown>(cmd: (string | number)[]): Promise<T> {
  const res = await fetch(REDIS_URL as string, { method: 'POST', headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd), cache: 'no-store' });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  return ((await res.json()) as { result: T }).result;
}
export const storageMode = REDIS_URL && REDIS_TOKEN ? 'redis' : 'file';
const up = (id: string) => id.toUpperCase();

export const db = {
  getOrders: async (): Promise<OrderRecord[]> => {
    if (storageMode === 'redis') { const flat = await redis<string[]>(['HVALS', HASH]); return flat.map((v) => JSON.parse(v) as OrderRecord).sort((a, b) => a.createdAt.localeCompare(b.createdAt)); }
    loadDb(); return memDb.orders;
  },
  findOrder: async (id: string): Promise<OrderRecord | undefined> => {
    if (storageMode === 'redis') { const v = await redis<string | null>(['HGET', HASH, up(id)]); return v ? (JSON.parse(v) as OrderRecord) : undefined; }
    loadDb(); return memDb.orders.find((o) => up(o.id) === up(id));
  },
  saveOrder: async (order: OrderRecord): Promise<void> => {
    if (storageMode === 'redis') { await redis(['HSET', HASH, up(order.id), JSON.stringify(order)]); return; }
    loadDb(); memDb.orders.push(order); persistDb();
  },
  updateOrder: async (id: string, updates: Partial<OrderRecord>): Promise<OrderRecord | null> => {
    if (storageMode === 'redis') { const cur = await db.findOrder(id); if (!cur) return null; const next = { ...cur, ...updates }; await redis(['HSET', HASH, up(id), JSON.stringify(next)]); return next; }
    loadDb(); const index = memDb.orders.findIndex((o) => up(o.id) === up(id)); if (index === -1) return null;
    memDb.orders[index] = { ...memDb.orders[index], ...updates }; persistDb(); return memDb.orders[index];
  },
};
