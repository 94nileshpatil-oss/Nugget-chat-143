import React, { useState, useEffect } from 'react';
import { User } from '../types';
import {
  DISABLED_FRAME_ID,
  FRAME_DEFINITIONS,
  parseFrameToken,
  resolveActiveEquippedFrameId,
} from '../lib/frameAssets';
import { getSafeInitials, isAppOfficialUser } from '../lib/userUtils';
import { ZodiacFrameOverlay } from './ZodiacFrameOverlay';
import { AnimatedLuxuryFrameOverlay } from './AnimatedLuxuryFrameOverlay';
import { BirthdayFrameOverlay } from './BirthdayFrameOverlay';
import { DailyStoreFrameOverlay, DAILY_STORE_FRAME_IDS } from './DailyStoreFrameOverlay';
import { OfficialBlueTick, OfficialGoldenFrameOverlay } from './RoleBadges';

interface AvatarWithFrameProps {
  user: User;
  size?: 'sm' | 'md' | 'lg' | 'seat' | 'comment' | 'xl' | '2xl' | '3xl';
  hideFrame?: boolean;
  frameOnly?: boolean;
  transparentCenter?: boolean;
  ignoreFrameExpiry?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-12 h-12 text-sm',
  seat: 'w-[84px] h-[84px] text-sm',
  comment: 'w-[44px] h-[44px] text-xs',
  xl: 'w-16 h-16 text-base',
  '2xl': 'w-20 h-20 text-lg',
  '3xl': 'w-24 h-24 sm:w-28 sm:h-28 text-xl',
};

const blueTickPositionClasses: Record<
  NonNullable<AvatarWithFrameProps['size']>,
  string
> = {
  sm: '-bottom-0.5 -right-0.5',
  md: 'bottom-0 right-0',
  lg: 'bottom-0 right-0',
  seat: 'bottom-[11px] right-[11px]',
  comment: 'bottom-0 right-0',
  xl: 'bottom-[2px] right-[2px]',
  '2xl': 'bottom-[2px] right-[2px]',
  '3xl': 'bottom-1 right-1',
};

let sharedNowMs = Date.now();
const expirySubscribers = new Set<(now: number) => void>();
let sharedTimerId: ReturnType<typeof setInterval> | null = null;

function subscribeFrameClock(listener: (now: number) => void): () => void {
  expirySubscribers.add(listener);
  if (!sharedTimerId && typeof window !== 'undefined') {
    sharedTimerId = setInterval(() => {
      sharedNowMs = Date.now();
      expirySubscribers.forEach((cb) => cb(sharedNowMs));
    }, 30_000);
  }
  return () => {
    expirySubscribers.delete(listener);
    if (expirySubscribers.size === 0 && sharedTimerId) {
      clearInterval(sharedTimerId);
      sharedTimerId = null;
    }
  };
}

