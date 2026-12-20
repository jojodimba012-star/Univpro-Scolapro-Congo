import React, {useEffect, useRef, useState} from 'react';
import {Check, Search} from 'lucide-react';
import type {RDCFontSize} from '../types';

interface FontSizeButtonRDCProps {
  fontSize: RDCFontSize;
  onChange: (size: RDCFontSize) => void;
}

const FONT_OPTIONS: {id: RDCFontSize; label: string; px: string}[] = [
  {id: 'petit', label: 'Petit', px: '14px'},
  {id: 'normal', label: 'Normal', px: '16px'},
  {id: 'grand', label: 'Grand', px: '18px'},
  {id: 'tres_grand', label: 'Très Grand', px: '20px'},
];

export const FontSizeButtonRDC: React.FC<FontSizeButtonRDCProps> = ({
  fontSize,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Taille du texte"
        aria-expanded={open}
        title="Ajuster la taille de police"
        className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer transition-all shadow-sm"
      >
        <Search className="w-3.5 h-3.5 shrink-0 text-[#F2B705]" />
        <span className="leading-none">
          <span className="text-[11px]">A</span>
          <span className="text-[15px] ml-0.5">A</span>
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-xl p-1.5 z-50"
        >
          <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0B6B4A] dark:text-[#F2B705]">
            Taille du texte
          </div>
          {FONT_OPTIONS.map((opt) => {
            const active = fontSize === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B6B4A] text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-[#0B6B4A]/10 dark:hover:bg-slate-800'
                }`}
              >
                <span>{opt.label}</span>
                <span className="inline-flex items-center gap-1.5 text-xs opacity-85">
                  <span>{opt.px}</span>
                  {active && <Check className="w-4 h-4 text-[#F2B705]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
