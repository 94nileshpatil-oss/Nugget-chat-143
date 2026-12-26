import React, { useState, useEffect } from 'react';
import { ArrowLeft, Check, Coins, Sparkles, Clock, Gift, EyeOff, ShoppingBag, History, HelpCircle, Palette, Play, Crown } from 'lucide-react';
import { User } from '../types';
import {
  DISABLED_FRAME_ID,
  FRAME_DEFINITIONS,
  FrameItemDefinition,
  formatFrameRemainingTime,
  getOwnedFrameRemainingMs,
  isExpirableStoreFrameId,
  isFrameDisabled,
  parseFrameToken,
  resolveActiveEquippedFrameId,
} from '../lib/frameAssets';
import {
  BUBBLE_CATEGORY_TABS,
  BUBBLE_DEFINITIONS,
  BubbleCategoryFilter,
  BubbleItemDefinition,
  countBubblesForFilter,
  filterBubblesByCategory,
  getBubbleDefinition,
} from '../lib/bubbleAssets';
import {
  buildRoomThemeSections,
  countRoomThemesForFilter,
  DEFAULT_ROOM_THEME_ID,
  DISABLED_THEME_ID,
  formatThemeRemainingTime,
  getOwnedThemeRemainingMs,
  getRoomThemeDefinition,
  isExpirableStoreThemeId,
  isThemeDisabled,
  parseThemeToken,
  resolveActiveEquippedThemeId,
  ROOM_THEME_CATEGORIES,
  ROOM_THEME_DEFINITIONS,
  RoomThemeCategoryFilter,
  RoomThemeDefinition,
} from '../lib/roomThemeAssets';
import { RoomThemeBirthdayDecor } from './RoomThemeBirthdayDecor';
import { playSound } from '../lib/sounds';
import { AvatarWithFrame } from './AvatarWithFrame';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { WheatCoinIcon } from './BubbleCornerOrnaments';
import { RoomThemePreviewOverlay } from './RoomThemePreviewOverlay';

interface StorePageProps {
  currentUser: User;
  onBack?: () => void;
  onEquipFrame: (frameId: string) => void;
  onBuyFrame: (frameId: string, cost: number) => void;
  onEquipBubble: (bubbleId: string) => void;
  onBuyBubble: (bubbleId: string, cost: number) => void;
  onEquipTheme?: (themeId: string) => void;
  onBuyTheme?: (themeId: string, cost: number) => void;
  onOpenWallet: () => void;
  onOpenDailyLogin?: () => void;
}

type FrameFilterGroup = 'all' | 'birthday' | 'animated' | 'zodiac' | 'vip' | 'treasure';
type ThemeFilterGroup = RoomThemeCategoryFilter;

const FRAME_FILTER_TABS: { id: FrameFilterGroup; label: string }[] = [
  { id: 'all', label: 'All Frames' },
  { id: 'birthday', label: 'Birthday 🎂' },
  { id: 'animated', label: 'Animated (8)' },
  { id: 'zodiac', label: 'Zodiac (12)' },
  { id: 'vip', label: 'VIP & Neon' },
  { id: 'treasure', label: 'Treasure' },
];

interface RenderRoomThemeCardProps {
  item: RoomThemeDefinition;
  isEquipped: boolean;
  isOwned: boolean;
  remainingMs: number;
  isSelectedPreview: boolean;
  onSelectPreview: (id: string) => void;
  onOpenFullscreenPreview: (id: string) => void;
  onEquip: (id: string) => void;
  onBuy: (id: string, cost: number) => void;
}

const MINI_SEAT_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

const ThemeStageCardArt: React.FC<{ theme: RoomThemeDefinition }> = ({ theme }) => {
  if (theme.isBirthdaySpecial) {
    return <RoomThemeBirthdayDecor theme={theme} variant="card" />;
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 220"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id={`glow-${theme.id}`} cx="50%" cy="28%" r="55%">
          <stop offset="0%" stopColor="#FFD700" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFD700" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="220" fill={`url(#glow-${theme.id})`} />
      {/* Subtle Decorative Stage Arch / Horizon Silhouettes */}
      <path
        d="M0 164 Q50 144 100 160 T200 156 L200 220 L0 220 Z"
        fill="rgba(18, 8, 36, 0.45)"
      />
      <circle cx="34" cy="40" r="2.2" fill="#FFD700" opacity="0.85" />
      <circle cx="164" cy="34" r="2.5" fill="#FF9F43" opacity="0.8" />
      <circle cx="148" cy="72" r="1.8" fill="#FFFFFF" opacity="0.65" />
      <circle cx="52" cy="84" r="1.6" fill="#FFD700" opacity="0.6" />
      {theme.storeGroup === 'festival' ? (
        <>
          <ellipse cx="42" cy="52" rx="7" ry="10" fill="#FF9F43" opacity="0.7" />
          <ellipse cx="156" cy="58" rx="6" ry="9" fill="#FFD700" opacity="0.65" />
        </>
      ) : (
        <>
          <path
            d="M30 22 L100 120 L170 22"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.2"
            fill="none"
          />
          <circle cx="100" cy="46" r="16" stroke="rgba(255,215,0,0.28)" strokeWidth="1.2" fill="none" />
        </>
      )}
    </svg>
  );
};

