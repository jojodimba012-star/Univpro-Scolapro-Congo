import React from 'react';

interface ScolaRDCLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ScolaRDCLogoProps['size']>, string> = {
  xs: 'w-9 h-9 p-0.5 rounded-lg',
  sm: 'w-12 h-12 p-1 rounded-xl',
  md: 'w-14 h-14 p-1 rounded-xl',
  lg: 'w-20 h-20 p-1.5 rounded-2xl',
  xl: 'w-28 h-24 p-1.5 rounded-2xl',
};

export const ScolaRDCLogo: React.FC<ScolaRDCLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`bg-white border border-white/90 shadow-md flex items-center justify-center overflow-hidden shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/scolardc-logo.svg"
        alt="Logo officiel ScolaRDC — Gestion Scolaire"
        className="w-full h-full object-contain"
        draggable={false}
      />
    </div>
  );
};