export const AvatarWithFrame: React.FC<AvatarWithFrameProps> = ({
  user,
  size = 'md',
  hideFrame = false,
  frameOnly = false,
  transparentCenter = false,
  ignoreFrameExpiry = false,
  className = '',
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const isSeat = size === 'seat';

  useEffect(() => {
    if (ignoreFrameExpiry || hideFrame) return;
    return subscribeFrameClock(setNowMs);
  }, [ignoreFrameExpiry, hideFrame]);

  const frameId = ignoreFrameExpiry
    ? parseFrameToken(user.equippedFrame)?.frameId || user.equippedFrame
    : resolveActiveEquippedFrameId(
        user.equippedFrame,
        user.ownedFrames,
        nowMs,
        user.uid || user.id || 'viewer'
      );
  const effectiveHideFrame = hideFrame || frameId === DISABLED_FRAME_ID;
  const frameDef =
    frameId && frameId !== DISABLED_FRAME_ID ? FRAME_DEFINITIONS[frameId] : null;
  const isZodiacFrame = Boolean(frameId && frameId.startsWith('zodiac_'));
  const isAnimatedLuxuryFrame = Boolean(frameId && frameId.startsWith('anim_'));
  const isBirthdayFrame = Boolean(frameId && frameId.startsWith('bday_'));
  const isDailyStoreFrame = Boolean(frameId && DAILY_STORE_FRAME_IDS.has(frameId));

  // Strictly APP_OFFICIAL gets the Golden Frame & Blue Tick (never regular Room Admins)
  const isOfficialAccount = !frameOnly && isAppOfficialUser(user);
  const showOfficialGoldenFrame = Boolean(
    isOfficialAccount &&
      !effectiveHideFrame &&
      (!frameId || frameId === 'white_border')
  );

  const hasOuterOrnamentalFrame = Boolean(
    showOfficialGoldenFrame ||
      (!effectiveHideFrame && frameId && frameId !== 'white_border')
  );

  return (
    <div
      style={
        isSeat
          ? {
              position: 'relative',
              width: '84px',
              height: '84px',
              margin: '0 auto',
              flexShrink: 0,
            }
          : undefined
      }
      className={`relative flex items-center justify-center overflow-visible ${sizeClasses[size]} ${className}`}
    >
      {/* 0. Birthday & Festive Celebration SVG Frames */}
      {!effectiveHideFrame && frameId && isBirthdayFrame && (
        <BirthdayFrameOverlay frameId={frameId} fitBox={isSeat} />
      )}

      {/* 0b. Latest Animated Luxury SVG + Motion Frames */}
      {!effectiveHideFrame && frameId && isAnimatedLuxuryFrame && (
        <AnimatedLuxuryFrameOverlay frameId={frameId} fitBox={isSeat} />
      )}

      {/* 0c. Daily Store Hollow-Center Frames (Fire King, Nazar, Dragon, etc.) */}
      {!effectiveHideFrame && frameId && isDailyStoreFrame && (
        <DailyStoreFrameOverlay frameId={frameId} fitBox={isSeat} />
      )}

      {/* 1. Zodiac & Celestial Ornamental SVG Frames (12 Reference Designs) */}
      {!effectiveHideFrame && frameId && isZodiacFrame && (
        <ZodiacFrameOverlay frameId={frameId} fitBox={isSeat} />
      )}

      {/* 1a. APP_OFFICIAL Exclusive Golden Frame (when no custom store frame overrides) */}
      {showOfficialGoldenFrame && <OfficialGoldenFrameOverlay fitBox={isSeat} />}

      {/* 1b. Admin Crown Preview in Store (Seat #1 itself uses AdminCrownFrameOverlay directly) */}
      {!effectiveHideFrame && ignoreFrameExpiry && frameId === 'admin_golden_crown' && frameDef?.svgDataUri && (
        <img
          src={frameDef.svgDataUri}
          alt={frameDef.name}
          style={
            isSeat
              ? {
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  pointerEvents: 'none',
                  zIndex: 2,
                }
              : undefined
          }
          className={
            isSeat
              ? 'drop-shadow-[0_2px_8px_rgba(192,132,252,0.65)]'
              : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[161%] h-[161%] object-contain pointer-events-none z-20 drop-shadow-[0_2px_8px_rgba(192,132,252,0.65)]'
          }
        />
      )}

      {/* 2. Ruby Heart Frame */}
      {!effectiveHideFrame && frameId === 'ruby_heart' && (
        <>
          <div
            className={`rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-red-600 opacity-80 blur-[2px] animate-pulse pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[68px] h-[68px] z-[2]' : 'absolute -inset-1'
            }`}
          />
          <div
            className={`rounded-full border-2 border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.7)] pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[64px] h-[64px] z-[2]' : 'absolute -inset-0.5 z-10'
            }`}
          />
          <div
            className={`w-4 h-4 rounded-full bg-rose-600 border border-white flex items-center justify-center shadow-lg text-[9px] pointer-events-none ${
              isSeat ? 'absolute bottom-[8px] right-[8px] z-[2]' : 'absolute -bottom-1 -right-1 z-20'
            }`}
          >
            ❤️
          </div>
        </>
      )}

      {/* 3. Cyberpunk Neon Wave Frame */}
      {!effectiveHideFrame && frameId === 'cyber_neon' && (
        <>
          <div
            className={`rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 opacity-80 blur-[2px] animate-pulse pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70px] h-[70px] z-[2]' : 'absolute -inset-1.5'
            }`}
          />
          <div
            className={`rounded-full border border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.8)] pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[66px] h-[66px] z-[2]' : 'absolute -inset-1 z-10'
            }`}
          />
          <div
            className={`rounded-full border border-blue-400 pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[62px] h-[62px] z-[2]' : 'absolute -inset-0.5 z-10'
            }`}
          />
        </>
      )}

      {/* 4. Starlight Angel Frame */}
      {!effectiveHideFrame && frameId === 'starlight_angel' && (
        <>
          <div
            className={`rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 opacity-80 blur-[2px] animate-pulse pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[68px] h-[68px] z-[2]' : 'absolute -inset-1'
            }`}
          />
          <div
            className={`rounded-full border-2 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.8)] pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[64px] h-[64px] z-[2]' : 'absolute -inset-0.5 z-10'
            }`}
          />
          <div
            className={`left-1/2 -translate-x-1/2 w-7 h-2 rounded-full border border-amber-200 bg-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.9)] pointer-events-none ${
              isSeat ? 'absolute top-[2px] z-[2]' : 'absolute -top-2.5 z-20'
            }`}
          />
          <div
            className={`text-[9px] pointer-events-none ${
              isSeat ? 'absolute bottom-[8px] left-[8px] z-[2]' : 'absolute -bottom-1 -left-1 z-20'
            }`}
          >
            ✨
          </div>
        </>
      )}

      {/* 5. DJ Neon Beats Frame */}
      {!effectiveHideFrame && frameId === 'dj_neon' && (
        <>
          <div
            className={`rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500 opacity-80 blur-[2px] animate-pulse pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[68px] h-[68px] z-[2]' : 'absolute -inset-1'
            }`}
          />
          <div
            className={`rounded-full border-2 border-fuchsia-400 shadow-[0_0_10px_rgba(217,70,239,0.7)] pointer-events-none ${
              isSeat ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[64px] h-[64px] z-[2]' : 'absolute -inset-0.5 z-10'
            }`}
          />
          <div
            className={`text-[9px] pointer-events-none ${
              isSeat ? 'absolute top-[8px] right-[8px] z-[2]' : 'absolute -top-1 -right-1 z-20'
            }`}
          >
            🎵
          </div>
        </>
      )}

      {/* 5b. Classic White Border Frame (Default when not APP_OFFICIAL and not disabled) */}
      {!effectiveHideFrame && !showOfficialGoldenFrame && (!frameId || frameId === 'white_border') && (
        <img
          src="/frames/white_border_frame_512.png"
          alt=""
          aria-hidden="true"
          style={
            isSeat
              ? {
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  pointerEvents: 'none',
                  zIndex: 2,
                }
              : undefined
          }
          className={isSeat ? '' : 'absolute top-0 left-0 w-full h-full object-contain pointer-events-none z-20'}
        />
      )}

      {/* 6. Treasure & Custom Gradient Hollow-Center Frames with Corner Crest (Never fills over avatar) */}
      {!effectiveHideFrame &&
        frameDef &&
        frameId &&
        !isZodiacFrame &&
        !isAnimatedLuxuryFrame &&
        !isBirthdayFrame &&
        !isDailyStoreFrame &&
        ![
          'admin_golden_crown',
          'ruby_heart',
          'cyber_neon',
          'starlight_angel',
          'dj_neon',
          'white_border',
          DISABLED_FRAME_ID,
        ].includes(frameId) && (
          <>
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              className={
                isSeat
                  ? 'absolute inset-0 w-full h-full object-contain overflow-hidden pointer-events-none z-[2] drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]'
                  : 'absolute -inset-[18%] w-[136%] h-[136%] pointer-events-none z-20 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]'
              }
            >
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#FACC15"
                strokeWidth="4"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#F472B6"
                strokeWidth="1.6"
              />
            </svg>
            {frameDef.badge && (
              <div
                className={`w-4 h-4 rounded-full bg-black/80 border border-white/70 flex items-center justify-center shadow-lg text-[9px] pointer-events-none ${
                  isSeat ? 'absolute bottom-[6px] right-[6px] z-[2]' : 'absolute -bottom-1 -right-1 z-20'
                }`}
              >
                {frameDef.badge}
              </div>
            )}
          </>
        )}

      {/* Actual Avatar Image (centered inside the frame wrapper) */}
      {frameOnly ? (
        transparentCenter ? null : (
          <div
            style={
              isSeat
                ? {
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    zIndex: 1,
                  }
                : undefined
            }
            className={`${
              isSeat
                ? ''
                : `${hasOuterOrnamentalFrame ? 'w-[92%] h-[92%]' : 'w-full h-full'} relative z-0`
            } aspect-square rounded-full bg-[#0d071c]/90 border border-white/10`}
          />
        )
      ) : (
        <div
          style={
            isSeat
              ? {
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  zIndex: 1,
                }
              : undefined
          }
          className={`${
            isSeat
              ? ''
              : `${hasOuterOrnamentalFrame ? 'w-[92%] h-[92%]' : 'w-full h-full'} relative z-0`
          } aspect-square rounded-full overflow-hidden bg-gradient-to-br from-[#3b1261] via-[#240b3b] to-[#120524] ring-1 ring-white/20 flex items-center justify-center shadow-inner`}
        >
          <img
            src={user.photoURL || user.frontDP || user.avatar || '/default-avatar.png'}
            alt={user.displayName || 'User'}
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              if (target.src !== `${window.location.origin}/default-avatar.png`) {
                target.src = '/default-avatar.png';
              }
            }}
            referrerPolicy="no-referrer"
            style={
              isSeat
                ? {
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    objectFit: 'cover',
                  }
                : undefined
            }
            className="w-full h-full aspect-square rounded-full object-cover select-none"
          />
        </div>
      )}

      {/* Official Blue Tick - Strictly rendered ONLY for APP_OFFICIAL accounts */}
      {isOfficialAccount && (
        <OfficialBlueTick
          size={size}
          className={`absolute z-30 pointer-events-none ${blueTickPositionClasses[size]}`}
        />
      )}
    </div>
  );
};


