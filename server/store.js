// MongoDB when MONGODB_URI is set, otherwise a local JSON file (development only).
import { MongoClient } from 'mongodb';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

function mongoStore(uri) {
  let ready;
  const col = async (name) => {
    ready ??= new MongoClient(uri).connect().catch((e) => { ready = undefined; throw e; });
    return (await ready).db(process.env.MONGODB_DB || 'portfolio').collection(name);
  };
  return {
    list: async (name) => (await col(name)).find().toArray(),
    get: async (name, id) => (await col(name)).findOne({ _id: id }),
    put: async (name, doc) => { await (await col(name)).replaceOne({ _id: doc._id }, doc, { upsert: true }); return doc; },
    remove: async (name, id) => (await (await col(name)).deleteOne({ _id: id })).deletedCount > 0,
  };
}

function fileStore(path = process.env.DATA_FILE || '.data/db.json') {
  let data;
  let queue = Promise.resolve();
  const load = async () => {
    if (data) return data;
    try { data = JSON.parse(await readFile(path, 'utf8')); }
    catch (e) { if (e.code !== 'ENOENT') throw e; data = {}; }
    return data;
  };
  const save = () => (queue = queue.then(async () => {
    await mkdir(path.split('/').slice(0, -1).join('/') || '.', { recursive: true });
    await writeFile(path, JSON.stringify(data));
  }));
  const rows = async (name) => ((await load())[name] ??= {});
  return {
    list: async (name) => Object.values(await rows(name)),
    get: async (name, id) => { const r = await rows(name); return Object.hasOwn(r, id) ? r[id] : null; },
    put: async (name, doc) => { (await rows(name))[doc._id] = doc; await save(); return doc; },
    remove: async (name, id) => {
      const r = await rows(name);
      if (!Object.hasOwn(r, id)) return false;
      delete r[id]; await save(); return true;
    },
  };
}

export function createStore() {
  if (process.env.MONGODB_URI) return mongoStore(process.env.MONGODB_URI);
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI is required in production');
  }
  return fileStore();
}
