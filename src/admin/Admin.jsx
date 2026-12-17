import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../shared/api.js';
import { toJpegDataUrl } from './image.js';
import { cropOf, cropStyle } from '../shared/crop.js';

const KEY = 'portfolio-admin-token';
const storage = {
  get: () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } },
  set: (v) => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

// [key, label, type, required]
const SCHEMA = {
  projects: {
    one: 'project',
    title: (x) => x.title,
    sub: (x) => x.tech,
    blank: { title: '', summary: '', tech: '', liveUrl: '', codeUrl: '', about: '', problem: '', images: [], crops: {}, order: 0, published: true },
    fields: [
      ['title', 'Title', 'text', true],
      ['summary', 'What is it?', 'area', true],
      ['problem', 'What problem did it solve?', 'area'],
      ['codeUrl', 'GitHub repository link', 'url'],
      ['liveUrl', 'Live site link', 'url'],
      ['images', 'Preview images (first one is the cover, up to 6)', 'images'],
    ],
  },
  experience: {
    one: 'role',
    title: (x) => x.company,
    sub: (x) => [x.role, x.period].filter(Boolean).join(', '),
    blank: { role: '', company: '', period: '', description: '', order: 0 },
    fields: [
      ['company', 'Company or client', 'text', true], ['role', 'Role'], ['period', 'Dates, for example Jan 2026 to Jun 2026'],
      ['description', 'What you did', 'area'], ['liveUrl', 'Live site link', 'url'],
    ],
  },
  qualifications: {
    one: 'qualification',
    title: (x) => x.degree,
    sub: (x) => [x.institution, x.score].filter(Boolean).join(', '),
    blank: { degree: '', institution: '', period: '', score: '', order: 0 },
    fields: [
      ['degree', 'Degree', 'text', true], ['institution', 'University or college', 'text', true],
      ['period', 'Dates'], ['score', 'Score, for example CGPA 8.27'],
    ],
  },
  profile: {
    fields: [
      ['photoId', 'Profile photo', 'image'],
      ['name', 'Name', 'text', true], ['age', 'Age'], ['role', 'Who am I?', 'text', true],
      ['builds', 'What can I build?', 'area'],
      ['', 'Tech stack (separate items with commas)', 'heading'],
      ['frontend', 'Front end'], ['backend', 'Back end'], ['databases', 'Databases'],
      ['ai', 'AI'], ['deployment', 'Deployment'], ['extra', 'Extras'],
      ['', 'Contact', 'heading'],
      ['email', 'Email', 'email'], ['phone', 'Phone'], ['location', 'Location'],
      ['github', 'GitHub link', 'url'], ['linkedin', 'LinkedIn link', 'url'], ['instagram', 'Instagram link', 'url'], ['resume', 'Résumé link', 'url'],
    ],
  },
};
const TABS = [['projects', 'Projects'], ['experience', 'Experience'], ['qualifications', 'Qualifications'], ['profile', 'Profile'], ['messages', 'Messages']];

export default function Admin() {
  const [token, setToken] = useState(storage.get);
  const [notice, setNotice] = useState('');
  const signIn = (t) => { storage.set(t); setNotice(''); setToken(t); };
  const signOut = useCallback((why = '') => { storage.set(''); setNotice(why); setToken(''); }, []);
  return token ? <Dashboard token={token} signOut={signOut} /> : <Login onToken={signIn} notice={notice} />;
}

function Login({ onToken, notice }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(notice);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try { onToken((await api('/login', { method: 'POST', body: { password } })).token); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Portfolio admin</h1>
        <label>Password<input type="password" required autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p role="alert" className="error">{error}</p>
      </form>
    </main>
  );
}

