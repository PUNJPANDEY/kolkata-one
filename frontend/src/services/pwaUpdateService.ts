import { Capacitor } from '@capacitor/core';

/**
 * Registers the browser-only PWA Service Worker so Netlify deployments update automatically,
 * including standalone iPhone "Add to Home Screen" Web Apps, while never running inside the native Android APK.
 */
export function registerPwaAutoUpdater(onUpdateActivated?: () => void): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (Capacitor.isNativePlatform()) return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    onUpdateActivated?.();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        const triggerCheck = () => reg.update().catch(() => undefined);

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            triggerCheck();
          }
        });

        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              worker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {
        // Silent in unsupported private/sandboxed webviews
      });
  });
}