const RenderRoomThemeCard = React.memo<RenderRoomThemeCardProps>(({
  item,
  isEquipped,
  isOwned,
  remainingMs,
  isSelectedPreview,
  onSelectPreview,
  onOpenFullscreenPreview,
  onEquip,
  onBuy,
}) => {
  const remainingLabel =
    remainingMs > 0 ? `${formatThemeRemainingTime(remainingMs)} left` : item.cost > 0 ? `${item.cost}/1d` : 'Free';

  return (
    <div
      onClick={() => {
        playSound('click');
        onSelectPreview(item.id);
      }}
      className={`flex flex-col items-center rounded-2xl p-1.5 transition-all cursor-pointer ${
        isEquipped
          ? 'bg-[#2E1E4A]/90 ring-1 ring-[#FFD700]/80'
          : isSelectedPreview
            ? 'bg-[#2E1E4A]/70 ring-1 ring-pink-400/70'
            : 'bg-transparent hover:bg-[#2E1E4A]/40'
      }`}
    >
      {/* 190px Visual Stage Preview Box with Center Play Button + Bottom Name */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          playSound('click');
          onOpenFullscreenPreview(item.id);
        }}
        aria-label={`Preview ${item.name} theme`}
        className="group relative w-full h-[190px] rounded-[12px] overflow-hidden bg-[#2E1E4A] border border-white/10 shadow-md cursor-pointer text-left"
        style={{ backgroundImage: item.fallbackGradient }}
      >
        <ThemeStageCardArt theme={item} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/20 pointer-events-none" />

        {/* Mini 8-Seat Stage Silhouette */}
        <div className="absolute inset-x-3 top-3 grid grid-cols-4 gap-1.5 pointer-events-none opacity-85">
          {MINI_SEAT_SLOTS.map((slotId) => (
            <div
              key={slotId}
              className={`aspect-square rounded-full border flex items-center justify-center ${
                slotId === 1
                  ? 'border-[#FFD700]/85 bg-amber-400/20'
                  : 'border-white/30 bg-black/35'
              }`}
            >
              <span className="w-1 h-1 rounded-full bg-white/60" />
            </div>
          ))}
        </div>

        {/* Center Play Preview Circle (45x45 white circle) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="w-[45px] h-[45px] rounded-full bg-white/90 group-hover:bg-white text-black flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
            <Play className="w-[18px] h-[18px] fill-black ml-0.5" />
          </span>
        </div>

        {/* Active badge indicator when equipped */}
        {isEquipped && (
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-emerald-500/85 text-white text-[10px] font-bold flex items-center gap-1 shadow">
            <Check className="w-3 h-3" />
            Active
          </span>
        )}

        {/* Bottom Theme Name Overlay */}
        <div className="absolute bottom-2 inset-x-2 text-center pointer-events-none">
          <span className="block text-[14px] font-bold text-white leading-tight truncate drop-shadow">
            {item.name}
          </span>
        </div>
      </button>

      {/* Price / Remaining Row */}
      <div className="flex items-center justify-center gap-1.5 mt-2 mb-1.5 text-[13px] font-bold tabular-nums">
        {remainingMs > 0 ? (
          <span className="text-emerald-300 inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {remainingLabel}
          </span>
        ) : (
          <span className="text-white inline-flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-[#FFD700]" />
            <span>{remainingLabel}</span>
          </span>
        )}
      </div>

      {/* Primary Buy / Apply / Disable Button */}
      <div className="w-full" onClick={(e) => e.stopPropagation()}>
        {isEquipped ? (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onEquip(DISABLED_THEME_ID);
            }}
            className="w-full min-h-[40px] rounded-[10px] bg-emerald-500/20 hover:bg-rose-500/25 border border-emerald-400/40 hover:border-rose-400/45 text-emerald-200 hover:text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Active · Disable</span>
          </button>
        ) : isOwned ? (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onEquip(item.id);
            }}
            className="w-full min-h-[40px] rounded-[10px] bg-[#6C42B5] hover:bg-[#7D50CC] text-white font-bold text-xs cursor-pointer active:scale-95 transition-all whitespace-nowrap"
          >
            {item.id === DEFAULT_ROOM_THEME_ID ? 'Use Default' : 'Apply Theme'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              playSound('win');
              onBuy(item.id, item.cost);
            }}
            className="w-full min-h-[40px] rounded-[10px] bg-gradient-to-r from-[#FFD700] to-[#FF9F43] hover:brightness-105 text-[#1E1233] font-extrabold text-[13px] shadow cursor-pointer active:scale-95 transition-all whitespace-nowrap"
          >
            Buy
          </button>
        )}
      </div>
    </div>
  );
});
RenderRoomThemeCard.displayName = 'RenderRoomThemeCard';

interface RenderFrameCardProps {
  item: FrameItemDefinition;
  isEquipped: boolean;
  isOwned: boolean;
  remainingMs: number;
  canRestoreAdminSeatFrame: boolean;
  isSelectedPreview: boolean;
  onSelectPreview: (id: string) => void;
  onEquip: (id: string) => void;
  onBuy: (id: string, cost: number) => void;
}

