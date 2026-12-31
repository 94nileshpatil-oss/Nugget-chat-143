import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User } from '../types';
import { getSafeInitials } from '../lib/userUtils';
import { DisplayName } from './DisplayName';

export interface GiftComboBannerData {
  comboKey: string;
  eventId: string;
  sender: User;
  receiverName: string;
  giftIcon: string;
  giftName: string;
  comboCount: number;
  costPerUnit: number;
}

interface GiftComboBannerProps {
  banner: GiftComboBannerData | null;
}

const SPARKLE_PARTICLES = [
  { id: 'sp-top-left', className: '-top-1.5 -left-1.5 text-[10px]', delay: 0 },
  { id: 'sp-top-right', className: '-top-2 right-0 text-[11px]', delay: 0.08 },
  { id: 'sp-bottom-right', className: '-bottom-1 -right-1.5 text-[9px]', delay: 0.14 },
] as const;

export const GiftComboBanner: React.FC<GiftComboBannerProps> = ({ banner }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const avatarUrl = banner?.sender?.frontDP || banner?.sender?.avatar || '';
  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showImage =
    Boolean(avatarUrl) &&
    !imgFailed &&
    !avatarUrl.includes('initials') &&
    !avatarUrl.includes('dicebear.com/7.x/initials');

  const senderInitials = getSafeInitials(banner?.sender?.displayName, 'U');
  const isHighCombo = (banner?.comboCount || 0) >= 10 || (banner?.costPerUnit || 0) >= 100;

  return (
    <div
      className="pointer-events-none absolute top-1.5 left-0 right-0 z-30 flex justify-start select-none"
    >
      <AnimatePresence mode="wait">
        {banner && (
          <motion.div
            key={banner.comboKey}
            initial={{ opacity: 0, x: -32, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28, mass: 0.75 }}
            className="relative px-2.5 flex items-center justify-start overflow-hidden rounded-full border border-white/15 shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
            style={{
              alignSelf: 'flex-start',
              marginLeft: '54px',
              marginRight: '70px',
              width: 'fit-content',
              maxWidth: '58vw',
              height: '44px',
              background:
                'linear-gradient(90deg, rgba(19,46,148,0.92) 0%, rgba(56,35,142,0.96) 42%, rgba(126,33,140,0.97) 75%, rgba(219,39,119,0.95) 100%)',
            }}
          >
            {/* Top & Bottom Crystal Edge Highlights */}
            <div
              className="absolute top-0 inset-x-0 h-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.45) 45%, rgba(255,214,235,0.6) 80%, transparent 95%)',
              }}
            />
            <div
              className="absolute bottom-0 inset-x-0 h-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(147,197,253,0.35) 35%, rgba(244,114,182,0.55) 80%, transparent 95%)',
              }}
            />

            {/* Animated Light Sheen Sweep on Every Gift / Combo Increment */}
            <motion.div
              key={`sheen-${banner.eventId}`}
              initial={{ x: '-140%', opacity: 0.9 }}
              animate={{ x: '220%', opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-y-0 w-20 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />

            {/* Banner Content Row */}
            <div className="relative z-10 flex items-center justify-start gap-1.5 min-w-0 max-w-full">
              {/* Sender Circular Avatar */}
              <motion.div
                key={`av-${banner.sender.id}`}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="relative w-7 h-7 rounded-full overflow-hidden border-[1.5px] border-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.4)] bg-gradient-to-tr from-sky-600 to-indigo-700 flex items-center justify-center shrink-0"
              >
                {showImage ? (
                  <img
                    src={avatarUrl}
                    alt={banner.sender.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-bold text-white tracking-tight">
                    {senderInitials}
                  </span>
                )}
              </motion.div>

              {/* Sender Name */}
              <span className="text-[12px] font-extrabold text-white truncate max-w-[68px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]">
                <DisplayName name={banner.sender.displayName} />
              </span>

              {/* "sent" */}
              <span className="text-[11px] font-medium text-white/90 shrink-0">
                sent
              </span>

              {/* Receiver Name */}
              <span className="text-[12px] font-extrabold text-white truncate max-w-[68px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]">
                <DisplayName name={banner.receiverName} />
              </span>

              {/* Popping 3D Gift Icon + Micro Sparkles */}
              <motion.div
                key={`icon-${banner.eventId}`}
                initial={{ scale: 0.55, rotate: -14 }}
                animate={{
                  scale: [0.55, 1.25, 0.94, 1.06, 1],
                  rotate: [-14, 10, -5, 0],
                }}
                transition={{ duration: 0.48, ease: 'easeOut' }}
                className="relative flex items-center justify-center shrink-0 ml-0.5"
              >
                <div className="absolute -inset-1.5 rounded-full bg-white/20 blur-md" />
                <span className="relative text-[24px] leading-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.42)]">
                  {banner.giftIcon}
                </span>

                {SPARKLE_PARTICLES.map((sp) => (
                  <motion.span
                    key={`${banner.eventId}-${sp.id}`}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
                    transition={{ duration: 0.55, delay: sp.delay, ease: 'easeOut' }}
                    className={`absolute ${sp.className} text-amber-200 pointer-events-none`}
                    aria-hidden="true"
                  >
                    ✦
                  </motion.span>
                ))}
              </motion.div>

              {/* Elastic Combo Multiplier ("x 1") */}
              <motion.div
                key={`cnt-${banner.comboCount}-${banner.eventId}`}
                initial={{ scale: 1.5, y: -2, opacity: 0.7 }}
                animate={{ scale: [1.5, 0.92, 1.08, 1], y: 0, opacity: 1 }}
                transition={{ duration: 0.34, ease: 'easeOut' }}
                className="flex items-baseline gap-0.5 shrink-0 pr-0.5"
              >
                <span
                  className={`text-[15px] font-extrabold tracking-tight tabular-nums leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${
                    isHighCombo ? 'text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.55)]' : 'text-white'
                  }`}
                >
                  x{banner.comboCount}
                </span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
