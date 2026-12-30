import React from 'react';
import { MEDIA } from '../data/seedData';
import { getInitials } from '../utils/storage';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

export const Avatar: React.FC<AvatarProps> = ({ src, name, size = 'md', className = '' }) => {
  const [failed, setFailed] = React.useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={`${SIZE_MAP[size]} shrink-0 rounded-full object-cover object-top ring-2 ring-[#F5C518]/60 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_MAP[size]} flex shrink-0 items-center justify-center rounded-full bg-[#0A1D42] font-bold text-[#F5C518] ring-2 ring-[#F5C518]/50 ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
};

export const UnivProShieldLogo: React.FC<{ className?: string }> = ({ className = 'h-10 w-10' }) => (
  <img
    src={MEDIA.univproEmblem}
    alt="UnivPro blason doré"
    className={`${className} shrink-0 rounded-xl border border-[#F5C518]/40 bg-[#0A1D42] object-cover shadow-md`}
  />
);

export const CongoFlagBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 36 24"
    className={`relative z-10 inline-block h-5 w-[30px] shrink-0 rounded-[4px] border border-white/30 shadow-sm ${className}`}
    role="img"
    aria-label="Drapeau République du Congo"
  >
    <rect width="36" height="24" fill="#FBDE4A" />
    <polygon points="0,0 24,0 0,24" fill="#009543" />
    <polygon points="36,0 36,24 12,24" fill="#DC241F" />
  </svg>
);
