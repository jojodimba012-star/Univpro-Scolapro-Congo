import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './hooks/usePWAInstall';
import './index.css';

document.title = 'CONGO-BRAZZAVILLE - UnivPro / ScolaPro';

// Enregistre le Service Worker /sw.js pour l'installation PWA et l'utilisation hors ligne
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', {scope: '/'})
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

createRoot(document.getElementById('root')!).render(<App />);
