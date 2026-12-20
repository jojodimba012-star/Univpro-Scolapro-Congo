import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {
  SWITCH_APP_EVENT,
  detectActiveCountryApp,
  type CountryAppId,
} from './countrySwitch';
import ScolaRDCApp from './scolardc/ScolaRDCApp.tsx';
import './index.css';

const RootRouter: React.FC = () => {
  const [activeApp, setActiveApp] = useState<CountryAppId>(() =>
    detectActiveCountryApp()
  );

  useEffect(() => {
    const syncFromLocation = () => {
      setActiveApp(detectActiveCountryApp());
    };
    const onSwitchEvent = (e: Event) => {
      const custom = e as CustomEvent<CountryAppId>;
      if (custom.detail === 'congo' || custom.detail === 'scolardc') {
        setActiveApp(custom.detail);
      } else {
        syncFromLocation();
      }
      window.scrollTo({top: 0, behavior: 'auto'});
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener(SWITCH_APP_EVENT, onSwitchEvent);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener(SWITCH_APP_EVENT, onSwitchEvent);
    };
  }, []);

  useEffect(() => {
    document.title =
      activeApp === 'scolardc'
        ? 'ScolaRDC — Kinshasa | USD / CDF'
        : 'UnivPro — ScolaPro Congo | Gestion Scolaire & Universitaire';
  }, [activeApp]);

  return activeApp === 'scolardc' ? <ScolaRDCApp key="scolardc" /> : <App key="congo" />;
};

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

createRoot(document.getElementById('root')!).render(<RootRouter />);
