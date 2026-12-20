import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#000000] border border-[#D4AF37] text-[#FFFFFF] text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-[#FACC15] shrink-0" />
      <span>Mode hors ligne actif — Données locales disponibles</span>
    </div>
  );
};
