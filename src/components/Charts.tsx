import React from 'react';

interface DonutProps {
  paid: number;
  unpaid: number;
  title?: string;
}

export const PaymentDonutChart: React.FC<DonutProps> = ({
  paid,
  unpaid,
  title = 'Suivi des paiements scolaires',
}) => {
  const total = Math.max(1, paid + unpaid);
  const pct = Math.round((paid / total) * 100);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = (pct / 100) * circumference;

  return (
    <div className="rounded-2xl border border-[#F5C518]/30 bg-[#081226] p-5">
      <h3 className="text-sm font-bold text-[#F5C518]">{title}</h3>
      <div className="mt-4 flex flex-wrap items-center gap-6">
        <svg viewBox="0 0 132 132" className="h-32 w-32 shrink-0">
          <circle cx="66" cy="66" r={radius} fill="none" stroke="rgba(239,68,68,0.35)" strokeWidth="16" />
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="#F5C518"
            strokeWidth="16"
            strokeDasharray={`${dash} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 66 66)"
          />
          <text x="66" y="63" textAnchor="middle" fill="#F5C518" style={{ fontSize: '20px', fontWeight: 800 }}>
            {pct}%
          </text>
          <text x="66" y="80" textAnchor="middle" fill="#CBD5E1" style={{ fontSize: '10px', fontWeight: 600 }}>
            encaissement
          </text>
        </svg>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 text-slate-200">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F5C518]" />
              Ont payé
            </span>
            <span className="font-bold text-[#F5C518] tabular-nums">{paid} élèves</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 text-slate-200">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              N’ont pas payé
            </span>
            <span className="font-bold text-red-400 tabular-nums">{unpaid} élèves</span>
          </div>
          <div className="border-t border-white/10 pt-2 text-xs text-slate-400 tabular-nums">
            Total suivi : {paid + unpaid} élèves
          </div>
        </div>
      </div>
    </div>
  );
};

interface BarItem {
  label: string;
  value: number;
  max?: number;
  highlight?: boolean;
  suffix?: string;
}

export const HorizontalBarChart: React.FC<{
  title: string;
  subtitle?: string;
  items: BarItem[];
}> = ({ title, subtitle, items }) => {
  return (
    <div className="rounded-2xl border border-[#F5C518]/30 bg-[#081226] p-5">
      <h3 className="text-sm font-bold text-[#F5C518]">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      <div className="mt-4 space-y-3.5">
        {items.map((item) => {
          const maxVal = item.max ?? 20;
          const width = Math.min(100, Math.round((item.value / maxVal) * 100));
          return (
            <div key={item.label}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">{item.label}</span>
                <span className="font-bold text-[#F5C518] tabular-nums">
                  {item.value}
                  {item.suffix ?? '/20'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    item.highlight ? 'bg-[#F5C518]' : 'bg-[#3B82F6]'
                  }`}
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProgressionLineChart: React.FC<{
  points: Array<{ label: string; value: number }>;
}> = ({ points }) => {
  if (!points.length) return null;
  const w = 320;
  const h = 130;
  const padX = 28;
  const padY = 18;
  const maxY = 20;
  const minY = 6;
  const stepX = points.length > 1 ? (w - padX * 2) / (points.length - 1) : 0;

  const coords = points.map((p, idx) => {
    const x = padX + idx * stepX;
    const y = h - padY - ((p.value - minY) / (maxY - minY)) * (h - padY * 2);
    return { ...p, x, y };
  });

  const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h + 18}`} className="w-full">
      {[10, 15, 20].map((val) => {
        const y = h - padY - ((val - minY) / (maxY - minY)) * (h - padY * 2);
        return (
          <g key={val}>
            <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />
            <text x={4} y={y + 3} fontSize="9" fill="#94A3B8">
              {val}
            </text>
          </g>
        );
      })}
      <path d={path} fill="none" stroke="#F5C518" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((c) => (
        <g key={c.label}>
          <circle cx={c.x} cy={c.y} r="5" fill="#0A1D42" stroke="#F5C518" strokeWidth="2.5" />
          <text x={c.x} y={c.y - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill="#FDE047">
            {c.value.toFixed(1)}
          </text>
          <text x={c.x} y={h + 10} textAnchor="middle" fontSize="9.5" fill="#CBD5E1" fontWeight="600">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
