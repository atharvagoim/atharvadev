// Local server. After `npm run build`, `npm start` also serves the built site.
import express from 'express';
import { existsSync } from 'node:fs';
import { createApp } from './app.js';

const app = createApp();
if (existsSync('dist')) app.use(express.static('dist'));
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
