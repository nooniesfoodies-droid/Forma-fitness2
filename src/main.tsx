import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// If an installed copy is still running an older version and asks for a file
// that no longer exists, reload once to pick up the new version.
window.addEventListener('vite:preloadError', () => {
  const k = 'forma_reload_after_update';
  if (sessionStorage.getItem(k)) return;
  sessionStorage.setItem(k, '1');
  window.location.reload();
});

// Check for app updates on launch, whenever the app comes back to the
// foreground, and every 10 minutes; apply them straight away.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateSW(true);
  },
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => {
      if (navigator.onLine) reg.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
    setInterval(check, 10 * 60 * 1000);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
