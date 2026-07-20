import { createRoot } from 'react-dom/client';
import { App } from './App';
import '../../vendor/design-system/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(<App />);
