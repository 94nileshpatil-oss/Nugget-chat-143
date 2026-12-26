import React from 'react';

const TANK_FISH_ITEMS = [
  { id: 'fish-1', emoji: '🐠', top: '16%', size: 22, duration: '11s', delay: '-2.5s', dir: 'ltr' as const },
  { id: 'fish-2', emoji: '🐟', top: '31%', size: 19, duration: '13.5s', delay: '-6s', dir: 'rtl' as const },
  { id: 'fish-3', emoji: '🐡', top: '48%', size: 24, duration: '15.5s', delay: '-9.5s', dir: 'ltr' as const },
  { id: 'fish-4', emoji: '🐠', top: '64%', size: 20, duration: '10s', delay: '-4s', dir: 'rtl' as const },
  { id: 'fish-5', emoji: '🐟', top: '78%', size: 26, duration: '14s', delay: '-1.5s', dir: 'ltr' as const },
  { id: 'fish-6', emoji: '🐡', top: '24%', size: 18, duration: '9.2s', delay: '-7.2s', dir: 'rtl' as const },
  { id: 'fish-7', emoji: '🐠', top: '57%', size: 23, duration: '12.5s', delay: '-10.5s', dir: 'ltr' as const },
] as const;

const TANK_BUBBLE_ITEMS = [
  { id: 'bubble-1', left: '7%', size: 6, duration: '7.2s', delay: '-1.2s' },
  { id: 'bubble-2', left: '14%', size: 4, duration: '6.4s', delay: '-3.8s' },
  { id: 'bubble-3', left: '22%', size: 9, duration: '9.1s', delay: '-5.5s' },
  { id: 'bubble-4', left: '31%', size: 5, duration: '7.8s', delay: '-2.1s' },
  { id: 'bubble-5', left: '39%', size: 7, duration: '8.5s', delay: '-6.4s' },
  { id: 'bubble-6', left: '47%', size: 10, duration: '9.8s', delay: '-4.2s' },
  { id: 'bubble-7', left: '55%', size: 4, duration: '6.1s', delay: '-0.9s' },
  { id: 'bubble-8', left: '63%', size: 8, duration: '8.9s', delay: '-7.1s' },
  { id: 'bubble-9', left: '71%', size: 6, duration: '7.4s', delay: '-3.1s' },
  { id: 'bubble-10', left: '79%', size: 5, duration: '6.8s', delay: '-5.0s' },
  { id: 'bubble-11', left: '87%', size: 9, duration: '9.4s', delay: '-2.7s' },
  { id: 'bubble-12', left: '94%', size: 7, duration: '8.1s', delay: '-6.8s' },
] as const;

export const AudioStageFishTankBackdrop: React.FC = () => {
  return (
    <>
      {/* 1. Water & Soft Top Waves Layer (Behind Header + Seats) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 pointer-events-none overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, rgba(0,120,180,0.35), rgba(0,60,120,0.55))',
        }}
      >
        <div
          className="fish-tank-wave-1 absolute -top-3 -left-[12%] w-[124%] h-7 rounded-[100%]"
          style={{
            background: 'linear-gradient(180deg, rgba(165,243,252,0.28) 0%, rgba(56,189,248,0.06) 100%)',
          }}
        />
        <div
          className="fish-tank-wave-2 absolute -top-2 -left-[10%] w-[120%] h-5 rounded-[100%]"
          style={{
            background: 'linear-gradient(180deg, rgba(224,242,254,0.22) 0%, rgba(14,165,233,0.04) 100%)',
          }}
        />
      </div>

      {/* 2. Swimming Fish & Rising Bubbles Layer */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] pointer-events-none overflow-hidden"
      >
        {TANK_FISH_ITEMS.map((fish) => (
          <span
            key={fish.id}
            className={`absolute left-0 leading-none select-none ${
              fish.dir === 'ltr' ? 'fish-swim-ltr' : 'fish-swim-rtl'
            }`}
            style={{
              top: fish.top,
              fontSize: `${fish.size}px`,
              opacity: 0.9,
              animationDuration: fish.duration,
              animationDelay: fish.delay,
            }}
          >
            {fish.emoji}
          </span>
        ))}

        {TANK_BUBBLE_ITEMS.map((bubble) => (
          <span
            key={bubble.id}
            className="fish-bubble-rise absolute bottom-0 rounded-full pointer-events-none"
            style={{
              left: bubble.left,
              width: `${bubble.size}px`,
              height: `${bubble.size}px`,
              backgroundColor: 'rgba(255,255,255,0.5)',
              animationDuration: bubble.duration,
              animationDelay: bubble.delay,
            }}
          />
        ))}
      </div>
    </>
  );
};