const RenderFrameCard = React.memo<RenderFrameCardProps>(({
  item,
  isEquipped,
  isOwned,
  remainingMs,
  canRestoreAdminSeatFrame,
  isSelectedPreview,
  onSelectPreview,
  onEquip,
  onBuy,
}) => {
  const isExclusiveSeat = item.id === 'admin_golden_crown';
  const remainingLabel =
    remainingMs > 0 ? `${formatFrameRemainingTime(remainingMs)} left` : item.durationLabel;

  return (
    <div
      onClick={() => {
        playSound('click');
        onSelectPreview(item.id);
      }}
      className={`relative rounded-2xl border p-3 flex flex-col items-center justify-between transition-all cursor-pointer overflow-hidden ${
        isSelectedPreview
          ? 'bg-[#1a0b2e] border-pink-400 shadow-[0_0_16px_rgba(236,72,153,0.3)]'
          : isEquipped
          ? 'bg-[#170929] border-amber-400/70'
          : 'bg-[#0e061b] border-purple-500/20 hover:border-purple-400/50'
      }`}
    >
      {/* Top Badges Row */}
      <div className="w-full flex items-center justify-between gap-1 mb-1 z-10">
        {item.symbol ? (
          <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/30 text-[9px] font-bold text-cyan-200 truncate">
            {item.symbol}
          </span>
        ) : item.tag ? (
          <span className="px-1.5 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/30 text-[9px] font-bold text-pink-200 truncate">
            {item.tag}
          </span>
        ) : (
          <span />
        )}

        <span
          className={`text-[9px] font-medium flex items-center gap-0.5 shrink-0 tabular-nums ${
            remainingMs > 0 ? 'text-emerald-300 font-bold' : 'text-purple-300/70'
          }`}
        >
          <Clock className="w-2.5 h-2.5" />
          {remainingLabel}
        </span>
      </div>

      {/* Dark Subtle Grid Showcase Box (Matches Reference Frame Sheet) */}
      <div className="w-full h-24 rounded-xl bg-[#090412] bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:14px_14px] flex items-center justify-center my-1 border border-white/5">
        <AvatarWithFrame
          user={{
            id: `card-${item.id}`,
            name: item.name,
            avatar: '',
            level: 1,
            role: 'user',
            coins: 0,
            equippedFrame: item.id,
          }}
          size="xl"
          frameOnly
          transparentCenter
          ignoreFrameExpiry
        />
      </div>

      {/* Frame Title */}
      <div className="w-full text-center mt-1 mb-2">
        <span className="text-xs font-extrabold text-white block truncate">
          {item.name}
        </span>
        <span className="text-[10px] text-purple-300/65 block truncate mt-0.5">
          {item.description}
        </span>
      </div>

      {/* Action Button */}
      <div className="w-full" onClick={(e) => e.stopPropagation()}>
        {isExclusiveSeat ? (
          canRestoreAdminSeatFrame ? (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onEquip('white_border');
              }}
              className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-[11px] cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
            >
              Use Seat #1 Frame
            </button>
          ) : (
            <span className="w-full py-1.5 rounded-xl text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 flex items-center justify-center whitespace-nowrap">
              Seat #1 Attached
            </span>
          )
        ) : isEquipped ? (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onEquip(DISABLED_FRAME_ID);
            }}
            title="Tap to disable frame"
            className="w-full py-1.5 px-2 rounded-xl text-[10px] font-bold bg-emerald-500/20 hover:bg-rose-500/25 text-emerald-200 hover:text-rose-200 border border-emerald-400/40 hover:border-rose-400/45 flex items-center justify-between gap-1 tabular-nums cursor-pointer active:scale-95 transition-all whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1 truncate">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {remainingMs > 0
                  ? formatFrameRemainingTime(remainingMs)
                  : 'Enabled'}
              </span>
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-rose-500/30 text-rose-200 text-[9px] font-extrabold shrink-0">
              Disable
            </span>
          </button>
        ) : isOwned ? (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onEquip(item.id);
            }}
            className="w-full py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
          >
            {item.id === 'white_border' ? 'Enable Default' : 'Enable (24h)'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              playSound('win');
              onBuy(item.id, item.cost);
            }}
            className="w-full py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
          >
            <Coins className="w-3.5 h-3.5 fill-black/80" />
            <span>{item.cost} • 24h</span>
          </button>
        )}
      </div>
    </div>
  );
});
RenderFrameCard.displayName = 'RenderFrameCard';

interface RenderStoreBubbleCardProps {
  item: BubbleItemDefinition;
  isEquipped: boolean;
  isOwned: boolean;
  isSelectedPreview: boolean;
  onSelectPreview: (id: string) => void;
  onEquip: (id: string) => void;
  onBuy: (id: string, cost: number) => void;
}

