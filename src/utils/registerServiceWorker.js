import { registerSW } from 'virtual:pwa-register';

export function registerServiceWorker(onUpdateFound) {
  if ('serviceWorker' in navigator) {
    const updateSW = registerSW({
      onNeedRefresh() {
        if (onUpdateFound) onUpdateFound(() => updateSW(true));
      },
      onOfflineReady() {
        console.log('App ready to work offline');
      },
    });
  }
}
