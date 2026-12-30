import '@fontsource-variable/figtree/index.css';
import '@fontsource/rosarivo/400.css';
import '@fontsource/rosarivo/400-italic.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