function Dashboard({ token, signOut }) {
  const [tab, setTab] = useState('projects');
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const request = useCallback(async (path, options) => {
    try { return await api(path, { ...options, token }); }
    catch (err) {
      if (err.status === 401) signOut(err.message);
      throw err;
    }
  }, [token, signOut]);

  const refresh = useCallback(() => request('/admin/data').then(setData).catch((e) => setError(e.message)), [request]);
  useEffect(() => { refresh(); }, [refresh]);

  const go = (next) => { setTab(next); setEditing(null); setError(''); setDone(''); };

  async function save(values) {
    if (tab === 'profile') await request('/admin/profile', { method: 'PUT', body: values });
    else await request(`/admin/${tab}${values._id ? `/${values._id}` : ''}`, { method: values._id ? 'PUT' : 'POST', body: values });
    await refresh();
    setEditing(null);
    setDone('Saved.');
  }

  async function remove(item, label) {
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    setError(''); setDone('');
    try {
      await request(`/admin/${tab}/${item._id}`, { method: 'DELETE' });
      await refresh();
      setDone('Deleted.');
    } catch (e) { setError(e.message); }
  }

  const [dragging, setDragging] = useState('');
  const latest = useRef([]);

  function move(id, toId) {
    setData((d) => {
      const rows = [...d[tab]];
      const from = rows.findIndex((x) => x._id === id);
      const to = rows.findIndex((x) => x._id === toId);
      if (from < 0 || to < 0 || from === to) return d;
      rows.splice(to, 0, rows.splice(from, 1)[0]);
      latest.current = rows;
      return { ...d, [tab]: rows };
    });
  }

  async function saveOrder() {
    try {
      await request(`/admin/order/${tab}`, { method: 'PUT', body: { ids: latest.current.map((x) => x._id) } });
      setDone('Order saved.');
    } catch (e) { setError(e.message); refresh(); }
  }

  const grip = (item, index) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      latest.current = data[tab]; setDone(''); setDragging(item._id);
    },
    onPointerMove: (e) => {
      if (!dragging) return;
      const row = document.elementFromPoint(e.clientX, e.clientY)?.closest('li[data-id]');
      if (row) move(dragging, row.dataset.id);
    },
    onPointerUp: () => { if (dragging) { setDragging(''); saveOrder(); } },
    onPointerCancel: () => setDragging(''),
    onKeyDown: (e) => {
      const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      const target = data[tab][index + step];
      if (!step || !target) return;
      e.preventDefault(); setDone(''); latest.current = data[tab]; move(item._id, target._id); saveOrder();
    },
  });

  const schema = SCHEMA[tab];
  const nextOrder = () => Math.max(0, ...data[tab].map((x) => x.order)) + 1;

  return (
    <div className="shell">
      <aside>
        <strong>Portfolio admin</strong>
        <nav aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
              {label}{id === 'messages' && data?.messages.length ? ` (${data.messages.length})` : ''}
            </button>
          ))}
        </nav>
        <div className="aside-foot">
          <a href="/" target="_blank" rel="noreferrer">View site</a>
          <button onClick={() => signOut()}>Sign out</button>
        </div>
      </aside>

      <main className="panel">
        <div className="panel-head">
          <h1>{TABS.find(([id]) => id === tab)[1]}</h1>
          {data && !editing && schema?.one && (
            <button className="btn" onClick={() => { setDone(''); setEditing({ ...schema.blank, order: nextOrder() }); }}>Add {schema.one}</button>
          )}
        </div>
        <p role="alert" className="error">{error}</p>
        <p role="status" className="done">{done}</p>

        {!data && !error && <p>Loading…</p>}
        {!data && error && <button className="btn" onClick={() => { setError(''); refresh(); }}>Try again</button>}

        {data && tab === 'profile' && <Form key="profile" fields={schema.fields} initial={data.profile} onSave={save} request={request} />}

        {data && schema?.one && (editing
          ? <Form key={editing._id || 'new'} fields={schema.fields} initial={editing} onSave={save} onCancel={() => setEditing(null)} request={request} />
          : (
            <ul className="rows">
              {data[tab].length === 0 && <li>Nothing here yet. Add your first {schema.one}.</li>}
              {data[tab].map((item, index) => (
                <li key={item._id} data-id={item._id} className={dragging === item._id ? 'dragging' : ''}>
                  <button type="button" className="grip" aria-label={`Move ${schema.title(item)}. Drag, or use the up and down arrow keys.`} {...grip(item, index)}>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                      <circle cx="6" cy="4" r="1.6" /><circle cx="12" cy="4" r="1.6" /><circle cx="6" cy="9" r="1.6" /><circle cx="12" cy="9" r="1.6" /><circle cx="6" cy="14" r="1.6" /><circle cx="12" cy="14" r="1.6" />
                    </svg>
                  </button>
                  <div>
                    <strong>{schema.title(item)}</strong>
                    {item.published === false && <em>Hidden</em>}
                    <span>{schema.sub(item)}</span>
                  </div>
                  <div className="row-actions">
                    <button className="btn outline" onClick={() => { setDone(''); setEditing(item); }}>Edit</button>
                    <button className="btn outline danger" onClick={() => remove(item, schema.title(item))}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {data && tab === 'messages' && (
          <ul className="rows">
            {data.messages.length === 0 && <li>No messages yet. They appear here when someone uses the contact form.</li>}
            {data.messages.map((m) => (
              <li key={m._id}>
                <div>
                  <strong>{m.name}</strong>
                  <a href={`mailto:${m.email}`}>{m.email}</a>
                  <span>{new Date(m.createdAt).toLocaleString()}</span>
                  <p>{m.message}</p>
                </div>
                <div className="row-actions">
                  <button className="btn outline danger" onClick={() => remove(m, `message from ${m.name}`)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function Form({ fields, initial, onSave, onCancel, request }) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [dragImg, setDragImg] = useState('');
  const [cropId, setCropId] = useState('');
  const grab = useRef(null);
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }));

  async function upload(key, file) {
    if (!file) return;
    setBusy('upload'); setError('');
    try {
      const dataUrl = await toJpegDataUrl(file);
      set(key, (await request('/admin/images', { method: 'POST', body: { dataUrl } })).id);
    } catch (e) { setError(e.message); }
    setBusy('');
  }

  async function uploadMany(key, files) {
    const room = 6 - (values[key] || []).length;
    const picked = Array.from(files).slice(0, Math.max(room, 0));
    if (!picked.length) { setError('You can add up to 6 images. Remove one first.'); return; }
    setBusy('upload'); setError('');
    try {
      const ids = [];
      for (const file of picked) {
        const dataUrl = await toJpegDataUrl(file);
        ids.push((await request('/admin/images', { method: 'POST', body: { dataUrl } })).id);
      }
      setValues((v) => ({ ...v, [key]: [...(v[key] || []), ...ids] }));
    } catch (e) { setError(e.message); }
    setBusy('');
  }

  async function submit(e) {
    e.preventDefault();
    setBusy('save'); setError('');
    try { await onSave(values); }
    catch (err) { setError(err.message); }
    setBusy('');
  }

  return (
    <form className="editor" onSubmit={submit}>
      {fields.map(([key, label, type = 'text', required]) => {
        if (type === 'heading') return <h2 key={label} className="group">{label}</h2>;
        if (type === 'check') {
          return (
            <label key={key} className="check">
              <input type="checkbox" checked={values[key] !== false} onChange={(e) => set(key, e.target.checked)} />{label}
            </label>
          );
        }
        if (type === 'images') {
          const ids = values[key] || [];
          const shift = (id, toId) => setValues((v) => {
            const rows = [...v[key]];
            const from = rows.indexOf(id), to = rows.indexOf(toId);
            if (from < 0 || to < 0 || from === to) return v;
            rows.splice(to, 0, rows.splice(from, 1)[0]);
            return { ...v, [key]: rows };
          });
          return (
            <div key={key} className="upload">
              <label>{label}<input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(e) => { uploadMany(key, e.target.files); e.target.value = ''; }} /></label>
              {busy === 'upload' && <p>Uploading…</p>}
              {ids.length > 0 && (
                <>
                  <p className="hint">How the cover looks on your site:</p>
                  <div className="cover-preview"><img src={`/api/images/${ids[0]}`} alt="Cover preview" style={cropStyle(cropOf(values.crops, ids[0]))} /></div>
                  <p className="hint">All images. Drag the handle to change the order. The first one is the cover.</p>
                  <ul className="thumbs">
                    {ids.map((id, i) => (
                      <li key={id} data-img={id} className={dragImg === id ? 'dragging' : ''}>
                        <div className="thumb-img">
                          <img src={`/api/images/${id}`} alt={`Preview ${i + 1}`} style={cropStyle(cropOf(values.crops, id))} />
                        </div>
                        <div className="thumb-bar">
                          <button
                            type="button" className="grip" aria-label={`Move image ${i + 1}. Drag, or use the arrow keys.`}
                            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDragImg(id); }}
                            onPointerMove={(e) => {
                              if (!dragImg) return;
                              const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('li[data-img]');
                              if (over) shift(dragImg, over.dataset.img);
                            }}
                            onPointerUp={() => setDragImg('')} onPointerCancel={() => setDragImg('')}
                            onKeyDown={(e) => {
                              const target = ids[i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0)];
                              if (!/^Arrow/.test(e.key) || !target || target === id) return;
                              e.preventDefault(); shift(id, target);
                            }}
                          >
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                              <circle cx="6" cy="4" r="1.6" /><circle cx="12" cy="4" r="1.6" /><circle cx="6" cy="9" r="1.6" /><circle cx="12" cy="9" r="1.6" /><circle cx="6" cy="14" r="1.6" /><circle cx="12" cy="14" r="1.6" />
                            </svg>
                          </button>
                          <span>{i === 0 ? 'Cover' : i + 1}</span>
                          <button type="button" className="btn outline" onClick={() => setCropId(cropId === id ? '' : id)}>Crop</button>
                          <button type="button" className="btn outline" onClick={() => set(key, ids.filter((x) => x !== id))}>Remove</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {ids.includes(cropId) && (() => {
                    const crop = cropOf(values.crops, cropId);
                    const change = (patch) => setValues((v) => ({ ...v, crops: { ...v.crops, [cropId]: { ...crop, ...patch } } }));
                    const clamp = (n) => Math.min(100, Math.max(0, n));
                    return (
                      <div className="crop-editor">
                        <p className="hint">Crop for image {ids.indexOf(cropId) + 1}. Drag the picture to move it, and use the slider to zoom.</p>
                        <div
                          className="crop-frame"
                          onPointerDown={(e) => {
                            const img = e.currentTarget.querySelector('img');
                            const box = e.currentTarget.getBoundingClientRect();
                            const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
                            grab.current = {
                              px: e.clientX, py: e.clientY, x: crop.x, y: crop.y,
                              overflowX: img.naturalWidth * scale - box.width, overflowY: img.naturalHeight * scale - box.height,
                            };
                            e.currentTarget.setPointerCapture(e.pointerId);
                          }}
                          onPointerMove={(e) => {
                            const g = grab.current;
                            if (!g) return;
                            change({
                              x: g.overflowX > 1 ? clamp(g.x - ((e.clientX - g.px) / g.overflowX) * 100) : g.x,
                              y: g.overflowY > 1 ? clamp(g.y - ((e.clientY - g.py) / g.overflowY) * 100) : g.y,
                            });
                          }}
                          onPointerUp={() => { grab.current = null; }}
                          onPointerCancel={() => { grab.current = null; }}
                        >
                          <img src={`/api/images/${cropId}`} alt="Crop preview" draggable="false" style={cropStyle(crop)} />
                        </div>
                        <label className="zoom">Zoom
                          <input type="range" min="1" max="3" step="0.05" value={crop.z} onChange={(e) => change({ z: Number(e.target.value) })} />
                        </label>
                        <div className="row-actions">
                          <button type="button" className="btn" onClick={() => setCropId('')}>Done</button>
                          <button type="button" className="btn outline" onClick={() => change({ x: 50, y: 0, z: 1 })}>Reset</button>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          );
        }
        if (type === 'image') {
          return (
            <div key={key} className="upload">
              <label>{label}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => upload(key, e.target.files[0])} /></label>
              {busy === 'upload' && <p>Uploading…</p>}
              {values[key] && (
                <>
                  <img src={`/api/images/${values[key]}`} alt={`Current ${label.toLowerCase()}`} />
                  <button type="button" className="btn outline" onClick={() => set(key, '')}>Remove {label.toLowerCase()}</button>
                </>
              )}
            </div>
          );
        }
        const props = { required, value: values[key] ?? '', onChange: (e) => set(key, e.target.value) };
        return (
          <label key={key}>
            {label}
            {type === 'area' ? <textarea rows={key === 'about' ? 8 : 3} {...props} /> : <input type={type} {...props} />}
          </label>
        );
      })}
      <p role="alert" className="error">{error}</p>
      <div className="row-actions">
        <button className="btn" disabled={!!busy}>{busy === 'save' ? 'Saving…' : 'Save'}</button>
        {onCancel && <button type="button" className="btn outline" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
