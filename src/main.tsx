import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './hooks/usePWAInstall';
import './index.css';

document.title = 'CONGO-BRAZZAVILLE - UnivPro / ScolaPro';

function setupServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }

  const host = window.location.hostname || '';
  const isPreviewOrDev =
    import.meta.env.DEV ||
    isInIframe ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-') ||
    host.includes('.run.app');

  if (isPreviewOrDev) {
    // Dans l'aperçu Google AI Studio / iframe / dev : désactive le Service Worker
    // pour éviter tout blocage, cache obsolète ou plantage écran gris.
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          registration.unregister().catch(() => {});
        });
      })
      .catch(() => {});

    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          keys
            .filter((k) => k.startsWith('univpro-'))
            .forEach((k) => caches.delete(k).catch(() => {}));
        })
        .catch(() => {});
    }
    return;
  }

  // En production autonome (ex. Vercel) : enregistre le Service Worker /sw.js
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              console.info('Nouvelle version disponible.');
            }
          });
        });
      })
      .catch((error) => {
        console.warn("Échec d'enregistrement du Service Worker :", error);
      });
  });
}

setupServiceWorker();

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
