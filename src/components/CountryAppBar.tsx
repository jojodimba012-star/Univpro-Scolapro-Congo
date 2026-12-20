import React from 'react';
import {buildCountryAppUrl, switchCountryApp, type CountryAppId} from '../countrySwitch';

interface CountryAppBarProps {
  activeApp: CountryAppId;
}

export const CountryAppBar: React.FC<CountryAppBarProps> = ({activeApp}) => {
  const isCongo = activeApp === 'congo';
  const isRDC = activeApp === 'scolardc';

  const handleClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: CountryAppId
  ) => {
    e.preventDefault();
    if (target === activeApp) return;
    switchCountryApp(target);
  };

  return (
    <div
      role="navigation"
      aria-label="Choix de l'application pays"
      className={`w-full border-b-2 py-2.5 px-3 sm:px-6 transition-colors ${
        isRDC
          ? 'bg-[#074530] border-[#F2B705]/70'
          : 'bg-[#000000] border-[#D4AF37]/70'
      }`}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href={buildCountryAppUrl('congo')}
          onClick={(e) => handleClick(e, 'congo')}
          aria-current={isCongo ? 'page' : undefined}
          className={`flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold tracking-wide text-center transition-all cursor-pointer select-none ${
            isCongo
              ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] shadow-md'
              : 'bg-white/10 text-slate-100 border-white/25 hover:bg-white/20 hover:text-white'
          }`}
        >
          <span>CONGO-BRAZZAVILLE - UnivPro / ScolaPro</span>
        </a>

        <a
          href={buildCountryAppUrl('scolardc')}
          onClick={(e) => handleClick(e, 'scolardc')}
          aria-current={isRDC ? 'page' : undefined}
          className={`flex items-center justify-center gap-2.5 min-h-[50px] px-4 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold tracking-wide text-center transition-all cursor-pointer select-none ${
            isRDC
              ? 'bg-[#F2B705] text-[#073B2A] border-white shadow-md'
              : 'bg-transparent text-[#FACC15] border-[#D4AF37]/70 hover:bg-[#111111]'
          }`}
        >
          <span className="w-9 h-8 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            <img
              src="/scolardc-logo.svg"
              alt="Logo ScolaRDC"
              className="w-full h-full object-contain"
              draggable={false}
            />
          </span>
          <span>RDC - KINSHASA - ScolaRDC</span>
        </a>
      </div>
    </div>
  );
};
