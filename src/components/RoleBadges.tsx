import React from 'react';
import { User } from '../types';
import { getUserDisplayRole } from '../lib/userUtils';

interface OfficialGoldenFrameOverlayProps {
  className?: string;
  fitBox?: boolean;
}

/**
 * Hollow-center 24K golden luxury frame reserved strictly for APP_OFFICIAL.
 * ~30% larger than the circular user photo so it wraps cleanly without covering the DP.
 */
export const OfficialGoldenFrameOverlay: React.FC<OfficialGoldenFrameOverlayProps> = ({
  className = '',
  fitBox = false,
}) => {
  const gradId = React.useId();
  return (
    <div
      aria-hidden="true"
      style={
        fitBox
          ? {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 2,
            }
          : undefined
      }
      className={
        fitBox
          ? `select-none flex items-center justify-center ${className}`
          : `absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[134%] h-[134%] pointer-events-none z-20 select-none flex items-center justify-center ${className}`
      }
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        className={
          fitBox
            ? 'w-full h-full object-contain overflow-hidden drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]'
            : 'w-full h-full drop-shadow-[0_0_10px_rgba(250,204,21,0.55)]'
        }
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF7CC" />
            <stop offset="30%" stopColor="#FACC15" />
            <stop offset="65%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>

        {/* Soft outer golden aura ring (hollow center) */}
        <circle
          cx="60"
          cy="60"
          r="50"
          stroke={`url(#${gradId})`}
          strokeWidth="1.4"
          strokeOpacity="0.45"
        />

        {/* Primary metallic gold frame ring (hollow center) */}
        <circle
          cx="60"
          cy="60"
          r="46"
          stroke={`url(#${gradId})`}
          strokeWidth="4.2"
        />

        {/* Crisp inner gold highlight */}
        <circle
          cx="60"
          cy="60"
          r="42.5"
          stroke="#FFFBEB"
          strokeWidth="0.9"
          strokeOpacity="0.7"
        />

        {/* Top miniature golden royal crest */}
        <path
          d="M49 14.5L52.5 7L60 12L67.5 7L71 14.5Z"
          fill={`url(#${gradId})`}
          stroke="#FFFBEB"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="6.2" r="1.4" fill="#FFFBEB" />

        {/* Subtle side diamond glints */}
        <polygon points="14,60 17,57 20,60 17,63" fill="#FEF08A" />
        <polygon points="100,60 103,57 106,60 103,63" fill="#FEF08A" />
      </svg>
    </div>
  );
};

export type BlueTickSize = 'sm' | 'md' | 'lg' | 'seat' | 'comment' | 'xl' | '2xl' | '3xl' | 'inline';

const BLUE_TICK_DIMENSIONS: Record<BlueTickSize, string> = {
  sm: 'w-3 h-3 border',
  md: 'w-3.5 h-3.5 border-[1.5px]',
  lg: 'w-4 h-4 border-[1.5px]',
  seat: 'w-[18px] h-[18px] border-[1.5px]',
  comment: 'w-3.5 h-3.5 border-[1.5px]',
  xl: 'w-5 h-5 border-[1.5px]',
  '2xl': 'w-5 h-5 border-[1.5px]',
  '3xl': 'w-6 h-6 border-2',
  inline: 'w-4 h-4 border',
};

interface OfficialBlueTickProps {
  size?: BlueTickSize;
  className?: string;
}

/**
 * Verified Blue Tick strictly for APP_OFFICIAL accounts.
 * Sized ~30% of 60px avatar (18px-20px) with crisp #fff border.
 */
export const OfficialBlueTick: React.FC<OfficialBlueTickProps> = ({
  size = 'xl',
  className = '',
}) => {
  return (
    <span
      title="Official Verified Account"
      aria-label="Official Verified"
      className={`inline-flex items-center justify-center rounded-full bg-[#1DA1F2] border-white shadow-[0_2px_6px_rgba(29,161,242,0.55)] shrink-0 select-none ${BLUE_TICK_DIMENSIONS[size]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="w-[64%] h-[64%] text-white"
      >
        <path
          d="M5 12.5L9.5 17L19 7.5"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

interface OfficialBatchBadgeProps {
  compact?: boolean;
  className?: string;
}

/**
 * Official badge pill rendered alongside name/profile strictly for APP_OFFICIAL.
 */
export const OfficialBatchBadge: React.FC<OfficialBatchBadgeProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#1DA1F2]/25 via-sky-500/20 to-amber-400/25 border border-sky-400/60 text-sky-100 font-bold leading-none shrink-0 shadow-[0_0_8px_rgba(29,161,242,0.25)] ${
        compact ? 'px-1.5 py-[2px] text-[9px]' : 'px-2 py-[3px] text-[10px]'
      } ${className}`}
    >
      <OfficialBlueTick size="sm" className="!border-white/90" />
      <span className="bg-gradient-to-r from-sky-200 via-white to-amber-200 bg-clip-text text-transparent">
        Official
      </span>
    </span>
  );
};

interface SmallAdminBadgeProps {
  compact?: boolean;
  className?: string;
}

/**
 * Minimal Admin-only label for regular Room Admins (NO Blue Tick, NO Official badge).
 */
export const SmallAdminBadge: React.FC<SmallAdminBadgeProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center rounded border border-white/15 bg-zinc-700/80 text-zinc-200 font-semibold leading-none shrink-0 ${
        compact ? 'px-1.5 py-[2px] text-[9px]' : 'px-1.5 py-[3px] text-[10px]'
      } ${className}`}
    >
      Admin
    </span>
  );
};

interface UserRoleBadgeProps {
  user?: Partial<User> | null;
  isRoomAdmin?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Strict role badge dispatcher:
 * - APP_OFFICIAL -> Official badge (with Blue Tick)
 * - ADMIN -> Small "Admin" badge ONLY (never Blue Tick)
 */
export const UserRoleBadge: React.FC<UserRoleBadgeProps> = ({
  user,
  isRoomAdmin = false,
  compact = false,
  className = '',
}) => {
  const displayRole = getUserDisplayRole(user, isRoomAdmin);
  if (displayRole === 'APP_OFFICIAL') {
    return <OfficialBatchBadge compact={compact} className={className} />;
  }
  if (displayRole === 'ADMIN') {
    return <SmallAdminBadge compact={compact} className={className} />;
  }
  return null;
};
