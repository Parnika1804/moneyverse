// Development-only design preview: an in-memory stand-in for the small part of
// Firestore this server uses, plus a fake auth that accepts one preview token.
// Enabled only when MONEYVERSE_PREVIEW=1 and NODE_ENV is not "production".
import crypto from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';

export const PREVIEW_TOKEN = 'moneyverse-preview';
export const PREVIEW_USER = Object.freeze({
  uid: 'preview-student',
  email: 'aarav@example.com',
  name: 'Aarav Mehta',
});

export function isPreviewMode(env = process.env) {
  return env.MONEYVERSE_PREVIEW === '1' && env.NODE_ENV !== 'production';
}

const SERVER_TIMESTAMP = FieldValue.serverTimestamp();

class PreviewTimestamp {
  constructor(date = new Date()) {
    this.date = date;
  }
  toDate() {
    return this.date;
  }
  toMillis() {
    return this.date.getTime();
  }
}

function resolveValue(value) {
  if (value && typeof value.isEqual === 'function' && value.isEqual(SERVER_TIMESTAMP)) {
    return new PreviewTimestamp();
  }
  if (Array.isArray(value)) return value.map(resolveValue);
  if (value && typeof value === 'object' && value.constructor === Object) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveValue(v)]));
  }
  return value;
}

function clone(value) {
  if (value instanceof PreviewTimestamp) return value;
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]));
  }
  return value;
}

function sortValue(value) {
  return value instanceof PreviewTimestamp ? value.toMillis() : value;
}

const store = new Map(); // document path -> data

class Snapshot {
  constructor(ref, data) {
    this.ref = ref;
    this.id = ref.id;
    this.exists = data !== undefined;
    this._data = data;
  }
  data() {
    return this._data === undefined ? undefined : clone(this._data);
  }
}

class DocRef {
  constructor(path) {
    this.path = path;
    this.id = path.split('/').pop();
  }
  collection(name) {
    return new CollectionRef(`${this.path}/${name}`);
  }
  async get() {
    return new Snapshot(this, store.get(this.path));
  }
  async set(data, options = {}) {
    const next = resolveValue(data);
    const existing = store.get(this.path);
    store.set(this.path, options.merge && existing ? { ...existing, ...next } : next);
  }
  async update(data) {
    const existing = store.get(this.path);
    if (!existing) throw new Error(`No document to update: ${this.path}`);
    const next = clone(existing);
    for (const [key, raw] of Object.entries(data)) {
      const parts = key.split('.');
      let target = next;
      for (const part of parts.slice(0, -1)) {
        target[part] = target[part] && typeof target[part] === 'object' ? target[part] : {};
        target = target[part];
      }
      target[parts.at(-1)] = resolveValue(raw);
    }
    store.set(this.path, next);
  }
}

class Query {
  constructor(path, order = null, max = null) {
    this.path = path;
    this.order = order;
    this.max = max;
  }
  orderBy(field, direction = 'asc') {
    return new Query(this.path, { field, direction }, this.max);
  }
  limit(n) {
    return new Query(this.path, this.order, n);
  }
  async get() {
    const prefix = `${this.path}/`;
    let docs = [...store.entries()]
      .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
      .map(([path, data]) => new Snapshot(new DocRef(path), data));
    if (this.order) {
      const { field, direction } = this.order;
      const sign = direction === 'desc' ? -1 : 1;
      docs.sort((a, b) => {
        const av = sortValue(a._data[field]);
        const bv = sortValue(b._data[field]);
        return av === bv ? 0 : av > bv ? sign : -sign;
      });
    }
    if (this.max != null) docs = docs.slice(0, this.max);
    return { docs, empty: docs.length === 0, size: docs.length };
  }
}

class CollectionRef extends Query {
  doc(id = crypto.randomUUID().replace(/-/g, '').slice(0, 20)) {
    return new DocRef(`${this.path}/${id}`);
  }
  async add(data) {
    const ref = this.doc();
    await ref.set(data);
    return ref;
  }
}

class Transaction {
  constructor() {
    this.writes = [];
  }
  get(ref) {
    return ref.get();
  }
  set(ref, data, options) {
    this.writes.push(() => ref.set(data, options));
  }
  update(ref, data) {
    this.writes.push(() => ref.update(data));
  }
}

export const previewDb = {
  collection(name) {
    return new CollectionRef(name);
  },
  async runTransaction(fn) {
    const tx = new Transaction();
    const result = await fn(tx);
    for (const write of tx.writes) await write();
    return result;
  },
};

export const previewAuth = {
  async verifyIdToken(token) {
    if (token !== PREVIEW_TOKEN) {
      const error = new Error('Invalid preview token');
      error.code = 'auth/argument-error';
      throw error;
    }
    return { ...PREVIEW_USER };
  },
};

/** Moves a document's createdAt into the past so seeded history spreads over days. */
export function backdate(path, daysAgo) {
  const data = store.get(path);
  if (data) data.createdAt = new PreviewTimestamp(new Date(Date.now() - daysAgo * 86400000));
}
