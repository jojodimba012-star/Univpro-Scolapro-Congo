import React from 'react';
import type { CityName, School } from '../types';

interface CongoMapProps {
  schools: School[];
  selectedCity: CityName | 'Toutes';
  onSelectCity: (city: CityName | 'Toutes') => void;
}

export const CongoMap: React.FC<CongoMapProps> = ({
  schools,
  selectedCity,
  onSelectCity,
}) => {
  const counts: Record<CityName, number> = {
    Brazzaville: schools.filter((s) => s.city === 'Brazzaville').length,
    'Pointe-Noire': schools.filter((s) => s.city === 'Pointe-Noire').length,
    Dolisie: schools.filter((s) => s.city === 'Dolisie').length,
  };

  const pins: Array<{ city: CityName; x: number; y: number }> = [
    { city: 'Brazzaville', x: 245, y: 248 },
    { city: 'Dolisie', x: 145, y: 256 },
    { city: 'Pointe-Noire', x: 96, y: 286 },
  ];

  return (
    <div className="rounded-2xl border border-[#F5C518]/35 bg-[#081226] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#F5C518]">
            Carte du Congo — Établissements connectés
          </h3>
          <p className="text-xs text-slate-400">
            Cliquez sur une ville pour filtrer écoles, instituts, universités &amp; préscolaires
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectCity('Toutes')}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
            selectedCity === 'Toutes'
              ? 'bg-[#F5C518] text-[#05070B]'
              : 'border border-[#F5C518]/30 bg-[#0A1D42] text-[#F5C518] hover:bg-[#112C5E]'
          }`}
        >
          Toutes ({schools.length})
        </button>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
        <div className="relative overflow-hidden rounded-xl border border-[#F5C518]/20 bg-[#050B18] p-3 md:col-span-7">
          <svg
            viewBox="0 0 380 340"
            className="mx-auto h-64 w-full max-w-sm select-none"
            aria-label="Carte de la République du Congo"
          >
            <defs>
              <pattern id="cgGridDark" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(245,197,24,0.08)" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="380" height="340" fill="url(#cgGridDark)" rx="12" />

            <path
              d="M 250 22
                 L 292 48 L 315 95 L 308 148 L 285 186 L 266 218
                 L 260 250 L 240 264 L 204 268 L 166 266 L 132 280
                 L 106 306 L 78 298 L 76 268 L 106 244 L 134 226
                 L 168 205 L 182 164 L 178 122 L 198 76 L 222 40 Z"
              fill="#0D224A"
              stroke="#F5C518"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            <path
              d="M 310 100 Q 286 180 250 254"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              opacity="0.6"
            />

            <path
              d="M 245 248 L 145 256 L 96 286"
              fill="none"
              stroke="#F5C518"
              strokeWidth="1.8"
              strokeDasharray="4 3"
              opacity="0.7"
            />

            <circle cx="246" cy="112" r="3" fill="#94A3B8" />
            <text x="254" y="116" fontSize="9.5" fill="#94A3B8" fontWeight="600">
              Ouesso
            </text>
            <circle cx="234" cy="166" r="3" fill="#94A3B8" />
            <text x="242" y="170" fontSize="9.5" fill="#94A3B8" fontWeight="600">
              Owando
            </text>

            {pins.map((pin) => {
              const isSelected = selectedCity === pin.city;
              const count = counts[pin.city];
              return (
                <g
                  key={pin.city}
                  onClick={() => onSelectCity(isSelected ? 'Toutes' : pin.city)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r={isSelected ? 22 : 17}
                    fill="#F5C518"
                    opacity={isSelected ? 0.3 : 0.16}
                  />
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r={isSelected ? 12 : 10}
                    fill={isSelected ? '#F5C518' : '#0A1D42'}
                    stroke="#F5C518"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pin.x}
                    y={pin.y + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill={isSelected ? '#05070B' : '#F5C518'}
                  >
                    {count}
                  </text>
                  <rect
                    x={pin.x - 42}
                    y={pin.y - 34}
                    width="84"
                    height="18"
                    rx="9"
                    fill={isSelected ? '#F5C518' : '#0A1D42'}
                    stroke="#F5C518"
                    strokeWidth="1"
                  />
                  <text
                    x={pin.x}
                    y={pin.y - 22}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill={isSelected ? '#05070B' : '#FDE047'}
                  >
                    {pin.city}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-2.5 md:col-span-5">
          {(['Brazzaville', 'Pointe-Noire', 'Dolisie'] as CityName[]).map((city) => {
            const list = schools.filter((s) => s.city === city);
            const activeCount = list.filter(
              (s) => s.status === 'Actif' || s.status === 'Essai gratuit 14 jours'
            ).length;
            const monthlySubs = list.reduce(
              (acc, s) =>
                acc +
                (s.status === 'Actif'
                  ? s.planCycle === 'annuel'
                    ? Math.round(s.annualFee / 12)
                    : s.planCycle === 'trimestriel'
                    ? Math.round(s.quarterlyFee / 3)
                    : s.monthlyFee
                  : 0),
              0
            );
            const active = selectedCity === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => onSelectCity(active ? 'Toutes' : city)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#FFD700] bg-[#112C5E]'
                    : 'border-[#FFD700]/20 bg-[#0A1D42]/60 hover:border-[#FFD700]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{city}</span>
                  <span className="rounded-md bg-[#FFD700] px-2 py-0.5 text-xs font-extrabold text-[#05070B] tabular-nums">
                    {list.length} abonné{list.length > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300 tabular-nums">
                  {activeCount} actif{activeCount > 1 ? 's' : ''} · UnivPro :{' '}
                  {monthlySubs.toLocaleString('fr-FR').replace(/\u202f/g, ' ')} FCFA / mois
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
