import React from 'react';
import { useCentralSaasConfig } from '../services/saasConfigModule.js';

interface OddCoopLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  logoUrl?: string;
}

export const OddCoopLogo: React.FC<OddCoopLogoProps> = ({
  className = '',
  size = 'md',
  showText = false,
  logoUrl
}) => {
  const { saasConfig } = useCentralSaasConfig();
  const effectiveLogoUrl = logoUrl || saasConfig?.cms?.logo_url;

  const dimensionClass =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-12 h-12' : size === 'xl' ? 'w-16 h-16' : 'w-9 h-9';

  return (
    <div className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
      <div className={`relative flex items-center justify-center shrink-0 ${dimensionClass}`}>
        {effectiveLogoUrl ? (
          <img
            src={effectiveLogoUrl}
            alt="Website Logo"
            className="w-full h-full object-contain aspect-square shrink-0"
          />
        ) : (
          <svg
            viewBox="-60 -60 620 620"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full drop-shadow-sm aspect-square object-contain overflow-visible"
          >
          {/* Outer Circular Arrows Frame */}
          <path
            d="M 125 315 A 190 190 0 1 1 370 145"
            fill="none"
            stroke="#128b8e"
            strokeWidth="30"
            strokeLinecap="round"
          />
          <polygon points="360,110 425,155 350,175" fill="#128b8e" />

          <path
            d="M 375 185 A 190 190 0 1 1 130 355"
            fill="none"
            stroke="#1d3b58"
            strokeWidth="30"
            strokeLinecap="round"
          />
          <polygon points="140,390 75,345 150,325" fill="#1d3b58" />

          {/* Center Motif: Interlocking Double Loop with XX */}
          <path
            d="M 175 195 C 150 150 100 190 100 250 C 100 310 160 340 220 290 L 310 210 C 350 175 400 200 400 250 C 400 280 380 300 350 310"
            fill="none"
            stroke="#128b8e"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <path
            d="M 325 305 C 350 350 400 310 400 250 C 400 190 340 160 280 210 L 190 290 C 150 325 100 300 100 250 C 100 220 120 200 150 190"
            fill="none"
            stroke="#1d3b58"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Inner 'X X' Strokes */}
          <line x1="170" y1="205" x2="230" y2="295" stroke="#1d3b58" strokeWidth="26" strokeLinecap="round" />
          <line x1="230" y1="205" x2="170" y2="295" stroke="#128b8e" strokeWidth="26" strokeLinecap="round" />

          <line x1="270" y1="205" x2="330" y2="295" stroke="#128b8e" strokeWidth="26" strokeLinecap="round" />
          <line x1="330" y1="205" x2="270" y2="295" stroke="#1d3b58" strokeWidth="26" strokeLinecap="round" />
        </svg>
        )}
      </div>

      {showText && (
        <span className="font-extrabold tracking-tight text-slate-900 dark:text-white font-display text-lg">
          Odd<span className="text-[#128b8e] dark:text-[#18a0a3]">Coop</span>
        </span>
      )}
    </div>
  );
};
