import React from 'react';

interface CongoFlagProps {
  className?: string;
}

/**
 * Drapeau officiel de la République du Congo (Congo-Brazzaville) :
 * triangle vert en haut à gauche (#009543), bande diagonale jaune (#FBDE4A),
 * triangle rouge en bas à droite (#DC241F).
 */
export const CongoFlag: React.FC<CongoFlagProps> = ({className = 'w-7 h-[19px]'}) => (
  <svg
    viewBox="0 0 3 2"
    role="img"
    aria-label="Drapeau de la République du Congo"
    className={`overflow-hidden rounded-[3px] ring-1 ring-[#D4AF37]/40 shrink-0 ${className}`}
  >
    <title>Drapeau du Congo-Brazzaville</title>
    <polygon points="0,0 2,0 0,2" fill="#009543" />
    <polygon points="2,0 3,0 1,2 0,2" fill="#FBDE4A" />
    <polygon points="3,0 3,2 1,2" fill="#DC241F" />
  </svg>
);
