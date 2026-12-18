import React, {useState} from 'react';
import {CheckCircle2, Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'menu' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'hero',
  className = '',
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (isInstalled) return;
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
    }
  };

  if (isInstalled) {
    if (variant === 'menu') {
      return (
        <div
          className={`flex items-center justify-between w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 ${className}`}
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-sm font-semibold">Application déjà installée</span>
          </div>
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
            Mode plein écran
          </span>
        </div>
      );
    }

    return (
      <div
        className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm font-medium whitespace-nowrap shrink-0 ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
        <span>Application déjà installée</span>
      </div>
    );
  }

  const buttonClasses =
    variant === 'menu'
      ? `flex items-center justify-between w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/40 text-white hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] active:scale-[0.99] transition-all cursor-pointer ${className}`
      : variant === 'compact'
      ? `inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg bg-[#D4AF37] text-[#0A1931] font-semibold text-sm hover:bg-[#E5C158] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`
      : `inline-flex items-center gap-2.5 min-h-[48px] px-5 py-3 rounded-xl bg-white/10 border border-[#D4AF37]/60 text-white hover:bg-[#D4AF37] hover:text-[#0A1931] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`;

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <span className="flex items-center gap-2.5">
          <Download className="w-4 h-4 shrink-0 text-[#D4AF37] group-hover:text-current" />
          <span>Installer l'application</span>
        </span>
        {variant === 'menu' && (
          <span className="text-xs text-[#D4AF37] font-medium whitespace-nowrap">
            Android &amp; iPhone
          </span>
        )}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0A1931] px-6 py-5 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Logo UnivPro"
                  className="w-10 h-10 rounded-xl border border-[#D4AF37]/50 object-cover"
                />
                <div>
                  <h3 id="pwa-guide-title" className="text-base font-bold text-white">
                    Installer UnivPro sur votre appareil
                  </h3>
                  <p className="text-xs text-[#D4AF37]">
                    Mode plein écran &amp; accès hors ligne
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-slate-700 dark:text-slate-300">
              {isIOS ? (
                <div className="space-y-3">
                  <p className="font-semibold text-[#0A1931] dark:text-white flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#D4AF37]" />
                    Installation sur iPhone / iPad (Safari) :
                  </p>
                  <ol className="space-y-2.5 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        Touchez le bouton <strong className="inline-flex items-center gap-1 text-[#0A1931] dark:text-white"><Share className="w-3.5 h-3.5" /> Partager</strong> dans la barre Safari en bas ou en haut de l'écran.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        Faites défiler et touchez <strong className="text-[#0A1931] dark:text-white">« Sur l'écran d'accueil »</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span>
                        Touchez <strong className="text-[#0A1931] dark:text-white">Ajouter</strong> pour lancer UnivPro sans barre de navigateur et sans internet.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="font-semibold text-[#0A1931] dark:text-white flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#D4AF37]" />
                    Installation sur Android / Chrome / Edge :
                  </p>
                  <ol className="space-y-2.5 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        Ouvrez le menu du navigateur (<strong className="text-[#0A1931] dark:text-white">⋮</strong> en haut à droite) ou cliquez sur l'icône d'installation dans la barre d'adresse.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        Sélectionnez <strong className="text-[#0A1931] dark:text-white">« Installer l'application »</strong> ou <strong className="text-[#0A1931] dark:text-white">« Ajouter à l'écran d'accueil »</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span>
                        Une fois installée, UnivPro s'ouvre en plein écran et reste accessible hors connexion.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[46px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-white font-semibold hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
