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

export const db = {
  getOrders: (): OrderRecord[] => {
    loadDb();
    return memDb.orders;
  },
  findOrder: (id: string): OrderRecord | undefined => {
    loadDb();
    return memDb.orders.find(o => o.id.toUpperCase() === id.toUpperCase());
  },
  saveOrder: (order: OrderRecord): void => {
    loadDb();
    memDb.orders.push(order);
    persistDb();
  },
  updateOrder: (id: string, updates: Partial<OrderRecord>): OrderRecord | null => {
    loadDb();
    const index = memDb.orders.findIndex(o => o.id.toUpperCase() === id.toUpperCase());
    if (index === -1) return null;
    memDb.orders[index] = { ...memDb.orders[index], ...updates };
    persistDb();
    return memDb.orders[index];
  }
};
