// Starting content, written once. Edit everything afterwards from /admin.
export const profile = {
  _id: 'main',
  name: 'Atharva Goim',
  age: '21',
  role: 'Full stack developer, Agentic AI developer and UI/UX designer.',
  about: 'I am a full stack and agentic AI developer who also works on UI/UX. I build mainly with the MERN stack, and with FastAPI and LangGraph for AI agents. I like taking a product all the way to deployment, not stopping at a prototype.\n\nI also run Appealing Apparels, a live bag and accessories store with its own storefront and admin portal, and I take on freelance work building websites, online stores, portfolios and apps.',
  frontend: 'React.js, Next.js, Vite, JavaScript, TypeScript, HTML5, CSS3, Responsive Web Design, UI/UX Design, API Integration, Interactive UI Development',
  backend: 'Node.js, Express.js, FastAPI, Python, RESTful APIs, API Development, Authentication & Authorization, Middleware, BullMQ, WebSockets, API Integration',
  databases: 'MongoDB, PostgreSQL, Supabase, Redis, Neo4j, MySQL, Mongoose, Prisma, Drizzle ORM, Database Schema Design and Management',
  ai: 'Agentic AI, AI Agent Development, LangGraph, LangChain, LLM Integration, RAG, Prompt Engineering, Vector Databases, AI Workflow Automation',
  mobile: '',
  uiux: '',
  deployment: 'Vercel, Render, CI/CD, GitHub Actions, Environment Configuration, Custom Domain Management, Cloud Deployment, Production Hosting',
  extra: 'System Design, External API and service integrations (e.g. payment gateways), Security Protocols',
  builds: 'I can build full stack web applications, mobile apps, AI powered applications, autonomous AI agents, LLM integrations, dashboards, APIs, backend systems, databases, and UI/UX designs. From concept and design to development, deployment, and launch, I can turn ideas into complete digital products.',
  email: '',
  phone: '',
  location: '',
  github: '',
  linkedin: '',
  website: 'https://atharvadevelops.vercel.app',
  instagram: 'https://instagram.com/atharvaa.dev',
  resume: '',
};

export const experience = [
  {
    "_id": "seed-apparels-work",
    "company": "Appealing Apparels",
    "role": "Full stack developer and UI/UX designer",
    "period": "Feb 2026 to Jul 2026",
    "liveUrl": "https://appealingapparels.com/",
    "description": "",
    "order": 1
  },
  {
    "_id": "seed-codealpha",
    "company": "CodeAlpha",
    "role": "Full stack development internship",
    "period": "Aug 2026 to Sep 2026",
    "description": "",
    "order": 2
  },
  {
    "_id": "seed-freelance",
    "company": "Freelance",
    "role": "Full stack developer",
    "period": "Sep 2026 to Present",
    "description": "Creative portfolio sites and web apps for clients, handled from design through deployment.",
    "order": 3
  }
];

export const qualifications = [{"_id":"seed-be","degree":"Bachelor of Engineering","institution":"Mumbai University","period":"","score":"CGPA 8.27","order":1}];

const project = (_id, order, title, summary, tech, liveUrl = '') => ({
  _id, order, title, summary, tech, liveUrl, codeUrl: '', about: '', problem: '', images: [], published: true,
});

export const projects = [
  project('seed-apparels', 1, 'Appealing Apparels', 'My own bag and accessories brand: a live storefront with an admin portal to run it.', '', 'https://appealingapparels.com/'),
  project('seed-ask', 2, 'Ask Atharva', 'An AI productivity agent that handles to-dos, calendar, files, slides and meeting notes.', ''),
  project('seed-cred', 3, 'Cred Sense', 'A credit scoring app that picks the best of three machine learning classifiers.', 'FastAPI, scikit-learn, React'),
  project('seed-pawnest', 4, 'PawNest', 'A pet supplies store with rupee pricing and a PIN protected admin portal.', 'Next.js, Vercel KV'),
];
