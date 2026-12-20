import React from 'react';

interface AquaLogoProps {
  size?: number;
  className?: string;
}

export const AquaLogo: React.FC<AquaLogoProps> = ({ size = 48, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AquaCare Logo"
    >
      <defs>
        <clipPath id="aquacare-drop-clip">
          <path d="M128 44 C128 44, 196 120, 196 156 C196 194, 166 220, 128 220 C90 220, 60 194, 60 156 C60 120, 128 44, 128 44 Z" />
        </clipPath>
      </defs>
      <circle cx="128" cy="128" r="126" fill="#0369A1" />
      <circle cx="128" cy="128" r="118" fill="#0284C7" />
      <path
        d="M128 44 C128 44, 196 120, 196 156 C196 194, 166 220, 128 220 C90 220, 60 194, 60 156 C60 120, 128 44, 128 44 Z"
        fill="#FFFFFF"
      />
      <g clipPath="url(#aquacare-drop-clip)">
        <path
          d="M50 150 Q72 142 94 150 T138 150 T182 150 T216 150 L216 230 L50 230 Z"
          fill="#22D3EE"
        />
        <circle cx="112" cy="186" r="8" fill="#FFFFFF" fillOpacity="0.78" />
        <circle cx="137" cy="170" r="5.5" fill="#FFFFFF" fillOpacity="0.78" />
        <circle cx="143" cy="197" r="4.5" fill="#FFFFFF" fillOpacity="0.78" />
      </g>
      <path
        d="M128 44 C128 44, 196 120, 196 156 C196 194, 166 220, 128 220 C90 220, 60 194, 60 156 C60 120, 128 44, 128 44 Z"
        stroke="#0369A1"
        strokeWidth="5"
      />
    </svg>
  );
};
