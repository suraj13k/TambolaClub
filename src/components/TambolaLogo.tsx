import React from 'react';

interface TambolaLogoProps {
  size?: 'hero' | 'compact';
}

export const TambolaLogo: React.FC<TambolaLogoProps> = ({ size = 'compact' }) => {
  if (size === 'hero') {
    return (
      <div className="inline-flex items-center gap-4 select-none">
        <svg
          width="54"
          height="54"
          viewBox="0 0 54 54"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
        >
          <circle cx="27" cy="27" r="25" fill="#1C100B" stroke="#E2B14B" strokeWidth="2.2" />
          <circle cx="27" cy="27" r="20.5" fill="#D99B26" fillOpacity="0.14" stroke="#E2B14B" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2.5" />
          <text
            x="27"
            y="33.5"
            textAnchor="middle"
            fill="#F6D588"
            fontFamily="Fraunces, Georgia, serif"
            fontWeight="700"
            fontSize="21"
          >
            90
          </text>
        </svg>
        <div className="flex flex-col">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#FAF6EE] leading-none">
            Tambola Club
          </h1>
          <span className="mt-1.5 text-sm text-[#C8D8CE] tracking-wide">
            Peer-to-Peer Housie Parlor
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width="30"
        height="30"
        viewBox="0 0 54 54"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="27" cy="27" r="25" fill="#1C100B" stroke="#E2B14B" strokeWidth="2.5" />
        <circle cx="27" cy="27" r="19.5" stroke="#E2B14B" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="3 2.5" />
        <text
          x="27"
          y="33.5"
          textAnchor="middle"
          fill="#F6D588"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="700"
          fontSize="21"
        >
          90
        </text>
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-[#FAF6EE]">
        Tambola Club
      </span>
    </div>
  );
};
