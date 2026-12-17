import { useEffect, useRef, useState } from 'react';
import { api } from '../shared/api.js';
import { cropOf, cropStyle } from '../shared/crop.js';

const NAV = [['about', 'About'], ['experience', 'Experience'], ['projects', 'Projects'], ['contact', 'Contact']];
const STACK = [['frontend', 'Front end'], ['backend', 'Back end'], ['databases', 'Databases'], ['ai', 'AI'], ['mobile', 'Mobile'], ['uiux', 'UI/UX'], ['deployment', 'Deployment'], ['extra', 'Extras']];
const TOOLS = [['vscode', 'VS Code'], ['claude-code', 'Claude Code'], ['git', 'Git Bash'], ['github', 'GitHub'], ['codex', 'Codex'], ['figma', 'Figma']];
function GlobeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c2.6 2.7 3.9 5.9 3.9 9.5s-1.3 6.8-3.9 9.5c-2.6-2.7-3.9-5.9-3.9-9.5S9.4 5.2 12 2.5z" />
    </svg>
  );
}

const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    api('/site').then(setData).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  useEffect(() => {
    if (!data) return;
    document.title = `${data.profile.name}, ${data.profile.role}`;
    // Content loads after the browser has already tried to jump to the #section.
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [data]);

  if (!data) {
    return (
      <main className="state" aria-live="polite">
        <p>{error || 'Loading portfolio…'}</p>
        {error && <button className="btn" onClick={load}>Try again</button>}
      </main>
    );
  }

  const { profile, experience, projects } = data;
  return (
    <>
      <Header />
      <main id="top">
        <Hero profile={profile} />

        <Section id="experience" title="Work experience">
          {experience.length === 0 && <p>No experience added yet.</p>}
          <ol className="timeline">
            {experience.map((job) => (
              <li key={job._id}>
                {job.period && <p className="period">{job.period}</p>}
                <h3>{job.company}</h3>
                {job.role && <p className="company">{job.role}</p>}
                {job.description && <p className="job-text">{job.description}</p>}
                {job.liveUrl && <a className="btn live" href={job.liveUrl} target="_blank" rel="noreferrer">
                  <GlobeIcon />
                  Live site
                </a>}
              </li>
            ))}
          </ol>
        </Section>

        <section id="projects" className="section wrap">
          <h2>Projects</h2>
          {projects.length === 0 && <p>No projects published yet.</p>}
          <div className="grid">
            {projects.map((p) => <Project key={p._id} p={p} />)}
          </div>
        </section>

        <Contact profile={profile} />
      </main>
    </>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  return (
    <header className="header">
      <div>
        <button className="menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
          <svg width="26" height="26" viewBox="0 0 26 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 7h20M3 13h20M3 19h20" />
          </svg>
        </button>
        <nav id="nav" className={open ? 'open' : ''}>
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
      </div>
    </header>
  );
}

function Hero({ profile }) {
  const nameRef = useRef(null);
  // Size the name so it spans the full content width, whatever its length.
  useEffect(() => {
    const el = nameRef.current;
    const fit = () => {
      el.style.fontSize = '100px';
      const size = (100 * el.parentElement.clientWidth) / el.scrollWidth;
      el.style.fontSize = `${Math.min(size * 0.995, 260)}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [profile.name, profile.age]);

  return (
    <section id="about" className="hero">
      <div className="wrap">
        {profile.photoId && <img className="pfp" src={`/api/images/${profile.photoId}`} alt={`Photo of ${profile.name}`} width="280" height="280" />}
        <div><h1 ref={nameRef}>{profile.name}{profile.age && `, ${profile.age}`}</h1></div>
      </div>
      <div className="band">
        <div className="wrap chat">
          <h2 className="msg ask">Who am I?</h2>
          <div className="msg reply who-answer"><p>{profile.role}</p></div>
          {profile.builds && (
            <>
              <h2 className="msg ask">What can I build?</h2>
              <div className="msg reply"><p>{profile.builds}</p></div>
            </>
          )}
          {STACK.some(([key]) => list(profile[key]).length > 0) && (
            <>
              <h2 className="msg ask">What's my tech stack?</h2>
              <div className="msg reply">
                {STACK.map(([key, label]) => list(profile[key]).length > 0 && (
                  <div className="stack" key={label}>
                    <h3>{label}</h3>
                    <p>{list(profile[key]).join(', ')}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          <h2 className="msg ask">Which tools do I use?</h2>
          <div className="msg reply">
            <ul className="tools">
              {TOOLS.map(([file, label]) => (
                <li key={file}><img src={`/logos/${file}.svg`} alt="" width="40" height="40" /><span>{label}</span></li>
              ))}
            </ul>
          </div>
          {profile.resume && <a className="btn outline resume" href={profile.resume} target="_blank" rel="noreferrer">Résumé</a>}
        </div>
      </div>
    </section>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="section wrap split">
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Gallery({ title, ids, crops }) {
  const [index, setIndex] = useState(0);
  return (
    <>
      <div className="shots" onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {ids.map((id, i) => (
          <div className="shot" key={id}>
            <img src={`/api/images/${id}`} alt={`Preview ${i + 1} of ${title}`} style={cropStyle(cropOf(crops, id))} loading={i ? 'lazy' : undefined} />
          </div>
        ))}
      </div>
      {ids.length > 1 && (
        <div className="dots" aria-hidden="true">
          {ids.map((id, i) => <i key={id} className={i === index ? 'on' : ''} />)}
        </div>
      )}
    </>
  );
}

function Project({ p }) {
  const images = p.images?.length ? p.images : p.imageId ? [p.imageId] : [];
  return (
    <article className="project">
      <div className="cover">
        {images.length > 0
          ? <Gallery title={p.title} ids={images} crops={p.crops} />
          : <span aria-hidden="true">{p.title}</span>}
      </div>
      <h3>{p.title}</h3>
      <p>{p.summary}</p>
      {p.problem && (
        <details className="about-project">
          <summary>What problem it solved</summary>
          <p>{p.problem}</p>
        </details>
      )}
      {list(p.tech).length > 0 && <p className="tech">{list(p.tech).join(', ')}</p>}
      {(p.liveUrl || p.codeUrl) && (
        <p className="links">
          {p.liveUrl && <a className="btn outline live" href={p.liveUrl} target="_blank" rel="noreferrer"><GlobeIcon />Live site</a>}
          {p.codeUrl && <a className="btn live github" href={p.codeUrl} target="_blank" rel="noreferrer"><img src="/logos/github.svg" alt="" width="16" height="16" />GitHub repository</a>}
        </p>
      )}
    </article>
  );
}

const EMPTY = { name: '', email: '', message: '', website: '' };

function Contact({ profile }) {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState({ type: '', text: '' });
  const sending = status.type === 'sending';
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function send(e) {
    e.preventDefault();
    setStatus({ type: 'sending', text: '' });
    try {
      await api('/messages', { method: 'POST', body: form });
      setForm(EMPTY);
      setStatus({ type: 'ok', text: 'Message sent. I will reply to your email.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  }

  const links = [
    profile.email && ['Email', `mailto:${profile.email}`, profile.email],
    profile.phone && ['Phone', `tel:${profile.phone.replace(/[^+\d]/g, '')}`, profile.phone],
    profile.instagram && ['Instagram', profile.instagram],
    profile.github && ['GitHub', profile.github],
    profile.linkedin && ['LinkedIn', profile.linkedin],
  ].filter(Boolean);

  return (
    <section id="contact" className="contact">
      <div className="wrap section split">
        <div>
          <h2>Contact</h2>
          <p className="lead">Have a role or a project in mind? Send me a message.</p>
          <ul className="contact-links">
            {links.map(([label, href, text]) => (
              <li key={label}>
                <a href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>{text || label}</a>
              </li>
            ))}
          </ul>
          {profile.location && <p className="lead">{profile.location}</p>}
        </div>
        <form onSubmit={send}>
          <label>Your name<input required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} /></label>
          <label>Your email<input required type="email" maxLength={150} autoComplete="email" value={form.email} onChange={set('email')} /></label>
          <label>Message<textarea required rows={5} maxLength={3000} value={form.message} onChange={set('message')} /></label>
          <input className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={form.website} onChange={set('website')} />
          <button className="btn send" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
          <p role="status" className={`status ${status.type}`}>{status.text}</p>
        </form>
      </div>
      <footer className="wrap">© {new Date().getFullYear()} {profile.name}</footer>
    </section>
  );
}
