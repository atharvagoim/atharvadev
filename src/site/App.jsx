import { useEffect, useRef, useState } from 'react';
import { api } from '../shared/api.js';

const NAV = [['about', 'About'], ['experience', 'Experience'], ['projects', 'Projects'], ['contact', 'Contact']];
const STACK = [['frontend', 'Front end'], ['backend', 'Back end'], ['databases', 'Databases'], ['ai', 'AI'], ['mobile', 'Mobile'], ['uiux', 'UI/UX'], ['deployment', 'Deployment'], ['extra', 'Extras']];
const TOOLS = [['vscode', 'VS Code'], ['claude-code', 'Claude Code'], ['git', 'Git Bash'], ['github', 'GitHub'], ['codex', 'Codex'], ['figma', 'Figma']];
function LinkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
    </svg>
  );
}

const svg = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const ICONS = {
  Email: <svg {...svg}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.5 7l8.5 6 8.5-6" /></svg>,
  Phone: <svg {...svg}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>,
  Instagram: <svg {...svg}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></svg>,
  GitHub: <svg {...svg} viewBox="0 0 16 16" fill="currentColor" stroke="none"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.42 7.42 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" /></svg>,
  Website: <svg {...svg}><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c2.6 2.7 3.9 5.9 3.9 9.5s-1.3 6.8-3.9 9.5c-2.6-2.7-3.9-5.9-3.9-9.5S9.4 5.2 12 2.5z" /></svg>,
  LinkedIn: <svg {...svg} fill="currentColor" stroke="none"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" /></svg>,
};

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

  // Things slide or grow into place once, as they come into view. Time-based transitions run on the
  // compositor and stay smooth, unlike animations tied frame by frame to the scroll position.
  useEffect(() => {
    if (!data || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const groups = [
      ['.msg.ask, .section h2', 'from-left'],
      ['.msg.reply > p, .stack, .tools li, .contact .lead, .timeline li', 'from-right'],
      ['.project, .contact-links li', 'grow'],
    ];
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const [selector, kind] of groups) {
      for (const el of document.querySelectorAll(selector)) {
        if (el.getBoundingClientRect().top < window.innerHeight) continue; // already on screen: leave it be
        if (el.matches('.tools li, .contact-links li')) el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) % 6);
        el.classList.add('reveal', kind);
        io.observe(el);
      }
    }
    return () => io.disconnect();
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
                {job.liveUrl && <a className="visit" href={job.liveUrl} target="_blank" rel="noreferrer">Visit</a>}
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
    let width = 0;
    const fit = () => {
      // Phones fire resize when the address bar shows or hides while scrolling; only refit when the width changes.
      const w = el.parentElement.clientWidth;
      if (w === width) return;
      width = w;
      el.style.fontSize = '100px';
      const size = (100 * el.parentElement.clientWidth) / el.scrollWidth;
      el.style.fontSize = `${Math.min(size * 0.995, 260)}px`;
    };
    fit();
    document.fonts.ready.then(() => { width = 0; fit(); });
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [profile.name, profile.age]);

  return (
    <section id="about" className="hero">
      <div className="wrap">
        {profile.photoId && <img className="pfp" src={`/api/images/${profile.photoId}`} alt={`Photo of ${profile.name}`} width="280" height="280" />}
        <div><h1 ref={nameRef}>{profile.name}{profile.age && `, ${profile.age}`}</h1></div>
        <p className="see"><a className="btn see-projects" href="#projects">See projects</a></p>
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
              <h2 className="msg ask">What powers my work?</h2>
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

// The pictures are never put in a fixed frame: each keeps its own shape and only scales down to fit.
// They sit in a strip that can be swiped (or clicked through with the dots) and plays as a slideshow.
const SLIDE_MS = 4000;
function Gallery({ title, ids }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setIndex(Math.round(track.scrollLeft / track.clientWidth)));
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => { track.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);

  const go = (i) => {
    const track = trackRef.current;
    track.scrollTo({ left: i * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // Slideshow: advances on its own while on screen, and waits a while after the visitor touches it.
  useEffect(() => {
    if (ids.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const track = trackRef.current;
    let visible = false;
    let hovered = false;
    let lastTouch = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.6 });
    io.observe(track);
    const touched = () => { lastTouch = Date.now(); };
    const enter = () => { hovered = true; };
    const leave = () => { hovered = false; };
    track.addEventListener('pointerdown', touched, { passive: true });
    track.addEventListener('touchstart', touched, { passive: true });
    track.addEventListener('wheel', touched, { passive: true });
    track.addEventListener('mouseenter', enter);
    track.addEventListener('mouseleave', leave);
    const timer = setInterval(() => {
      if (!visible || hovered || document.hidden || Date.now() - lastTouch < SLIDE_MS * 2) return;
      const current = Math.round(track.scrollLeft / track.clientWidth);
      track.scrollTo({ left: ((current + 1) % ids.length) * track.clientWidth, behavior: 'smooth' });
    }, SLIDE_MS);
    return () => {
      clearInterval(timer);
      io.disconnect();
      track.removeEventListener('pointerdown', touched);
      track.removeEventListener('touchstart', touched);
      track.removeEventListener('wheel', touched);
      track.removeEventListener('mouseenter', enter);
      track.removeEventListener('mouseleave', leave);
    };
  }, [ids.length]);

  return (
    <div className="gallery">
      <div className="track" ref={trackRef} aria-roledescription="carousel" aria-label={`Previews of ${title}`}>
        {ids.map((id, i) => (
          <div className="slide" key={id} aria-roledescription="slide" aria-label={`${i + 1} of ${ids.length}`}>
            <a className="screen" href={`/api/images/${id}`} target="_blank" rel="noreferrer" title="Open full size" draggable="false">
              <img src={`/api/images/${id}`} alt={`Preview ${i + 1} of ${title}`} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" draggable="false" />
            </a>
          </div>
        ))}
      </div>
      {ids.length > 1 && (
        <div className="pages">
          {ids.map((id, i) => (
            <button type="button" key={id} aria-label={`Show preview ${i + 1} of ${title}`} aria-current={i === index} onClick={() => go(i)} />
          ))}
        </div>
      )}
    </div>
  );
}

function Project({ p }) {
  const images = p.images?.length ? p.images : p.imageId ? [p.imageId] : [];
  return (
    <article className="project">
      {images.length > 0 && <Gallery title={p.title} ids={images} />}
      <h3>{p.title}</h3>
      <p>{p.summary}</p>
      {p.problem && (
        <div className="about-project">
          <h4>What problem it solved</h4>
          <p>{p.problem}</p>
        </div>
      )}
      {list(p.tech).length > 0 && <p className="tech">{list(p.tech).join(', ')}</p>}
      {(p.liveUrl || p.codeUrl) && (
        <p className="links">
          {p.liveUrl && <a className="live-link" href={p.liveUrl} target="_blank" rel="noreferrer"><LinkIcon />Live site</a>}
          {p.codeUrl && <a className="btn live github" href={p.codeUrl} target="_blank" rel="noreferrer"><img src="/logos/github.svg" alt="" width="16" height="16" />GitHub repository</a>}
        </p>
      )}
    </article>
  );
}

function Contact({ profile }) {
  // Every entry is listed; ones not yet filled in from the admin panel are not clickable.
  const links = [
    ['Email', profile.email && `mailto:${profile.email}`, profile.email],
    ['Phone', profile.phone && `tel:${profile.phone.replace(/[^+\d]/g, '')}`, profile.phone],
    ['Instagram', profile.instagram],
    ['GitHub', profile.github],
    ['LinkedIn', profile.linkedin],
    ['Website', profile.website],
  ];

  return (
    <section id="contact" className="contact">
      <div className="wrap section">
        <div>
          <h2>Contact</h2>
          <p className="lead">Have a role or a project in mind? Get in touch.</p>
          <ul className="contact-links">
            {links.map(([label, href, text]) => (
              <li key={label}>
                <a href={href || undefined} aria-label={label} title={text || label} {...(href?.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>{ICONS[label]}</a>
              </li>
            ))}
          </ul>
          {profile.location && <p className="lead">{profile.location}</p>}
        </div>
      </div>
      <footer className="wrap">© {new Date().getFullYear()} {profile.name}</footer>
    </section>
  );
}
