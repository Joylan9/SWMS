import React from 'react';

/** SWMS mark: a leaf closing into a loop, drawn as plain SVG so it stays crisp at any size. */
export const Logo: React.FC<{ size?: number; className?: string }> = ({ size = 36, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="SWMS" className={className}>
    <rect width="40" height="40" rx="10" fill="#0E7C57" />
    <path d="M12 22c0-6 4.5-10 14-10 0 9.5-4 14-10 14-2.2 0-4-1.2-4-4z" fill="none" stroke="#F6F2E9" strokeWidth="2" strokeLinejoin="round" />
    <path d="M13 27c3-5 7-8 12-10" fill="none" stroke="#D8B25C" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
