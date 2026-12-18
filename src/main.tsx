import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Enregistre le Service Worker pour l'utilisation hors ligne après la 1ère ouverture
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('UnivPro est prêt pour une utilisation hors ligne.');
  },
});

createRoot(document.getElementById('root')!).render(<App />);