const RenderStoreBubbleCard = React.memo<RenderStoreBubbleCardProps>(({
  item,
  isEquipped,
  isOwned,
  isSelectedPreview,
  onSelectPreview,
  onEquip,
  onBuy,
}) => {
  const isDefaultBubble = item.id === 'default_purple';
  const durationBadgeText =
    item.durationLabel === '0d' ? '1d' : item.durationLabel || '1d';

  return (
    <div
      onClick={() => {
        playSound('click');
        onSelectPreview(item.id);
      }}
      className={`relative rounded-2xl border p-3 flex flex-col justify-between transition-all select-none cursor-pointer overflow-hidden ${
        isSelectedPreview
          ? 'bg-[#1a0b2e] border-pink-400 shadow-[0_0_16px_rgba(236,72,153,0.3)]'
          : isEquipped
          ? 'bg-[#170929] border-amber-400/75'
          : 'bg-[#0e061b] border-purple-500/20 hover:border-purple-400/50'
      }`}
    >
      {/* Top Meta Row matching Frame & Room Theme Cards */}
      <div className="w-full flex items-center justify-between gap-1 mb-1.5 z-10">
        {item.tag ? (
          <span
            className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold truncate border ${
              item.storeGroup === 'vip'
                ? 'bg-amber-500/20 border-amber-400/35 text-amber-200'
                : item.isAnimated
                  ? 'bg-pink-500/20 border-pink-400/35 text-pink-200'
                  : 'bg-purple-500/20 border-purple-400/30 text-purple-200'
            }`}
          >
            {item.tag}
          </span>
        ) : (
          <span />
        )}

        <span className="text-[9px] font-medium flex items-center gap-0.5 shrink-0 tabular-nums text-purple-300/75">
          <Clock className="w-2.5 h-2.5" />
          {durationBadgeText}
        </span>
      </div>

      {/* Dark Subtle Grid Showcase Box matching Frame Showcase */}
      <div className="w-full min-h-[92px] rounded-xl bg-[#090412] bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:14px_14px] border border-white/5 px-4 py-4 flex items-center justify-center overflow-visible">
        <UserStyledBubbleBox
          bubbleId={item.id}
          variant="room"
          className="max-w-full"
        >
          <span className="text-xs font-bold tracking-tight whitespace-nowrap">
            Hello! ✨
          </span>
        </UserStyledBubbleBox>
      </div>

      {/* Bubble Title & Description */}
      <div className="w-full text-left mt-2 mb-2 px-0.5">
        <span className="text-xs font-extrabold text-white block truncate">
          {item.name}
        </span>
        <span className="text-[10px] text-purple-300/65 line-clamp-2 leading-snug mt-0.5 min-h-[26px]">
          {item.description}
        </span>
      </div>

      {/* Action Button matching Frame & Room Theme Cards */}
      <div className="w-full" onClick={(e) => e.stopPropagation()}>
        {isEquipped ? (
          isDefaultBubble ? (
            <span className="w-full min-h-[40px] px-2 rounded-xl text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 flex items-center justify-center gap-1 whitespace-nowrap">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Equipped</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onEquip('default_purple');
              }}
              title="Tap to switch back to default bubble"
              className="w-full min-h-[40px] px-2 rounded-xl text-[11px] font-bold bg-emerald-500/20 hover:bg-rose-500/25 text-emerald-200 hover:text-rose-200 border border-emerald-400/40 hover:border-rose-400/45 flex items-center justify-between gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1 truncate">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Equipped</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-rose-500/30 text-rose-200 text-[9px] font-extrabold shrink-0">
                Reset
              </span>
            </button>
          )
        ) : isOwned ? (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onEquip(item.id);
            }}
            className="w-full min-h-[40px] rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
          >
            {isDefaultBubble ? 'Use Default' : 'Equip'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              playSound('win');
              onBuy(item.id, item.cost);
            }}
            className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform tabular-nums whitespace-nowrap"
          >
            <Coins className="w-3.5 h-3.5 fill-black/80" />
            <span>
              {item.cost} · {durationBadgeText}
            </span>
          </button>
        )}
      </div>
    </div>
  );
});
RenderStoreBubbleCard.displayName = 'RenderStoreBubbleCard';

export const StorePage: React.FC<StorePageProps> = ({
  currentUser,
  onBack,
  onEquipFrame,
  onBuyFrame,
  onEquipBubble,
  onBuyBubble,
  onEquipTheme,
  onBuyTheme,
  onOpenWallet,
  onOpenDailyLogin,
}) => {
  const [tab, setTab] = useState<'themes' | 'frames' | 'profile' | 'bubbles'>('themes');
  const [frameGroup, setFrameGroup] = useState<FrameFilterGroup>('all');
  const [themeGroup, setThemeGroup] = useState<ThemeFilterGroup>('all');
  const [bubbleGroup, setBubbleGroup] = useState<BubbleCategoryFilter>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [previewFrameId, setPreviewFrameId] = useState<string>(
    () => parseFrameToken(currentUser.equippedFrame)?.frameId || 'anim_celestial_phoenix'
  );
  const [previewBubbleId, setPreviewBubbleId] = useState<string>(
    currentUser.equippedBubble || 'amethyst_crystal'
  );
  const [previewThemeId, setPreviewThemeId] = useState<string>(() => {
    const parsed = parseThemeToken(currentUser.equippedTheme);
    if (parsed && parsed.themeId !== DISABLED_THEME_ID && parsed.themeId !== DEFAULT_ROOM_THEME_ID) {
      return parsed.themeId;
    }
    return 'festival_masala_talkies';
  });
  const [fullScreenPreviewThemeId, setFullScreenPreviewThemeId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const userScopeKey = currentUser.uid || currentUser.id || 'self';
  const isUserFrameOff = isFrameDisabled(currentUser.equippedFrame);
  const activeEquippedFrameId = isUserFrameOff
    ? DISABLED_FRAME_ID
    : resolveActiveEquippedFrameId(
        currentUser.equippedFrame,
        currentUser.ownedFrames,
        nowMs,
        userScopeKey
      ) || 'white_border';
  const hasActiveStoreFrame =
    !isUserFrameOff && isExpirableStoreFrameId(activeEquippedFrameId);
  const canRestoreAdminSeatFrame =
    currentUser.role === 'admin' && hasActiveStoreFrame;

  const isUserThemeOff = isThemeDisabled(currentUser.equippedTheme);
  const activeEquippedThemeId = isUserThemeOff
    ? DISABLED_THEME_ID
    : resolveActiveEquippedThemeId(
        currentUser.equippedTheme,
        currentUser.ownedThemes,
        nowMs,
        userScopeKey
      ) || DEFAULT_ROOM_THEME_ID;
  const hasActiveStoreTheme =
    !isUserThemeOff && isExpirableStoreThemeId(activeEquippedThemeId);

  const allFrames = Object.values(FRAME_DEFINITIONS);
  const allBubbles = Object.values(BUBBLE_DEFINITIONS);
  const filteredBubbles = filterBubblesByCategory(allBubbles, bubbleGroup);
  const allThemes = Object.values(ROOM_THEME_DEFINITIONS);
  const filteredFrames = allFrames.filter((f) => {
    if (frameGroup === 'all') return true;
    return f.storeGroup === frameGroup;
  });

  const themeSectionsToRender = buildRoomThemeSections(allThemes, themeGroup);

  const activePreviewTheme = getRoomThemeDefinition(previewThemeId);
  const previewThemeRemainingMs = isExpirableStoreThemeId(activePreviewTheme.id)
    ? getOwnedThemeRemainingMs(
        currentUser.ownedThemes,
        activePreviewTheme.id,
        nowMs,
        userScopeKey
      )
    : 0;
  const isThemePreviewEquipped =
    !isUserThemeOff &&
    (activePreviewTheme.id === DEFAULT_ROOM_THEME_ID
      ? !hasActiveStoreTheme
      : activeEquippedThemeId === activePreviewTheme.id &&
        previewThemeRemainingMs > 0);
  const isThemePreviewOwned =
    activePreviewTheme.id === DEFAULT_ROOM_THEME_ID
      ? true
      : previewThemeRemainingMs > 0;

  const fullScreenPreviewTheme = fullScreenPreviewThemeId
    ? getRoomThemeDefinition(fullScreenPreviewThemeId)
    : null;
  const fullScreenRemainingMs =
    fullScreenPreviewTheme && isExpirableStoreThemeId(fullScreenPreviewTheme.id)
      ? getOwnedThemeRemainingMs(
          currentUser.ownedThemes,
          fullScreenPreviewTheme.id,
          nowMs,
          userScopeKey
        )
      : 0;
  const isFullScreenThemeEquipped = Boolean(
    fullScreenPreviewTheme &&
      !isUserThemeOff &&
      (fullScreenPreviewTheme.id === DEFAULT_ROOM_THEME_ID
        ? !hasActiveStoreTheme
        : activeEquippedThemeId === fullScreenPreviewTheme.id &&
          fullScreenRemainingMs > 0)
  );
  const isFullScreenThemeOwned = Boolean(
    fullScreenPreviewTheme &&
      (fullScreenPreviewTheme.id === DEFAULT_ROOM_THEME_ID
        ? true
        : fullScreenRemainingMs > 0)
  );

  const activePreviewFrame =
    FRAME_DEFINITIONS[previewFrameId] ||
    FRAME_DEFINITIONS.anim_celestial_phoenix ||
    FRAME_DEFINITIONS.zodiac_leo;
  const previewRemainingMs = isExpirableStoreFrameId(activePreviewFrame.id)
    ? getOwnedFrameRemainingMs(
        currentUser.ownedFrames,
        activePreviewFrame.id,
        nowMs,
        userScopeKey
      )
    : 0;
  const isPreviewExclusiveSeat = activePreviewFrame.id === 'admin_golden_crown';
  const isPreviewEquipped =
    !isUserFrameOff &&
    (activePreviewFrame.id === 'white_border'
      ? !hasActiveStoreFrame
      : !isPreviewExclusiveSeat &&
        activeEquippedFrameId === activePreviewFrame.id &&
        previewRemainingMs > 0);
  const isPreviewOwned =
    activePreviewFrame.id === 'white_border' ? true : previewRemainingMs > 0;

  const equippedBubbleId = currentUser.equippedBubble || 'default_purple';
  const activePreviewBubble = getBubbleDefinition(previewBubbleId);
  const isBubblePreviewEquipped = equippedBubbleId === activePreviewBubble.id;
  const isBubblePreviewOwned = Boolean(
    currentUser.ownedBubbles?.includes(activePreviewBubble.id) ||
      activePreviewBubble.cost === 0
  );

  return (
    <div className="flex-1 overflow-y-auto px-3 pt-2 pb-24 space-y-3 select-none bg-[#1E1233]">
      {/* Top Bar Header matching Dark Purple Theme Store ("My Wallet") */}
      <div className="flex items-center justify-between pt-2 pb-1 px-1 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label="Back to rooms"
              className="min-w-[40px] min-h-[40px] rounded-full hover:bg-[#2E1E4A] flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h2 className="text-[20px] font-bold text-white tracking-tight truncate">
            My Wallet
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenWallet();
            }}
            className="min-h-[36px] px-2.5 rounded-xl bg-[#2E1E4A] hover:bg-[#3A275C] border border-[#FFD700]/35 flex items-center gap-1.5 text-xs font-bold text-white tabular-nums cursor-pointer transition-colors"
            title="Wallet Recharge"
          >
            <Coins className="w-3.5 h-3.5 text-[#FFD700]" />
            <span>{currentUser.coins.toLocaleString()}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenWallet();
            }}
            className="w-9 h-9 rounded-full hover:bg-[#2E1E4A] flex items-center justify-center text-white transition-colors cursor-pointer"
            title="Wallet Recharge & Packages"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenWallet();
            }}
            className="w-9 h-9 rounded-full hover:bg-[#2E1E4A] flex items-center justify-center text-white transition-colors cursor-pointer"
            title="Coins History"
          >
            <History className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              if (onOpenDailyLogin) onOpenDailyLogin();
            }}
            className="w-9 h-9 rounded-full hover:bg-[#2E1E4A] flex items-center justify-center text-white transition-colors cursor-pointer"
            title="Daily Bonus & Help"
          >
            <HelpCircle className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* Store Navigation Tabs with Gold Underline (#FFD700) */}
      <div className="w-full flex flex-nowrap items-center justify-around gap-2 border-b border-[#2E1E4A] pt-1">
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setTab('themes');
          }}
          className={`relative pb-2.5 px-1 text-center text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
            tab === 'themes' ? 'text-white font-bold' : 'text-[#B8A9D1] hover:text-white'
          }`}
        >
          <span>Chatroom Themes</span>
          {tab === 'themes' && (
            <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#FFD700] rounded-[2px]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            playSound('click');
            setTab('bubbles');
          }}
          className={`relative pb-2.5 px-1 text-center text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
            tab === 'bubbles' ? 'text-white font-bold' : 'text-[#B8A9D1] hover:text-white'
          }`}
        >
          <span>Sticker</span>
          {tab === 'bubbles' && (
            <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#FFD700] rounded-[2px]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            playSound('click');
            setTab('frames');
          }}
          className={`relative pb-2.5 px-1 text-center text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
            tab === 'frames' ? 'text-white font-bold' : 'text-[#B8A9D1] hover:text-white'
          }`}
        >
          <span>Frames</span>
          {tab === 'frames' && (
            <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#FFD700] rounded-[2px]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            playSound('click');
            setTab('profile');
          }}
          className={`relative pb-2.5 px-1 text-center text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
            tab === 'profile' ? 'text-white font-bold' : 'text-[#B8A9D1] hover:text-white'
          }`}
        >
          <span>Package</span>
          {tab === 'profile' && (
            <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#FFD700] rounded-[2px]" />
          )}
        </button>
      </div>

      {/* Chatroom Themes Tab */}
      {tab === 'themes' && onEquipTheme && onBuyTheme && (
        <div className="space-y-3">
          {/* Category Filter Row */}
          <div
            role="tablist"
            aria-label="Room theme categories"
            className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pb-0.5"
          >
            {ROOM_THEME_CATEGORIES.filter(
              (cat) => cat.id === 'all' || cat.id === 'festival' || cat.id === 'birthday' || cat.id === 'luxury'
            ).map((cat) => {
              const catCount = countRoomThemesForFilter(allThemes, cat.id);
              const isSelected = themeGroup === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    playSound('click');
                    setThemeGroup(cat.id);
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-[12px] font-bold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1 tabular-nums shrink-0 ${
                    isSelected
                      ? 'bg-[#2E1E4A] border-[#FFD700] text-white'
                      : 'bg-[#2E1E4A]/45 border-transparent text-[#B8A9D1] hover:text-white'
                  }`}
                >
                  <span>{cat.shortLabel}</span>
                  <span className={`text-[11px] ${isSelected ? 'text-[#FFD700]' : 'text-[#B8A9D1]/70'}`}>
                    ({catCount})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Room Stage Theme Switch */}
          <div className="rounded-2xl border border-[#432C6B]/60 bg-[#2E1E4A] px-3 py-2 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#1E1233] border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700] shrink-0">
                <Palette className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[13px] font-bold text-white block truncate leading-tight">
                  Room Stage Theme
                </span>
                <span
                  className={`text-[11px] block truncate leading-tight mt-0.5 ${
                    isUserThemeOff ? 'text-[#B8A9D1]' : 'text-emerald-300'
                  }`}
                >
                  {isUserThemeOff
                    ? 'OFF · Classic dark lounge'
                    : hasActiveStoreTheme
                      ? `ON · ${getRoomThemeDefinition(activeEquippedThemeId).name}`
                      : 'ON · Default Velvet Stage'}
                </span>
              </div>
            </div>

            <label
              className="min-h-[40px] min-w-[44px] flex items-center justify-end cursor-pointer shrink-0 select-none"
              title={!isUserThemeOff ? 'Room Stage Theme ON' : 'Room Stage Theme OFF'}
            >
              <input
                type="checkbox"
                aria-label="Toggle Room Stage Theme"
                checked={!isUserThemeOff}
                onChange={(e) => {
                  playSound('click');
                  onEquipTheme(e.target.checked ? 'enable_auto' : DISABLED_THEME_ID);
                }}
                className="sr-only peer"
              />
              <span className="relative inline-block w-[38px] h-[22px] rounded-[20px] bg-[#1E1233] peer-checked:bg-[#00d68f] transition-colors duration-200 border border-white/10 shadow-inner peer-focus-visible:ring-2 peer-focus-visible:ring-[#FFD700] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:w-[16px] after:h-[16px] after:bg-white after:rounded-full after:shadow-sm after:transition-transform after:duration-200 peer-checked:after:translate-x-[16px]" />
            </label>
          </div>

          {/* Organized Thematic Category Sections */}
          <div className="space-y-5">
            {themeSectionsToRender.map(({ category, items }) => (
              <section key={category.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-white flex items-center gap-1.5 truncate">
                      <span aria-hidden="true">{category.badge}</span>
                      <span>{category.label} Themes</span>
                      <span className="text-[11px] font-bold text-purple-300/70 tabular-nums">
                        · {items.length}
                      </span>
                    </h3>
                    <p className="text-[11px] text-purple-200/70 truncate mt-0.5">
                      {category.subtitle}
                    </p>
                  </div>

                  {themeGroup === 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setThemeGroup(category.id);
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-pink-200 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      Only {category.shortLabel}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {items.map((themeItem) => {
                    const remMs = isExpirableStoreThemeId(themeItem.id)
                      ? getOwnedThemeRemainingMs(
                          currentUser.ownedThemes,
                          themeItem.id,
                          nowMs,
                          userScopeKey
                        )
                      : 0;
                    const isCardEquipped =
                      !isUserThemeOff &&
                      (themeItem.id === DEFAULT_ROOM_THEME_ID
                        ? !hasActiveStoreTheme
                        : activeEquippedThemeId === themeItem.id && remMs > 0);
                    const isCardOwned =
                      themeItem.id === DEFAULT_ROOM_THEME_ID ? true : remMs > 0;

                    return (
                      <RenderRoomThemeCard
                        key={themeItem.id}
                        item={themeItem}
                        isEquipped={isCardEquipped}
                        isOwned={isCardOwned}
                        remainingMs={remMs}
                        isSelectedPreview={activePreviewTheme.id === themeItem.id}
                        onSelectPreview={setPreviewThemeId}
                        onOpenFullscreenPreview={(id) => {
                          setPreviewThemeId(id);
                          setFullScreenPreviewThemeId(id);
                        }}
                        onEquip={onEquipTheme}
                        onBuy={onBuyTheme}
                      />
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* Frames Tab */}
      {tab === 'frames' && (
        <div className="space-y-3.5">
          {/* User's Choice: Compact Master Avatar Frame Switch Bar */}
          <div className="h-[64px] rounded-2xl border border-purple-500/30 bg-[#120722] p-[12px] flex items-center justify-between gap-2.5 shadow-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarWithFrame user={currentUser} size="sm" className="shrink-0" />
              <div className="min-w-0">
                <span className="text-[12.5px] font-extrabold text-white block truncate leading-tight">
                  Avatar Frame Display
                </span>
                <span
                  className={`text-[10.5px] block truncate leading-tight mt-0.5 ${
                    isUserFrameOff ? 'text-[#8c84a6]' : 'text-[#00d68f]'
                  }`}
                >
                  {isUserFrameOff
                    ? currentUser.role === 'admin'
                      ? 'OFF · Store Frame Disabled'
                      : 'OFF · Classic avatar'
                    : 'ON · Shown on Seat & Chat'}
                </span>
              </div>
            </div>

            <label
              className="min-h-[44px] min-w-[44px] flex items-center justify-end cursor-pointer shrink-0 select-none"
              title={!isUserFrameOff ? 'Avatar Frame ON' : 'Avatar Frame OFF'}
            >
              <input
                type="checkbox"
                aria-label="Toggle Avatar Frame Display"
                checked={!isUserFrameOff}
                onChange={(e) => {
                  playSound('click');
                  onEquipFrame(e.target.checked ? 'enable_auto' : DISABLED_FRAME_ID);
                }}
                className="sr-only peer"
              />
              <span className="relative inline-block w-[38px] h-[22px] rounded-[20px] bg-[#2a1b45] peer-checked:bg-[#00d68f] transition-colors duration-200 border border-white/10 shadow-inner peer-focus-visible:ring-2 peer-focus-visible:ring-pink-400 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:w-[16px] after:h-[16px] after:bg-white after:rounded-full after:shadow-sm after:transition-transform after:duration-200 peer-checked:after:translate-x-[16px]" />
            </label>
          </div>

          {/* Live Avatar Try-On Stage */}
          <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-[#1b0b30] via-[#100520] to-[#090313] p-4 flex items-center gap-4 shadow-xl relative overflow-hidden">
            <div className="w-24 h-24 rounded-2xl bg-[#080311] bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:14px_14px] border border-white/10 flex items-center justify-center shrink-0">
              <AvatarWithFrame
                user={{
                  ...currentUser,
                  equippedFrame: activePreviewFrame.id,
                }}
                size="xl"
                ignoreFrameExpiry
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap mb-1">
                <span className="px-2 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/30 text-[10px] font-bold text-pink-200 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" />
                  Live Try-On
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/30 text-[10px] font-bold text-amber-200 flex items-center gap-1 tabular-nums">
                  <Clock className="w-2.5 h-2.5" />
                  {previewRemainingMs > 0
                    ? `${formatFrameRemainingTime(previewRemainingMs)} left`
                    : activePreviewFrame.durationLabel}
                </span>
              </div>

              <h4 className="text-sm font-black text-white truncate">
                {activePreviewFrame.name}
              </h4>
              <p className="text-[11px] text-purple-200/75 line-clamp-2 mt-0.5 leading-snug">
                {activePreviewFrame.description}
              </p>

              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                {isPreviewExclusiveSeat ? (
                  canRestoreAdminSeatFrame ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onEquipFrame('white_border');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                    >
                      Use Seat #1 Crown Frame
                    </button>
                  ) : (
                    <span className="px-3 py-1 rounded-xl text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 whitespace-nowrap">
                      Attached to Room Seat #1
                    </span>
                  )
                ) : isPreviewEquipped ? (
                  <>
                    <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center gap-1 tabular-nums whitespace-nowrap">
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {previewRemainingMs > 0
                          ? `Enabled • ${formatFrameRemainingTime(previewRemainingMs)}`
                          : 'Enabled'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onEquipFrame(DISABLED_FRAME_ID);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Disable</span>
                    </button>
                  </>
                ) : isPreviewOwned ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquipFrame(activePreviewFrame.id);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                  >
                    {activePreviewFrame.id === 'white_border' ? 'Enable Default' : 'Enable Frame'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('win');
                      onBuyFrame(activePreviewFrame.id, activePreviewFrame.cost);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                  >
                    <Coins className="w-3.5 h-3.5 fill-black/80" />
                    <span>Buy 24h • {activePreviewFrame.cost} Coins</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-amber-200/80 px-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              All Store frames are valid for 24 Hours only (non-permanent). Enable or Disable your frame anytime.
            </span>
          </p>

          {/* Specific Frame Collection Sub-Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pb-0.5">
            {FRAME_FILTER_TABS.map((filterTab) => (
              <button
                key={filterTab.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setFrameGroup(filterTab.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-all cursor-pointer whitespace-nowrap ${
                  frameGroup === filterTab.id
                    ? 'bg-purple-600/40 border-pink-400 text-white shadow-sm'
                    : 'bg-white/5 border-white/10 text-purple-300/75 hover:text-white'
                }`}
              >
                {filterTab.label}
              </button>
            ))}
          </div>

          {/* 2-Column Specific Frame Grid */}
          <div className="grid grid-cols-2 gap-3">
            {filteredFrames.map((frame) => {
              const remMs = isExpirableStoreFrameId(frame.id)
                ? getOwnedFrameRemainingMs(
                    currentUser.ownedFrames,
                    frame.id,
                    nowMs,
                    userScopeKey
                  )
                : 0;
              const isCardEquipped =
                !isUserFrameOff &&
                (frame.id === 'white_border'
                  ? !hasActiveStoreFrame
                  : frame.id !== 'admin_golden_crown' &&
                    activeEquippedFrameId === frame.id &&
                    remMs > 0);
              const isCardOwned =
                frame.id === 'white_border' ? true : remMs > 0;

              return (
                <RenderFrameCard
                  key={frame.id}
                  item={frame}
                  isEquipped={isCardEquipped}
                  isOwned={isCardOwned}
                  remainingMs={remMs}
                  canRestoreAdminSeatFrame={canRestoreAdminSeatFrame}
                  isSelectedPreview={activePreviewFrame.id === frame.id}
                  onSelectPreview={setPreviewFrameId}
                  onEquip={onEquipFrame}
                  onBuy={onBuyFrame}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Package, Wallet & Mini-Profile Tab */}
      {tab === 'profile' && (
        <div className="space-y-3.5">
          {/* Wallet Balance + Recharge CTA */}
          <div className="p-3.5 rounded-2xl bg-[#2E1E4A] border border-[#FFD700]/35 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#1E1233] border border-[#FFD700]/40 flex items-center justify-center text-[#FFD700]">
                <WheatCoinIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-[#B8A9D1] font-semibold block">
                  Available Balance
                </span>
                <span className="text-lg font-extrabold text-white tabular-nums">
                  {currentUser.coins.toLocaleString()} Coins
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onOpenWallet();
              }}
              className="px-4 py-2 rounded-[10px] bg-gradient-to-r from-[#FFD700] to-[#FF9F43] text-[#1E1233] font-extrabold text-xs shadow cursor-pointer active:scale-95 transition-transform"
            >
              Recharge +
            </button>
          </div>

          {onOpenDailyLogin && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onOpenDailyLogin();
              }}
              className="w-full p-3 rounded-2xl bg-[#2E1E4A] hover:bg-[#3A275C] border border-[#432C6B]/60 flex items-center justify-between text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#1E1233] flex items-center justify-center text-[#FFD700] shrink-0">
                  <Gift className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-bold text-white block truncate">
                    Daily Bonus Rewards
                  </span>
                  <span className="text-xs text-[#B8A9D1] block truncate">
                    Day {currentUser.loginStreak || 1} · Claim free coins daily
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-lg bg-[#FFD700]/20 text-[#FFD700] font-bold text-xs shrink-0">
                Claim
              </span>
            </button>
          )}

          {/* Mini-Profile & Equipped Items Card */}
          <div className="rounded-2xl border border-[#432C6B]/60 bg-[#2E1E4A] p-4 text-center space-y-3.5">
            <div className="text-xs font-bold text-[#FFD700] inline-flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" />
              <span>Mini-Profile Preview</span>
            </div>

            <div className="flex flex-col items-center justify-center pt-1">
              <AvatarWithFrame user={currentUser} size="xl" />
              <DisplayName
                as="h3"
                name={currentUser.displayName}
                className="text-base text-white mt-2.5"
              />
              <span className="text-xs text-[#B8A9D1] mt-0.5 tabular-nums">
                Level {currentUser.level || 1} · {currentUser.role?.toUpperCase() || 'USER'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#1E1233] flex items-center justify-around text-xs">
              <div>
                <span className="text-[10px] text-[#B8A9D1] block font-semibold">Frames</span>
                <span className="text-sm font-bold text-white tabular-nums">{currentUser.ownedFrames?.length || 1}</span>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div>
                <span className="text-[10px] text-[#B8A9D1] block font-semibold">Bubbles</span>
                <span className="text-sm font-bold text-white tabular-nums">{currentUser.ownedBubbles?.length || 1}</span>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div>
                <span className="text-[10px] text-[#B8A9D1] block font-semibold">Themes</span>
                <span className="text-sm font-bold text-white tabular-nums">{currentUser.ownedThemes?.length || 0}</span>
              </div>
            </div>

            <div className="text-left pt-1">
              <span className="text-xs font-semibold text-[#B8A9D1] block mb-2">Equipped Chat Bubble in Room:</span>
              <UserStyledBubbleBox bubbleId={currentUser.equippedBubble} variant="room">
                <span>Hello room! Let&apos;s vibe ✨</span>
              </UserStyledBubbleBox>
            </div>
          </div>
        </div>
      )}

      {/* Chat Bubbles Tab (Dark Luxury Store Matching App Design) */}
      {tab === 'bubbles' && (
        <div className="space-y-3.5">
          {/* Top Sticky Horizontal Category Filter Bar */}
          <div
            role="tablist"
            aria-label="Chat bubble categories"
            className="sticky top-0 z-20 -mx-3.5 px-3.5 py-2 bg-[#0a0214]/95 backdrop-blur-md border-b border-purple-500/20 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {BUBBLE_CATEGORY_TABS.map((cat) => {
              const catCount = countBubblesForFilter(allBubbles, cat.id);
              const isSelected = bubbleGroup === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    playSound('click');
                    setBubbleGroup(cat.id);
                  }}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold shrink-0 border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 tabular-nums ${
                    isSelected
                      ? 'bg-pink-600/40 border-pink-400 text-white shadow-sm'
                      : 'bg-white/5 border-white/10 text-purple-300/75 hover:text-white'
                  }`}
                >
                  <span aria-hidden="true">{cat.badge}</span>
                  <span>{cat.label}</span>
                  <span className={`text-[10px] ${isSelected ? 'text-pink-200' : 'text-purple-300/60'}`}>
                    ({catCount})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live Bubble Try-On Stage */}
          <div className="rounded-2xl border border-pink-500/30 bg-gradient-to-br from-[#1d0b33] via-[#110622] to-[#090313] p-3.5 space-y-2.5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 text-[11px] font-bold flex-wrap">
                  <span className="text-pink-200 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    Live Try-On
                  </span>
                  {activePreviewBubble.tag && (
                    <>
                      <span aria-hidden="true" className="text-white/30">·</span>
                      <span className="text-amber-300">{activePreviewBubble.tag}</span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span className="text-purple-200/80 tabular-nums">
                    {activePreviewBubble.durationLabel || '1d'}
                  </span>
                </div>
                <h4 className="text-sm font-black text-white truncate">
                  {activePreviewBubble.name}
                </h4>
              </div>

              <div className="shrink-0 flex items-center gap-1.5">
                {isBubblePreviewEquipped ? (
                  <>
                    <span className="min-h-[40px] px-3 rounded-xl text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1 whitespace-nowrap">
                      <Check className="w-3.5 h-3.5" />
                      <span>Equipped</span>
                    </span>
                    {activePreviewBubble.id !== 'default_purple' && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onEquipBubble('default_purple');
                        }}
                        className="min-h-[40px] px-2.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                      >
                        Reset
                      </button>
                    )}
                  </>
                ) : isBubblePreviewOwned ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquipBubble(activePreviewBubble.id);
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                  >
                    {activePreviewBubble.id === 'default_purple' ? 'Use Default' : 'Equip Now'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('win');
                      onBuyBubble(activePreviewBubble.id, activePreviewBubble.cost);
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform tabular-nums whitespace-nowrap"
                  >
                    <Coins className="w-3.5 h-3.5 fill-black/80" />
                    <span>Buy · {activePreviewBubble.cost}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#080311] bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:14px_14px] border border-white/10 p-3 flex items-start gap-2.5">
              <AvatarWithFrame user={currentUser} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-1">
                  <DisplayName
                    name={currentUser.displayName}
                    className={`text-xs ${
                      activePreviewBubble.nameColor || 'text-pink-300'
                    }`}
                  />
                  <span className="text-[10px] font-bold text-purple-300/80 tabular-nums">
                    · Lv.{currentUser.level || 1}
                  </span>
                </div>
                <UserStyledBubbleBox
                  bubbleId={activePreviewBubble.id}
                  variant="room"
                  className="inline-block text-xs max-w-full"
                >
                  <span>Hello room! Let&apos;s vibe ✨</span>
                </UserStyledBubbleBox>
              </div>
            </div>
          </div>

          {/* 2-Column Grid of Chat Bubbles Matching Frames & Room Themes */}
          <div className="grid grid-cols-2 gap-3">
            {filteredBubbles.map((bubble) => (
              <RenderStoreBubbleCard
                key={bubble.id}
                item={bubble}
                isEquipped={equippedBubbleId === bubble.id}
                isOwned={Boolean(
                  currentUser.ownedBubbles?.includes(bubble.id) || bubble.cost === 0
                )}
                isSelectedPreview={activePreviewBubble.id === bubble.id}
                onSelectPreview={setPreviewBubbleId}
                onEquip={onEquipBubble}
                onBuy={onBuyBubble}
              />
            ))}
          </div>
        </div>
      )}
      {/* Full-Screen Room Theme Background Effect Preview Overlay */}
      {onEquipTheme && onBuyTheme && (
        <RoomThemePreviewOverlay
          theme={fullScreenPreviewTheme}
          currentUser={currentUser}
          isEquipped={isFullScreenThemeEquipped}
          isOwned={isFullScreenThemeOwned}
          remainingMs={fullScreenRemainingMs}
          onClose={() => setFullScreenPreviewThemeId(null)}
          onEquip={onEquipTheme}
          onBuy={onBuyTheme}
        />
      )}
    </div>
  );
};

