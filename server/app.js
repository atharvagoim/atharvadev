import express from 'express';
import jwt from 'jsonwebtoken';
import { randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { createStore } from './store.js';
import * as seed from './seed.js';

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const FIELDS = {
  projects: {
    title: { max: 100, required: true }, summary: { max: 600, required: true },
    tech: { max: 300 }, liveUrl: { max: 500, url: true }, codeUrl: { max: 500, url: true },
    about: { max: 2000 }, problem: { max: 2000 }, images: { ids: true, max: 6 }, crops: { crops: true },
    order: { number: true }, published: { boolean: true },
  },
  experience: {
    role: { max: 120 }, liveUrl: { max: 500, url: true }, company: { max: 120, required: true },
    period: { max: 60 }, description: { max: 1500 }, order: { number: true },
  },
  qualifications: {
    degree: { max: 120, required: true }, institution: { max: 120, required: true },
    period: { max: 60 }, score: { max: 60 }, order: { number: true },
  },
  profile: {
    photoId: { max: 60 }, age: { max: 3 },
    name: { max: 60, required: true }, role: { max: 100, required: true },
    about: { max: 3000 }, frontend: { max: 600 }, backend: { max: 600 }, databases: { max: 600 }, ai: { max: 600 }, mobile: { max: 600 }, uiux: { max: 600 }, deployment: { max: 600 }, extra: { max: 600 }, builds: { max: 1000 },
    email: { max: 150, email: true }, phone: { max: 30 }, location: { max: 100 },
    github: { max: 300, url: true }, linkedin: { max: 300, url: true },
    instagram: { max: 300, url: true }, resume: { max: 500, url: true },
  },
  messages: {
    name: { max: 80, required: true }, email: { max: 150, required: true, email: true },
    message: { max: 3000, required: true },
  },
};

// Keeps only known fields, so a request cannot write anything else.
function clean(kind, body = {}) {
  const out = {};
  for (const [key, rule] of Object.entries(FIELDS[kind])) {
    if (rule.number) { out[key] = Number.isFinite(Number(body[key])) ? Number(body[key]) : 0; continue; }
    if (rule.ids) {
      const ids = Array.isArray(body[key]) ? body[key] : [];
      out[key] = ids.filter((id) => typeof id === 'string' && /^[A-Za-z0-9-]{1,60}$/.test(id)).slice(0, rule.max);
      continue;
    }
    if (rule.crops) {
      const num = (v, lo, hi, fallback) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : fallback);
      const given = body[key] && typeof body[key] === 'object' ? body[key] : {};
      out[key] = Object.fromEntries((out.images || []).filter((id) => given[id] && typeof given[id] === 'object')
        .map((id) => [id, { x: num(given[id].x, 0, 100, 50), y: num(given[id].y, 0, 100, 0), z: num(given[id].z, 1, 3, 1) }]));
      continue;
    }
    if (rule.boolean) { out[key] = body[key] !== false; continue; }
    const value = typeof body[key] === 'string' ? body[key].trim() : '';
    if (rule.required && !value) throw new HttpError(400, `Enter a value for ${key}.`);
    if (value.length > rule.max) throw new HttpError(400, `${key} must be ${rule.max} characters or fewer.`);
    if (value && rule.url && !/^https?:\/\/\S+$/i.test(value)) throw new HttpError(400, `${key} must start with http:// or https://`);
    if (value && rule.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new HttpError(400, 'Enter a valid email address.');
    out[key] = value;
  }
  return out;
}

const digest = (s) => createHash('sha256').update(String(s)).digest();
// Every image a stored item uses, including the older single imageId field.
const imagesOf = (doc) => [...(doc?.images || []), doc?.imageId].filter(Boolean);
const byOrder = (a, b) => a.order - b.order || a._id.localeCompare(b._id);

export function createApp(store = createStore()) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  let seeded;
  const ensureSeed = () => (seeded ??= (async () => {
    if (await store.get('profile', 'main')) return;
    for (const p of seed.projects) await store.put('projects', p);
    for (const e of seed.experience) await store.put('experience', e);
    for (const q of seed.qualifications) await store.put('qualifications', q);
    await store.put('profile', seed.profile); // written last: marks seeding complete
  })().catch((e) => { seeded = undefined; throw e; }));
  app.use('/api', async (req, res, next) => { await ensureSeed(); next(); });

  // Fixed-window limiter kept in the database so it also works on serverless.
  async function limit(req, bucket, max, minutes) {
    const _id = digest(`${bucket}:${req.ip}`).toString('hex');
    const now = Date.now();
    let hit = await store.get('limits', _id);
    if (!hit || hit.until < now) hit = { _id, count: 0, until: now + minutes * 60_000 };
    if (hit.count >= max) throw new HttpError(429, 'Too many attempts. Try again later.');
    await store.put('limits', { ...hit, count: hit.count + 1 });
  }

  const secrets = () => {
    const { ADMIN_PASSWORD: password, JWT_SECRET: secret } = process.env;
    if (!password || !secret) throw new HttpError(500, 'Set ADMIN_PASSWORD and JWT_SECRET on the server.');
    // Changing the password also signs out every existing session.
    return { password, key: secret + digest(password).toString('hex') };
  };

  const admin = (req, res, next) => {
    const { key } = secrets();
    try { jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''), key, { algorithms: ['HS256'] }); }
    catch { throw new HttpError(401, 'Your session has ended. Sign in again.'); }
    next();
  };

  app.get('/api/site', async (req, res) => {
    const [profile, projects, experience, qualifications] = await Promise.all([
      store.get('profile', 'main'), store.list('projects'), store.list('experience'), store.list('qualifications'),
    ]);
    res.json({
      profile, projects: projects.filter((p) => p.published).sort(byOrder),
      experience: experience.sort(byOrder), qualifications: qualifications.sort(byOrder),
    });
  });

  app.get('/api/images/:id', async (req, res) => {
    const img = await store.get('images', req.params.id);
    if (!img) throw new HttpError(404, 'Image not found.');
    res.set({ 'Content-Type': img.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.send(Buffer.from(img.data, 'base64'));
  });

  app.post('/api/messages', async (req, res) => {
    if (req.body?.website) return res.status(201).json({ ok: true }); // honeypot
    const doc = clean('messages', req.body);
    await limit(req, 'message', 5, 60);
    await store.put('messages', { _id: randomUUID(), ...doc, createdAt: new Date().toISOString() });
    res.status(201).json({ ok: true });
  });

  app.post('/api/login', async (req, res) => {
    const { password, key } = secrets();
    await limit(req, 'login', 8, 15);
    if (!timingSafeEqual(digest(req.body?.password ?? ''), digest(password))) throw new HttpError(401, 'Wrong password.');
    res.json({ token: jwt.sign({ admin: true }, key, { expiresIn: '12h' }) });
  });

  app.get('/api/admin/data', admin, async (req, res) => {
    const [profile, projects, experience, qualifications, messages] = await Promise.all([
      store.get('profile', 'main'), store.list('projects'), store.list('experience'), store.list('qualifications'), store.list('messages'),
    ]);
    res.json({
      profile, projects: projects.sort(byOrder), experience: experience.sort(byOrder), qualifications: qualifications.sort(byOrder),
      messages: messages.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  });

  app.put('/api/admin/profile', admin, async (req, res) => {
    const old = await store.get('profile', 'main');
    const doc = await store.put('profile', { _id: 'main', ...clean('profile', req.body) });
    if (old?.photoId && old.photoId !== doc.photoId) await store.remove('images', old.photoId);
    res.json(doc);
  });

  app.post('/api/admin/images', admin, async (req, res) => {
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(req.body?.dataUrl || '');
    if (!match) throw new HttpError(400, 'Upload a JPG, PNG or WebP image.');
    if (match[2].length > 1_800_000) throw new HttpError(413, 'That image is too large.');
    const _id = randomUUID();
    await store.put('images', { _id, type: match[1], data: match[2] });
    res.status(201).json({ id: _id });
  });

  app.put('/api/admin/order/:kind', admin, async (req, res) => {
    const { kind } = req.params;
    if (!['projects', 'experience', 'qualifications'].includes(kind)) throw new HttpError(404, 'Not found.');
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((id) => typeof id === 'string') : [];
    for (const [i, id] of ids.entries()) {
      const doc = await store.get(kind, id);
      if (doc && doc.order !== i + 1) await store.put(kind, { ...doc, order: i + 1 });
    }
    res.json({ ok: true });
  });

  for (const kind of ['projects', 'experience', 'qualifications']) {
    app.post(`/api/admin/${kind}`, admin, async (req, res) => {
      res.status(201).json(await store.put(kind, { _id: randomUUID(), ...clean(kind, req.body) }));
    });
    app.put(`/api/admin/${kind}/:id`, admin, async (req, res) => {
      const old = await store.get(kind, req.params.id);
      if (!old) throw new HttpError(404, 'That item no longer exists.');
      const doc = await store.put(kind, { _id: old._id, ...clean(kind, req.body) });
      const keep = imagesOf(doc);
      for (const id of imagesOf(old)) if (!keep.includes(id)) await store.remove('images', id);
      res.json(doc);
    });
  }

  app.delete('/api/admin/:kind/:id', admin, async (req, res) => {
    const { kind, id } = req.params;
    if (!['projects', 'experience', 'qualifications', 'messages'].includes(kind)) throw new HttpError(404, 'Not found.');
    const old = await store.get(kind, id);
    if (!old) throw new HttpError(404, 'That item no longer exists.');
    await store.remove(kind, id);
    for (const id of imagesOf(old)) await store.remove('images', id);
    res.json({ ok: true });
  });

  app.use('/api', () => { throw new HttpError(404, 'Not found.'); });

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (!err.status) console.error(err);
    res.status(status).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
  });

  return app;
}
