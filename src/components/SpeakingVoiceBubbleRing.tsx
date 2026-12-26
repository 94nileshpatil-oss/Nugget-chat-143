import React, { useId } from 'react';
import { motion } from 'framer-motion';

interface SpeakingVoiceBubbleRingProps {
  className?: string;
  fitBox?: boolean;
}

const BAR_COUNT = 56;
const VIEWBOX_CENTER = 60;
const INNER_RADIUS = 34.8; // Aligns flush with the 48px seat circle edge at w-[172%]
const BASE_Y = VIEWBOX_CENTER - INNER_RADIUS;
const FITBOX_INNER_RADIUS = 43.2; // Wraps cleanly outside 60px avatar inside 84px wrapper (r=42.86..58)
const FITBOX_BASE_Y = VIEWBOX_CENTER - FITBOX_INNER_RADIUS;

// Multi-stop rainbow spectrum matching the reference radial voice equalizer
const SPECTRUM_PALETTE = [
  '#ff2e4c',
  '#ff5e3a',
  '#ff9f1c',
  '#facc15',
  '#84cc16',
  '#22c55e',
  '#10b981',
  '#06b6d4',
  '#38bdf8',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#d946ef',
  '#ec4899',
  '#f43f5e',
] as const;

// Deterministic varied peak bar heights around the 360-degree ring
const PEAK_HEIGHT_PATTERN = [
  11.5, 16.5, 9.0, 18.5, 13.0, 7.5, 15.0, 20.0,
  10.5, 14.5, 17.5, 8.5, 16.0, 12.0, 19.0, 9.5,
  15.5, 18.0, 11.0, 13.5, 20.5, 8.0, 14.0, 17.0,
  10.0, 16.0, 12.5, 19.5,
] as const;

const RADIAL_BARS = Array.from({ length: BAR_COUNT }, (_, idx) => {
  const angleDeg = (idx * 360) / BAR_COUNT - 135;
  const colorIdx = Math.floor((idx / BAR_COUNT) * SPECTRUM_PALETTE.length) % SPECTRUM_PALETTE.length;
  const height = PEAK_HEIGHT_PATTERN[idx % PEAK_HEIGHT_PATTERN.length];
  const animVariant = idx % 6;
  return {
    id: `vbar-${idx}`,
    angleDeg,
    color: SPECTRUM_PALETTE[colorIdx],
    height,
    animClass: `voice-bar-anim-${animVariant}`,
  };
});

/**
 * Circular Rainbow Radial Voice Activity Equalizer
 * Wraps cleanly around the audio seat circle and blooms dynamically when real mic voice is active.
 */
export const SpeakingVoiceBubbleRing: React.FC<SpeakingVoiceBubbleRingProps> = ({
  className = '',
  fitBox = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const glowFilterId = `voice-eq-glow-${uid}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      style={
        fitBox
          ? {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 0,
            }
          : undefined
      }
      className={
        fitBox
          ? `select-none flex items-center justify-center ${className}`
          : `absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[172%] h-[172%] pointer-events-none z-[5] select-none flex items-center justify-center ${className}`
      }
      aria-hidden="true"
    >
      {/* Subtle outer rainbow ambient pulse */}
      <div className="absolute inset-[14%] rounded-full bg-gradient-to-tr from-rose-500/20 via-cyan-400/20 to-fuchsia-500/20 blur-md animate-pulse" />

      <svg
        viewBox="0 0 120 120"
        className={fitBox ? 'w-full h-full overflow-hidden' : 'w-full h-full overflow-visible'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="1.75" result="eqGlow" />
            <feMerge>
              <feMergeNode in="eqGlow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter={`url(#${glowFilterId})`}>
          {RADIAL_BARS.map((bar) => {
            const barHeight = fitBox ? Number((bar.height * 0.68).toFixed(2)) : bar.height;
            const barBaseY = fitBox ? FITBOX_BASE_Y : BASE_Y;
            return (
              <g
                key={bar.id}
                transform={`rotate(${bar.angleDeg} ${VIEWBOX_CENTER} ${VIEWBOX_CENTER})`}
              >
                <g className={`${bar.animClass} voice-bar-origin`}>
                  <rect
                    x={VIEWBOX_CENTER - 0.95}
                    y={barBaseY - barHeight}
                    width={1.9}
                    height={barHeight}
                    rx={0.95}
                    fill={bar.color}
                  />
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </motion.div>
  );
};
