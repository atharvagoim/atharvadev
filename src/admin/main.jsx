import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '../shared/base.css';
import './admin.css';
import Admin from './Admin.jsx';

createRoot(document.getElementById('root')).render(<Admin />);
