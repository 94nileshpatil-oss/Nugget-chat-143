import React from 'react';
import { motion } from 'framer-motion';

interface SpecialReactionIconProps {
  isActive?: boolean;
  isDisabled?: boolean;
  sizeClassName?: string;
}

/**
 * Logically animated Heart + Sparkle Plus + Smiley icon:
 * - Heart beats on a warm double-pulse lub-dub rhythm
 * - Two '+' sparkles twinkle and shimmer in alternating phase
 * - Mini smiley bobs happily and glows softly when active
 */
export const SpecialReactionIcon: React.FC<SpecialReactionIconProps> = ({
  isActive = false,
  isDisabled = false,
  sizeClassName = 'w-6 h-6',
}) => {
  if (isDisabled) {
    return (
      <svg
        viewBox="0 0 28 28"
        className={sizeClassName}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M11.5 16.5s-6.5-3.8-6.5-8.4c0-2.4 1.8-4.1 3.9-4.1 1.3 0 2.2.7 2.6 1.7.4-1 1.3-1.7 2.6-1.7 2.1 0 3.9 1.7 3.9 4.1 0 4.6-6.5 8.4-6.5 8.4z" />
        <path d="M22 5.5v4M20 7.5h4" />
        <path d="M8.5 19.5v3.6M6.7 21.3h3.6" />
        <circle cx="19.5" cy="19.5" r="4.5" />
        <circle cx="18" cy="18.5" r="0.6" fill="currentColor" stroke="none" />
        <circle cx="21" cy="18.5" r="0.6" fill="currentColor" stroke="none" />
        <path d="M17.8 20.5c.9.9 2.5.9 3.4 0" strokeWidth="1.6" />
      </svg>
    );
  }

  return (
    <span className={`relative inline-flex items-center justify-center ${sizeClassName}`}>
      {/* Subtle ambient glow aura — intensifies logically when tray is open */}
      <motion.span
        aria-hidden="true"
        animate={
          isActive
            ? {
                scale: [1, 1.32, 1],
                opacity: [0.45, 0.85, 0.45],
              }
            : {
                scale: [0.92, 1.12, 0.92],
                opacity: [0.14, 0.32, 0.14],
              }
        }
        transition={{
          duration: isActive ? 1.3 : 2.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`absolute inset-0 rounded-full blur-[5px] pointer-events-none ${
          isActive
            ? 'bg-gradient-to-tr from-pink-500/75 via-amber-400/55 to-purple-500/75'
            : 'bg-gradient-to-tr from-pink-400/55 via-rose-400/40 to-amber-300/45'
        }`}
      />

      <svg
        viewBox="0 0 28 28"
        className="relative z-10 w-full h-full overflow-visible"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* 1. Beating Heart (lub-dub rhythmic pulse) */}
        <motion.path
          d="M11.5 16.5s-6.5-3.8-6.5-8.4c0-2.4 1.8-4.1 3.9-4.1 1.3 0 2.2.7 2.6 1.7.4-1 1.3-1.7 2.6-1.7 2.1 0 3.9 1.7 3.9 4.1 0 4.6-6.5 8.4-6.5 8.4z"
          fill={isActive ? 'rgba(244, 114, 182, 0.35)' : 'rgba(244, 114, 182, 0.14)'}
          stroke={isActive ? '#F472B6' : 'currentColor'}
          style={{ transformOrigin: '11.5px 10.2px' }}
          animate={{
            scale: isActive
              ? [1, 1.24, 1.05, 1.18, 1]
              : [1, 1.15, 1.02, 1.11, 1],
          }}
          transition={{
            duration: isActive ? 1.15 : 2.1,
            times: [0, 0.22, 0.38, 0.56, 1],
            repeat: Infinity,
            repeatDelay: isActive ? 0.25 : 0.75,
            ease: 'easeInOut',
          }}
        />

        {/* 2. Top-Right Magic Sparkle '+' (twinkle + crisp 45° diamond spin) */}
        <motion.path
          d="M22 5.5v4M20 7.5h4"
          stroke={isActive ? '#FCD34D' : 'currentColor'}
          style={{ transformOrigin: '22px 7.5px' }}
          animate={{
            scale: [0.85, 1.22, 0.85],
            rotate: [0, 45, 0],
            opacity: [0.65, 1, 0.65],
          }}
          transition={{
            duration: isActive ? 1.4 : 2.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* 3. Bottom-Left Counter-Phase Sparkle '+' */}
        <motion.path
          d="M8.5 19.5v3.6M6.7 21.3h3.6"
          stroke={isActive ? '#C084FC' : 'currentColor'}
          style={{ transformOrigin: '8.5px 21.3px' }}
          animate={{
            scale: [1.15, 0.82, 1.15],
            rotate: [45, 0, 45],
            opacity: [1, 0.6, 1],
          }}
          transition={{
            duration: isActive ? 1.4 : 2.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* 4. Happy Bouncing Mini Smiley */}
        <motion.g
          style={{ transformOrigin: '19.5px 19.5px' }}
          animate={
            isActive
              ? {
                  y: [0, -1.6, 0],
                  rotate: [-8, 8, -8],
                  scale: [1, 1.08, 1],
                }
              : {
                  y: [0, -1, 0],
                  rotate: [-4, 4, -4],
                }
          }
          transition={{
            duration: isActive ? 1.2 : 2.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <circle
            cx="19.5"
            cy="19.5"
            r="4.5"
            stroke={isActive ? '#F9A8D4' : 'currentColor'}
            fill={isActive ? 'rgba(244, 114, 182, 0.18)' : 'none'}
          />
          <circle cx="18" cy="18.5" r="0.6" fill={isActive ? '#FDE68A' : 'currentColor'} stroke="none" />
          <circle cx="21" cy="18.5" r="0.6" fill={isActive ? '#FDE68A' : 'currentColor'} stroke="none" />
          <path
            d="M17.8 20.5c.9.9 2.5.9 3.4 0"
            stroke={isActive ? '#FDE68A' : 'currentColor'}
            strokeWidth="1.6"
          />
        </motion.g>
      </svg>
    </span>
  );
};
