import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { tidyAddress } from './address';
import './styles/fonts.scss';
import './styles/global.scss';

// A visit always starts at the top, so the first thing a person sees is the fruit question.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

tidyAddress();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
