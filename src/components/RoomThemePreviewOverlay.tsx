import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  EyeOff,
  Layers,
  Mic,
  Sparkles,
  X,
} from 'lucide-react';
import { User } from '../types';
import {
  DEFAULT_ROOM_THEME_ID,
  DISABLED_THEME_ID,
  formatThemeRemainingTime,
  RoomThemeDefinition,
} from '../lib/roomThemeAssets';
import { RoomThemeStageBackdrop } from './RoomThemeStageBackdrop';
import { AvatarWithFrame } from './AvatarWithFrame';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { WheatCoinIcon } from './BubbleCornerOrnaments';
import { renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

interface RoomThemePreviewOverlayProps {
  theme: RoomThemeDefinition | null;
  currentUser: User;
  isEquipped: boolean;
  isOwned: boolean;
  remainingMs: number;
  onClose: () => void;
  onEquip: (themeId: string) => void;
  onBuy: (themeId: string, cost: number) => void;
}

const PREVIEW_STAGE_SEATS = [
  { id: 1, label: 'Host', occupied: true },
  { id: 2, label: 'Aria', occupied: true },
  { id: 3, label: 'Leo', occupied: true },
  { id: 4, label: 'Seat 4', occupied: false },
  { id: 5, label: 'Seat 5', occupied: false },
  { id: 6, label: 'Mira', occupied: true },
  { id: 7, label: 'Seat 7', occupied: false },
  { id: 8, label: 'Seat 8', occupied: false },
] as const;

export const RoomThemePreviewOverlay: React.FC<RoomThemePreviewOverlayProps> = ({
  theme,
  currentUser,
  isEquipped,
  isOwned,
  remainingMs,
  onClose,
  onEquip,
  onBuy,
}) => {
  const [showStageUi, setShowStageUi] = useState(true);

  useEffect(() => {
    if (!theme) return;
    setShowStageUi(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [theme, onClose]);

  if (!theme) return null;

  const isDefault = theme.id === DEFAULT_ROOM_THEME_ID;
  const durationDisplay =
    remainingMs > 0 ? `${formatThemeRemainingTime(remainingMs)} left` : theme.durationLabel;
  const needsRecharge = !isOwned && currentUser.coins < theme.cost;

  const handleBuyFromPreview = () => {
    playSound('win');
    if (needsRecharge) {
      onClose();
    }
    onBuy(theme.id, theme.cost);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${theme.name} full-screen theme preview`}
      className="fixed inset-0 z-[90] isolate flex flex-col justify-between overflow-hidden select-none bg-[#0e021a]"
      style={{ backgroundImage: theme.fallbackGradient }}
    >
      {/* Full-Screen Live Background Effect Layer */}
      <RoomThemeStageBackdrop themeId={theme.id} />

      {/* Top Overlay Control Bar */}
      <header className="relative z-10 w-full max-w-2xl mx-auto px-4 pt-4 pb-3 flex items-center justify-between gap-3 bg-gradient-to-b from-black/75 via-black/40 to-transparent">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-200/90 tabular-nums">
            <span className="truncate">
              {theme.badge ? `${theme.badge} ` : ''}
              {theme.tag || 'Room Theme Preview'}
            </span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-300 shrink-0">
              <Clock className="w-3 h-3" />
              {durationDisplay}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black text-white truncate mt-0.5">
            {theme.name}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowStageUi((prev) => !prev);
            }}
            className="min-h-[44px] px-3 rounded-xl bg-black/55 hover:bg-black/75 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer active:scale-95 transition-all whitespace-nowrap"
          >
            {showStageUi ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-purple-200" />
                <span className="hidden sm:inline">Pure Artwork</span>
                <span className="sm:hidden">Clean</span>
              </>
            ) : (
              <>
                <Layers className="w-3.5 h-3.5 text-pink-300" />
                <span>Show 8 Seats</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onClose();
            }}
            aria-label="Close theme preview"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-black/55 hover:bg-black/75 border border-white/15 text-white flex items-center justify-center backdrop-blur-md cursor-pointer active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Stage Preview (8-Seat Simulation or Unobstructed Backdrop) */}
      <div className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 flex flex-col justify-center overflow-y-auto py-2">
        {showStageUi ? (
          <div className="space-y-5 my-auto">
            {/* Simulated 8-Seat Voice Room Stage */}
            <div className="rounded-3xl bg-black/30 border border-white/10 backdrop-blur-[2px] p-4 shadow-2xl">
              <div className="flex items-center justify-between text-[11px] font-semibold text-white/75 mb-3 px-1">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  8-Seat Stage Preview
                </span>
                <span className="text-purple-200/80">Live Room Look</span>
              </div>

              <div className="grid grid-cols-4 gap-3 sm:gap-4">
                {PREVIEW_STAGE_SEATS.map((seat) => {
                  const isHostSlot = seat.id === 1;
                  return (
                    <div key={seat.id} className="flex flex-col items-center gap-1.5">
                      {isHostSlot ? (
                        <AvatarWithFrame
                          user={currentUser}
                          size="md"
                          className="shrink-0"
                        />
                      ) : seat.occupied ? (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/45 to-pink-500/35 border border-white/30 flex items-center justify-center text-white font-black text-sm shadow-md">
                          {seat.label.charAt(0)}
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-black/40 border border-white/20 flex items-center justify-center text-white/45">
                          <Mic className="w-4 h-4" />
                        </div>
                      )}
                      <span className="text-[10px] font-bold text-white/90 truncate max-w-[68px]">
                        {isHostSlot ? <DisplayName name={currentUser.displayName} /> : seat.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Simulated Room Chat Message Overlay */}
            <div className="space-y-2 px-1 max-w-md">
              <div className="flex items-start gap-2 bg-black/35 border border-white/10 rounded-2xl p-2.5 backdrop-blur-xs">
                <AvatarWithFrame user={currentUser} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <DisplayName
                      name={currentUser.displayName}
                      className="text-xs text-amber-200"
                    />
                    <span className="text-[10px] text-white/60 font-medium">
                      Host
                    </span>
                  </div>
                  <UserStyledBubbleBox
                    bubbleId={currentUser.equippedBubble}
                    variant="room"
                    className="inline-block text-xs max-w-full"
                  >
                    <span>
                      {theme.isBirthdaySpecial
                        ? 'Happy Birthday! Loving this 24h celebration stage!'
                        : 'Welcome to the room! Check out this stage theme.'}
                    </span>
                  </UserStyledBubbleBox>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="my-auto text-center pointer-events-none">
            <span className="inline-block px-3 py-1.5 rounded-xl bg-black/45 border border-white/10 text-xs font-semibold text-white/85 backdrop-blur-xs">
              Viewing full theme artwork &amp; lighting
            </span>
          </div>
        )}
      </div>

      {/* Bottom Ergonomic Action Bar */}
      <footer className="relative z-10 w-full bg-gradient-to-t from-black/95 via-black/85 to-transparent pt-6 pb-5 px-4">
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3 text-xs">
            <p className="text-purple-100/80 line-clamp-1 flex-1">
              {theme.description}
            </p>
            <div className="flex items-center gap-1.5 text-yellow-300 font-extrabold shrink-0 tabular-nums">
              <WheatCoinIcon className="w-4 h-4" />
              <span>{currentUser.coins} Coins</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="min-h-[46px] px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              Back to Store
            </button>

            <div className="flex-1 flex items-center gap-2">
              {isEquipped ? (
                <>
                  <div className="flex-1 min-h-[46px] px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 tabular-nums whitespace-nowrap">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {remainingMs > 0
                        ? `Applied · ${formatThemeRemainingTime(remainingMs)}`
                        : 'Currently Active'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquip(DISABLED_THEME_ID);
                    }}
                    className="min-h-[46px] px-4 rounded-xl bg-rose-600/85 hover:bg-rose-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Disable</span>
                  </button>
                </>
              ) : isOwned ? (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onEquip(theme.id);
                  }}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs shadow-lg cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                >
                  {isDefault ? 'Use Default Stage' : 'Apply Theme (24h)'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBuyFromPreview}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs shadow-lg flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all tabular-nums whitespace-nowrap"
                >
                  <Coins className="w-4 h-4 fill-black/80" />
                  <span>
                    {needsRecharge
                      ? `Recharge & Buy · ${theme.cost} Coins`
                      : `Purchase 24h · ${theme.cost} Coins`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
