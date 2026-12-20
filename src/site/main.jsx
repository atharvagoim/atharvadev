import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '../shared/base.css';
import './site.css';
import '@fontsource-variable/source-serif-4';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
