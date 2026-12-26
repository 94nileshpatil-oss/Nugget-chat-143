import React, { useId } from 'react';

interface CoHostCrownFrameOverlayProps {
  className?: string;
  fitBox?: boolean;
}

/**
 * High-DPI transparent-center Neon Crimson Double-Ring Crown Frame.
 * Attached exclusively to Admin-promoted Co-Hosts (2nd-tier host frame).
 * Center circle uses fill="none" so the user's DP remains 100% clear and unobscured.
 */
export const CoHostCrownFrameOverlay: React.FC<CoHostCrownFrameOverlayProps> = ({
  className = '',
  fitBox = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const glowFilterId = `cohost-neon-glow-${uid}`;
  const softHaloId = `cohost-neon-halo-${uid}`;

  if (fitBox) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 2,
        }}
        className={`select-none flex items-center justify-center ${className}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full object-contain overflow-hidden"
        >
          <defs>
            <filter id={softHaloId} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.6" result="haloBlur" />
              <feColorMatrix
                in="haloBlur"
                type="matrix"
                values="1 0 0 0 0.15  0 0.22 0 0 0  0 0 0.08 0 0  0 0 0 0.9 0"
              />
            </filter>
            <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.3" result="blur1" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g filter={`url(#${softHaloId})`} opacity="0.85">
            <circle cx="60" cy="60" r="47.5" stroke="#FF2400" strokeWidth="4" />
            <circle cx="60" cy="60" r="44" stroke="#FF3B14" strokeWidth="3.2" />
            <path
              d="M46 15.5 Q60 12 74 15.5 L81 6 L71 11 L60 2.5 L49 11 L39 6 Z"
              stroke="#FF2400"
              strokeWidth="3.4"
              strokeLinejoin="round"
            />
          </g>

          <g filter={`url(#${glowFilterId})`}>
            <circle cx="60" cy="60" r="47.5" stroke="#FF3314" strokeWidth="2.1" />
            <circle cx="60" cy="60" r="44" stroke="#FF3B1A" strokeWidth="1.9" />
            <path
              d="M46 15.5 Q60 12 74 15.5 L81 6 L71 11 L60 2.5 L49 11 L39 6 Z"
              stroke="#FF3314"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          <g>
            <circle cx="60" cy="60" r="47.5" stroke="#FFEAE6" strokeWidth="0.85" strokeOpacity="0.96" />
            <circle cx="60" cy="60" r="44" stroke="#FFEAE6" strokeWidth="0.8" strokeOpacity="0.96" />
            <path
              d="M46 15.5 Q60 12 74 15.5 L81 6 L71 11 L60 2.5 L49 11 L39 6 Z"
              stroke="#FFF1EE"
              strokeWidth="0.85"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[58%] w-[164%] h-[164%] pointer-events-none z-20 select-none flex items-center justify-center ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Outer atmospheric red-orange neon bloom */}
          <filter id={softHaloId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="5.2" result="haloBlur" />
            <feColorMatrix
              in="haloBlur"
              type="matrix"
              values="1 0 0 0 0.15  0 0.22 0 0 0  0 0 0.08 0 0  0 0 0 0.95 0"
            />
          </filter>

          {/* Crisp dual-pass neon tube filter */}
          <filter id={glowFilterId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.1" result="blur1" />
            <feMerge>
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Pass 1: Soft Neon Ambient Halo (strictly stroke-only, transparent center) */}
        <g filter={`url(#${softHaloId})`} opacity="0.88">
          <circle cx="100" cy="116" r="67.5" stroke="#FF2400" strokeWidth="6.5" />
          <circle cx="100" cy="116" r="61.5" stroke="#FF3B14" strokeWidth="5.5" />
          {/* Crown Halo */}
          <path
            d="M 73 46.5 Q 100 39.5 127 46.5"
            stroke="#FF2400"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M 73 46.5 L 54 19.5 L 74.5 31.5 C 83 36 89 30.5 87.5 25 C 86 20 79.5 20.5 80.5 25.5 C 81 28 84 28.5 85 27"
            stroke="#FF2400"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 127 46.5 L 146 19.5 L 125.5 31.5 C 117 36 111 30.5 112.5 25 C 114 20 120.5 20.5 119.5 25.5 C 119 28 116 28.5 115 27"
            stroke="#FF2400"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 100 6.5 C 94 14 91.5 21 95.5 27 C 98 30.5 100 33.5 100 36 C 100 33.5 102 30.5 104.5 27 C 108.5 21 106 14 100 6.5 Z"
            stroke="#FF2400"
            strokeWidth="5.2"
            strokeLinejoin="round"
          />
          <path
            d="M 96 31 C 92 26 89.5 18 93.5 14"
            stroke="#FF2400"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M 104 31 C 108 26 110.5 18 106.5 14"
            stroke="#FF2400"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
        </g>

        {/* Pass 2: Primary Fiery Red-Orange Neon Tube */}
        <g filter={`url(#${glowFilterId})`}>
          <circle cx="100" cy="116" r="67.5" stroke="#FF3314" strokeWidth="3.2" />
          <circle cx="100" cy="116" r="61.5" stroke="#FF3B1A" strokeWidth="3.0" />

          {/* Crown Arched Base */}
          <path
            d="M 73 46.5 Q 100 39.5 127 46.5"
            stroke="#FF3314"
            strokeWidth="3.0"
            strokeLinecap="round"
          />

          {/* Left Peak & Ornate Spiral Scroll */}
          <path
            d="M 73 46.5 L 54 19.5 L 74.5 31.5 C 83 36 89.5 30.5 87.5 24.5 C 85.8 19.2 78.8 19.8 79.8 25.5 C 80.5 29 84.5 29 85 26.5"
            stroke="#FF3314"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right Peak & Ornate Spiral Scroll */}
          <path
            d="M 127 46.5 L 146 19.5 L 125.5 31.5 C 117 36 110.5 30.5 112.5 24.5 C 114.2 19.2 121.2 19.8 120.2 25.5 C 119.5 29 115.5 29 115 26.5"
            stroke="#FF3314"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Center Royal Crown Peak */}
          <path
            d="M 100 6.5 C 94 14 91.5 21 95.5 27 C 98 30.5 100 33.5 100 36 C 100 33.5 102 30.5 104.5 27 C 108.5 21 106 14 100 6.5 Z"
            stroke="#FF3314"
            strokeWidth="2.9"
            strokeLinejoin="round"
          />
          <path
            d="M 96 31 C 92 26 89.5 18 93.5 14"
            stroke="#FF3314"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M 104 31 C 108 26 110.5 18 106.5 14"
            stroke="#FF3314"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>

        {/* Pass 3: Razor-Sharp White-Hot Neon Core Highlights */}
        <g>
          <circle cx="100" cy="116" r="67.5" stroke="#FFEAE6" strokeWidth="1.25" strokeOpacity="0.96" />
          <circle cx="100" cy="116" r="61.5" stroke="#FFEAE6" strokeWidth="1.2" strokeOpacity="0.96" />

          <path
            d="M 73 46.5 Q 100 39.5 127 46.5"
            stroke="#FFF1EE"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M 73 46.5 L 54 19.5 L 74.5 31.5 C 83 36 89.5 30.5 87.5 24.5 C 85.8 19.2 78.8 19.8 79.8 25.5 C 80.5 29 84.5 29 85 26.5"
            stroke="#FFF1EE"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 127 46.5 L 146 19.5 L 125.5 31.5 C 117 36 110.5 30.5 112.5 24.5 C 114.2 19.2 121.2 19.8 120.2 25.5 C 119.5 29 115.5 29 115 26.5"
            stroke="#FFF1EE"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 100 6.5 C 94 14 91.5 21 95.5 27 C 98 30.5 100 33.5 100 36 C 100 33.5 102 30.5 104.5 27 C 108.5 21 106 14 100 6.5 Z"
            stroke="#FFF1EE"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M 96 31 C 92 26 89.5 18 93.5 14"
            stroke="#FFF1EE"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <path
            d="M 104 31 C 108 26 110.5 18 106.5 14"
            stroke="#FFF1EE"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
};
