import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';
import { ThemeProvider } from './hooks/useTheme.jsx';
import ErrorBoundary from './components/ErrorBoundary';

// Global Security & UI Overrides for Browser Dialogs
window.alert = (msg) => console.warn(`[Blocked] alert(${msg}) - Use toast instead.`);
window.confirm = (msg) => {
  console.warn(`[Blocked] confirm(${msg}) - Use custom modal instead.`);
  return false;
};
window.prompt = (msg) => {
  console.warn(`[Blocked] prompt(${msg}) - Use custom UI instead.`);
  return null;
};

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && window.location.hostname === 'localhost') {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister().catch(() => {});
    });
  }).catch(() => {});
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
