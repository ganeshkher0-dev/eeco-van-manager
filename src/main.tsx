import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyStoredTheme } from './shell/theme';
import './index.css';

// Apply the persisted theme before first paint so there is no flash of the wrong theme.
applyStoredTheme();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Register the precache service worker in production builds only (Req 8.1).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline launch still works from cache; registration retries on next load.
    });
  });
}
