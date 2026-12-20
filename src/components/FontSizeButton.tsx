import React, {useEffect, useRef, useState} from 'react';
import {Check, Search} from 'lucide-react';
import {FONT_SIZE_OPTIONS, type FontSizeOption} from '../hooks/useFontSize';

interface FontSizeButtonProps {
  fontSize: FontSizeOption;
  onChange: (size: FontSizeOption) => void;
}

export const FontSizeButton: React.FC<FontSizeButtonProps> = ({
  fontSize,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const currentOption =
    FONT_SIZE_OPTIONS.find((opt) => opt.id === fontSize) ?? FONT_SIZE_OPTIONS[1];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Taille du texte (${currentOption.label})`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={`Taille du texte : ${currentOption.label}`}
        className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl border transition-colors cursor-pointer touch-manipulation select-none whitespace-nowrap ${
          isOpen || fontSize !== 'normal'
            ? 'bg-[#FACC15] text-[#000000] border-[#FACC15]'
            : 'bg-transparent text-[#FACC15] border-[#D4AF37] hover:bg-[#111111]'
        }`}
      >
        <Search className="w-3.5 h-3.5 shrink-0" />
        <span className="font-bold leading-none flex items-baseline gap-0.5">
          <span className="text-[12px]">A</span>
          <span className="text-[17px]">A</span>
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Choisir la taille du texte"
          className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 z-50 sm:w-56 rounded-2xl bg-[#111111] border border-[#D4AF37] shadow-2xl overflow-hidden"
        >
          <div className="bg-[#000000] px-4 py-2.5 border-b border-[#D4AF37]/60">
            <div className="text-[13px] font-bold text-[#FACC15] leading-tight">
              Taille du texte
            </div>
          </div>
          <div className="p-2 space-y-1">
            {FONT_SIZE_OPTIONS.map((opt) => {
              const selected = opt.id === fontSize;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    onChange(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-left transition-colors cursor-pointer touch-manipulation ${
                    selected
                      ? 'bg-[#FACC15] text-[#000000] font-bold'
                      : 'text-[#FFFFFF] hover:bg-[#000000] font-semibold'
                  }`}
                >
                  <span className="flex items-baseline gap-2">
                    <span className={opt.sampleClass}>{opt.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[12px] tabular-nums ${
                        selected ? 'text-[#000000]/80' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {opt.px}px
                    </span>
                    {selected && <Check className="w-4 h-4 shrink-0" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
