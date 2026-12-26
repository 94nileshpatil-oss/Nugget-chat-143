import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Crown, Check, Coins, Clock, MessageSquare, Eye, EyeOff, Palette, Maximize2 } from 'lucide-react';
import { User } from '../types';
import {
  DISABLED_FRAME_ID,
  FRAME_DEFINITIONS,
  FrameItemDefinition,
  formatFrameRemainingTime,
  getOwnedFrameRemainingMs,
  isExpirableStoreFrameId,
  isFrameDisabled,
  resolveActiveEquippedFrameId,
} from '../lib/frameAssets';
import {
  BUBBLE_CATEGORY_TABS,
  BUBBLE_DEFINITIONS,
  BubbleCategoryFilter,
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
  resolveActiveEquippedThemeId,
  ROOM_THEME_CATEGORIES,
  ROOM_THEME_DEFINITIONS,
  RoomThemeCategoryFilter,
} from '../lib/roomThemeAssets';
import { RoomThemeBirthdayDecor } from './RoomThemeBirthdayDecor';
import { playSound } from '../lib/sounds';
import { AvatarWithFrame } from './AvatarWithFrame';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { RoomThemePreviewOverlay } from './RoomThemePreviewOverlay';
import { BubblePreviewOverlay } from './BubblePreviewOverlay';

interface FrameStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  initialSection?: 'frames' | 'bubbles' | 'themes';
  onEquipFrame: (frameId: string) => void;
  onBuyFrame: (frameId: string, cost: number) => void;
  onEquipBubble?: (bubbleId: string) => void;
  onBuyBubble?: (bubbleId: string, cost: number) => void;
  onEquipTheme?: (themeId: string) => void;
  onBuyTheme?: (themeId: string, cost: number) => void;
}

type ModalFilterGroup = 'all' | 'birthday' | 'animated' | 'zodiac' | 'vip' | 'treasure';

const MODAL_FILTER_TABS: { id: ModalFilterGroup; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'birthday', label: 'Birthday 🎂' },
  { id: 'animated', label: 'Animated (8)' },
  { id: 'zodiac', label: 'Zodiac (12)' },
  { id: 'vip', label: 'VIP & Neon' },
  { id: 'treasure', label: 'Treasure' },
];

interface RenderModalFrameCardProps {
  item: FrameItemDefinition;
  isEquipped: boolean;
  isOwned: boolean;
  remainingMs: number;
  canRestoreAdminSeatFrame: boolean;
  onEquip: (id: string) => void;
  onBuy: (id: string, cost: number) => void;
}

const RenderModalFrameCard = React.memo<RenderModalFrameCardProps>(({
  item,
  isEquipped,
  isOwned,
  remainingMs,
  canRestoreAdminSeatFrame,
  onEquip,
  onBuy,
}) => {
  const isExclusiveSeat = item.id === 'admin_golden_crown';
  const remainingLabel =
    remainingMs > 0 ? `${formatFrameRemainingTime(remainingMs)} left` : item.durationLabel;

  return (
    <div
      className={`p-3 rounded-2xl border flex flex-col items-center justify-between transition-all ${
        isEquipped
          ? 'bg-[#1a0b2e] border-pink-400 shadow-md'
          : 'bg-[#0e061b] border-purple-500/20'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-1 mb-1">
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
          className={`text-[9px] flex items-center gap-0.5 shrink-0 tabular-nums ${
            remainingMs > 0 ? 'text-emerald-300 font-bold' : 'text-purple-300/70'
          }`}
        >
          <Clock className="w-2.5 h-2.5" />
          {remainingLabel}
        </span>
      </div>

      <div className="w-full h-24 rounded-xl bg-[#090412] bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:14px_14px] flex items-center justify-center my-1 border border-white/5">
        <AvatarWithFrame
          user={{
            id: `modal-card-${item.id}`,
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

      <div className="w-full text-center mt-1 mb-2">
        <span className="text-xs font-extrabold text-white block truncate">
          {item.name}
        </span>
        <span className="text-[10px] text-purple-300/70 block truncate mt-0.5">
          {item.description}
        </span>
      </div>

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
          className="w-full py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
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
          className="w-full py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow flex items-center justify-center gap-1 cursor-pointer"
        >
          <Coins className="w-3.5 h-3.5 fill-black/80" />
          <span>{item.cost} • 24h</span>
        </button>
      )}
    </div>
  );
});
RenderModalFrameCard.displayName = 'RenderModalFrameCard';

type ModalThemeFilter = RoomThemeCategoryFilter;
const MODAL_MINI_SEATS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const FrameStoreModal: React.FC<FrameStoreModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  initialSection = 'frames',
  onEquipFrame,
  onBuyFrame,
  onEquipBubble,
  onBuyBubble,
  onEquipTheme,
  onBuyTheme,
}) => {
  const [section, setSection] = useState<'frames' | 'bubbles' | 'themes'>(initialSection);
  const [filterGroup, setFilterGroup] = useState<ModalFilterGroup>('all');
  const [themeFilter, setThemeFilter] = useState<ModalThemeFilter>('all');
  const [bubbleFilter, setBubbleFilter] = useState<BubbleCategoryFilter>('all');
  const [selectedBubbleId, setSelectedBubbleId] = useState<string>(
    () => currentUser.equippedBubble || 'amethyst_crystal'
  );
  const [previewOverlayBubbleId, setPreviewOverlayBubbleId] = useState<string | null>(null);
  const [fullScreenPreviewThemeId, setFullScreenPreviewThemeId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isOpen) {
      setPreviewOverlayBubbleId(null);
      return;
    }
    setSection(initialSection);
    setSelectedBubbleId(currentUser.equippedBubble || 'amethyst_crystal');
    setPreviewOverlayBubbleId(null);
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [isOpen, initialSection, currentUser.equippedBubble]);

  if (!isOpen) return null;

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

  const filteredFrames = Object.values(FRAME_DEFINITIONS).filter((f) => {
    if (filterGroup === 'all') return true;
    return f.storeGroup === filterGroup;
  });

  const allThemes = Object.values(ROOM_THEME_DEFINITIONS);
  const themeSectionsToRender = buildRoomThemeSections(allThemes, themeFilter);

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

  const allBubbles = Object.values(BUBBLE_DEFINITIONS);
  const filteredBubbles = filterBubblesByCategory(allBubbles, bubbleFilter);
  const equippedBubbleId = currentUser.equippedBubble || 'default_purple';
  const activeSelectedBubble = getBubbleDefinition(selectedBubbleId);
  const overlayPreviewBubble = previewOverlayBubbleId
    ? getBubbleDefinition(previewOverlayBubbleId)
    : null;
  const isOverlayBubbleEquipped = Boolean(
    overlayPreviewBubble && equippedBubbleId === overlayPreviewBubble.id
  );
  const isOverlayBubbleOwned = Boolean(
    overlayPreviewBubble &&
      (currentUser.ownedBubbles?.includes(overlayPreviewBubble.id) ||
        overlayPreviewBubble.cost === 0)
  );

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 select-none"
      >
        <motion.div
          initial={{ y: 200, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 200, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md h-[82vh] rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#220d3b] to-[#0a0214] border-t-2 sm:border-2 border-purple-500/40 p-4 shadow-2xl flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-purple-500/20">
            <div className="flex items-center gap-2">
              {section === 'themes' ? (
                <Palette className="w-5 h-5 text-pink-400" />
              ) : (
                <Crown className="w-5 h-5 text-pink-400" />
              )}
              <div>
                <h3 className="text-sm font-black text-white">
                  {section === 'themes'
                    ? 'Room Theme Store (24h)'
                    : 'Room Style & Frame Store'}
                </h3>
                <span className="text-[10px] text-yellow-300 font-mono font-bold tabular-nums">
                  Balance: {currentUser.coins} Coins
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              aria-label="Close Store"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section Switcher (Themes | Frames | Chat Bubbles) */}
          {(onEquipTheme || (onEquipBubble && onBuyBubble)) && (
            <div
              className={`grid gap-1.5 pt-2.5 shrink-0 ${
                onEquipTheme && onEquipBubble && onBuyBubble ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {onEquipTheme && onBuyTheme && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSection('themes');
                  }}
                  className={`min-h-[40px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer whitespace-nowrap ${
                    section === 'themes'
                      ? 'bg-pink-600 border-pink-400 text-white shadow'
                      : 'bg-white/5 border-white/10 text-purple-200/80 hover:text-white'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 shrink-0" />
                  <span>Themes 🎂</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setSection('frames');
                }}
                className={`min-h-[40px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer whitespace-nowrap ${
                  section === 'frames'
                    ? 'bg-pink-600 border-pink-400 text-white shadow'
                    : 'bg-white/5 border-white/10 text-purple-200/80 hover:text-white'
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Frames</span>
              </button>
              {onEquipBubble && onBuyBubble && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSection('bubbles');
                  }}
                  className={`min-h-[40px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer whitespace-nowrap ${
                    section === 'bubbles'
                      ? 'bg-pink-600 border-pink-400 text-white shadow'
                      : 'bg-white/5 border-white/10 text-purple-200/80 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Bubbles</span>
                </button>
              )}
            </div>
          )}

          {section === 'themes' && onEquipTheme && onBuyTheme ? (
            <>
              {/* Top Horizontal Category Filter Bar (All / Birthday / Luxury / Animated / Festival) */}
              <div
                role="tablist"
                aria-label="Room theme categories"
                className="flex items-center gap-2 pt-2.5 pb-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0"
              >
                {ROOM_THEME_CATEGORIES.map((cat) => {
                  const catCount = countRoomThemesForFilter(allThemes, cat.id);
                  const isSelected = themeFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        playSound('click');
                        setThemeFilter(cat.id);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1 tabular-nums ${
                        isSelected
                          ? 'bg-pink-600 border-pink-400 text-white'
                          : 'bg-white/5 border-white/10 text-purple-300/75 hover:text-white'
                      }`}
                    >
                      <span aria-hidden="true">{cat.badge}</span>
                      <span>{cat.shortLabel}</span>
                      <span className="text-[10px] opacity-80">({catCount})</span>
                    </button>
                  );
                })}
              </div>

              {/* Master Room Theme Toggle */}
              <div className="mt-2 p-2.5 rounded-2xl bg-[#120722] border border-purple-500/30 flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <span className="text-xs font-extrabold text-white block truncate">
                    Room Stage Theme
                  </span>
                  <span
                    className={`text-[10px] block truncate ${
                      isUserThemeOff ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {isUserThemeOff
                      ? 'Disabled (Default Lounge)'
                      : hasActiveStoreTheme
                        ? `${getRoomThemeDefinition(activeEquippedThemeId).name} Active`
                        : 'Default Velvet Stage'}
                  </span>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/50 border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquipTheme('enable_auto');
                    }}
                    className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      !isUserThemeOff
                        ? 'bg-emerald-500 text-black shadow-sm'
                        : 'text-purple-200 hover:text-white'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Enable</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquipTheme(DISABLED_THEME_ID);
                    }}
                    className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      isUserThemeOff
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-purple-200 hover:text-white'
                    }`}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>Disable</span>
                  </button>
                </div>
              </div>

              {/* Organized Category Sections & 2-Column Room Theme Grid */}
              <div className="flex-1 overflow-y-auto pt-2.5 pb-1 space-y-4">
                <p className="text-[10px] text-amber-200/80 px-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>Special Birthday, Festival &amp; Luxury themes expire strictly in 24 Hours.</span>
                </p>

                {themeSectionsToRender.map(({ category, items }) => (
                  <div key={category.id} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <h4 className="text-xs font-black text-white flex items-center gap-1.5 truncate">
                        <span aria-hidden="true">{category.badge}</span>
                        <span>{category.label}</span>
                        <span className="text-[10px] text-purple-300/70 font-bold tabular-nums">
                          · {items.length}
                        </span>
                      </h4>
                      {themeFilter === 'all' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setThemeFilter(category.id);
                          }}
                          className="text-[10px] font-bold text-pink-300 hover:text-pink-200 cursor-pointer whitespace-nowrap"
                        >
                          Filter
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pb-2">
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
                        const remLabel =
                          remMs > 0
                            ? `${formatThemeRemainingTime(remMs)} left`
                            : themeItem.durationLabel;

                        return (
                          <div
                            key={themeItem.id}
                            className={`p-2.5 rounded-2xl border flex flex-col justify-between transition-all ${
                              isCardEquipped
                                ? 'bg-[#1a0b2e] border-pink-400 shadow-md'
                                : 'bg-[#0e061b] border-purple-500/20'
                            }`}
                          >
                            <div className="w-full flex items-center justify-between gap-1 mb-1">
                              {themeItem.tag ? (
                                <span className="px-1.5 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/30 text-[9px] font-bold text-pink-200 truncate">
                                  {themeItem.badge ? `${themeItem.badge} ` : ''}
                                  {themeItem.tag}
                                </span>
                              ) : (
                                <span />
                              )}
                              <span
                                className={`text-[9px] flex items-center gap-0.5 shrink-0 tabular-nums ${
                                  remMs > 0 ? 'text-emerald-300 font-bold' : 'text-purple-300/70'
                                }`}
                              >
                                <Clock className="w-2.5 h-2.5" />
                                {remLabel}
                              </span>
                            </div>

                            <div
                              className="w-full h-28 rounded-xl relative overflow-hidden border border-white/10 my-1"
                              style={{ backgroundImage: themeItem.fallbackGradient }}
                            >
                              {themeItem.imageUrl && (
                                <img
                                  src={themeItem.imageUrl}
                                  alt={themeItem.name}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-center"
                                />
                              )}
                              <RoomThemeBirthdayDecor theme={themeItem} variant="card" />
                              <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/20 to-black/75" />
                              <div className="absolute inset-x-1.5 top-2.5 grid grid-cols-4 gap-1 pointer-events-none">
                                {MODAL_MINI_SEATS.map((slotId) => (
                                  <div
                                    key={slotId}
                                    className={`aspect-square rounded-full border ${
                                      slotId === 1
                                        ? 'border-amber-300/80 bg-amber-400/25'
                                        : 'border-white/30 bg-black/35'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>

                            <div className="w-full text-left mt-1 mb-2">
                              <span className="text-xs font-extrabold text-white block truncate">
                                {themeItem.name}
                              </span>
                              <span className="text-[10px] text-purple-300/70 line-clamp-2 mt-0.5 leading-snug">
                                {themeItem.description}
                              </span>
                            </div>

                            <div className="w-full space-y-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  playSound('click');
                                  setFullScreenPreviewThemeId(themeItem.id);
                                }}
                                className="w-full min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-purple-100 hover:text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                              >
                                <Maximize2 className="w-3 h-3 shrink-0" />
                                <span>Preview</span>
                              </button>

                              {isCardEquipped ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSound('click');
                                    onEquipTheme(DISABLED_THEME_ID);
                                  }}
                                  className="w-full min-h-[40px] px-2 rounded-xl text-[10px] font-bold bg-emerald-500/20 hover:bg-rose-500/25 text-emerald-200 hover:text-rose-200 border border-emerald-400/40 hover:border-rose-400/45 flex items-center justify-between gap-1 tabular-nums cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                                >
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <Check className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      {remMs > 0 ? formatThemeRemainingTime(remMs) : 'Active'}
                                    </span>
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-md bg-rose-500/30 text-rose-200 text-[9px] font-extrabold shrink-0">
                                    Disable
                                  </span>
                                </button>
                              ) : isCardOwned ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSound('click');
                                    onEquipTheme(themeItem.id);
                                  }}
                                  className="w-full min-h-[40px] rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
                                >
                                  {themeItem.id === DEFAULT_ROOM_THEME_ID
                                    ? 'Use Default'
                                    : 'Apply (24h)'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSound('win');
                                    onBuyTheme(themeItem.id, themeItem.cost);
                                  }}
                                  className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow flex items-center justify-center gap-1 cursor-pointer tabular-nums"
                                >
                                  <Coins className="w-3.5 h-3.5 fill-black/80" />
                                  <span>{themeItem.cost} · 24h</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : section === 'frames' ? (
            <>
              {/* User's Choice: Avatar Frame Enable / Disable Bar */}
              <div className="mt-2.5 p-2.5 rounded-2xl bg-[#120722] border border-purple-500/30 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarWithFrame user={currentUser} size="sm" className="shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-extrabold text-white block truncate">
                      Avatar Frame
                    </span>
                    <span
                      className={`text-[10px] block truncate ${
                        isUserFrameOff ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      {isUserFrameOff
                        ? currentUser.role === 'admin'
                          ? 'Store Frame Off · Seat #1 Crown Active'
                          : 'Disabled (Off)'
                        : 'Enabled (On)'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/50 border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquipFrame('enable_auto');
                    }}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      !isUserFrameOff
                        ? 'bg-emerald-500 text-black shadow-sm'
                        : 'text-purple-200 hover:text-white'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Enable</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquipFrame(DISABLED_FRAME_ID);
                    }}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      isUserFrameOff
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-purple-200 hover:text-white'
                    }`}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>Disable</span>
                  </button>
                </div>
              </div>

              {/* Collection Filter Pills */}
              <div className="flex items-center gap-2 py-2.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0">
                {MODAL_FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setFilterGroup(tab.id);
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 border transition-all cursor-pointer whitespace-nowrap ${
                      filterGroup === tab.id
                        ? 'bg-pink-600 border-pink-400 text-white'
                        : 'bg-white/5 border-white/10 text-purple-300/75 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 2-Column Frame Grid */}
              <div className="flex-1 overflow-y-auto py-1">
                <p className="text-[10px] text-amber-200/80 pb-2 px-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>All Store frames expire in 24 Hours. Enable or Disable anytime.</span>
                </p>
                <div className="grid grid-cols-2 gap-3 pb-4">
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
                      <RenderModalFrameCard
                        key={frame.id}
                        item={frame}
                        isEquipped={isCardEquipped}
                        isOwned={isCardOwned}
                        remainingMs={remMs}
                        canRestoreAdminSeatFrame={canRestoreAdminSeatFrame}
                        onEquip={onEquipFrame}
                        onBuy={onBuyFrame}
                      />
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Top Horizontal Category Filter Bar for Chat Bubbles */}
              <div
                role="tablist"
                aria-label="Chat bubble categories"
                className="flex items-center gap-2 pt-2.5 pb-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0"
              >
                {BUBBLE_CATEGORY_TABS.map((cat) => {
                  const catCount = countBubblesForFilter(allBubbles, cat.id);
                  const isSelected = bubbleFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        playSound('click');
                        setBubbleFilter(cat.id);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1 tabular-nums ${
                        isSelected
                          ? 'bg-pink-600 border-pink-400 text-white'
                          : 'bg-white/5 border-white/10 text-purple-300/75 hover:text-white'
                      }`}
                    >
                      <span aria-hidden="true">{cat.badge}</span>
                      <span>{cat.shortLabel}</span>
                      <span className="text-[10px] opacity-80">({catCount})</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Bubble Quick Preview Bar */}
              <div className="mt-2 p-2.5 rounded-2xl bg-[#120722] border border-purple-500/30 flex items-center justify-between gap-2.5 shrink-0">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-semibold text-purple-300/75 block truncate">
                    Selected Bubble
                  </span>
                  <span className="text-xs font-extrabold text-white block truncate">
                    {activeSelectedBubble.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setPreviewOverlayBubbleId(activeSelectedBubble.id);
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0 shadow"
                >
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Preview</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-2.5">
                <div className="grid grid-cols-2 gap-3 pb-2">
                  {filteredBubbles.map((bubble) => {
                    const isEquipped = equippedBubbleId === bubble.id;
                    const isSelectedCard = activeSelectedBubble.id === bubble.id;
                    const isOwned = Boolean(
                      currentUser.ownedBubbles?.includes(bubble.id) || bubble.cost === 0
                    );
                    const isDefaultBubble = bubble.id === 'default_purple';
                    const durationBadgeText =
                      bubble.durationLabel === '0d' ? '1d' : bubble.durationLabel || '1d';

                    return (
                      <div
                        key={bubble.id}
                        onClick={() => {
                          playSound('click');
                          setSelectedBubbleId(bubble.id);
                        }}
                        className={`p-3 rounded-2xl border flex flex-col justify-between transition-all select-none cursor-pointer overflow-hidden ${
                          isSelectedCard
                            ? 'bg-[#1a0b2e] border-pink-400 shadow-[0_0_16px_rgba(236,72,153,0.28)]'
                            : isEquipped
                              ? 'bg-[#170929] border-amber-400/75 shadow-md'
                              : 'bg-[#0e061b] border-purple-500/20 hover:border-purple-400/45'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between gap-1 mb-1.5">
                          {bubble.tag ? (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold truncate border ${
                                bubble.storeGroup === 'vip'
                                  ? 'bg-amber-500/20 border-amber-400/35 text-amber-200'
                                  : bubble.isAnimated
                                    ? 'bg-pink-500/20 border-pink-400/35 text-pink-200'
                                    : 'bg-purple-500/20 border-purple-400/30 text-purple-200'
                              }`}
                            >
                              {bubble.tag}
                            </span>
                          ) : (
                            <span />
                          )}

                          <span className="text-[9px] font-medium flex items-center gap-0.5 shrink-0 tabular-nums text-purple-300/75">
                            <Clock className="w-2.5 h-2.5" />
                            {durationBadgeText}
                          </span>
                        </div>

                        <div className="w-full min-h-[92px] rounded-xl bg-[#090412] bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:14px_14px] border border-white/5 px-4 py-4 flex items-center justify-center overflow-visible">
                          <UserStyledBubbleBox
                            bubbleId={bubble.id}
                            variant="room"
                            className="max-w-full"
                          >
                            <span className="text-xs font-bold tracking-tight whitespace-nowrap">
                              Hello! ✨
                            </span>
                          </UserStyledBubbleBox>
                        </div>

                        <div className="w-full text-left mt-2 mb-2 px-0.5">
                          <span className="text-xs font-extrabold text-white block truncate">
                            {bubble.name}
                          </span>
                          <span className="text-[10px] text-purple-300/65 line-clamp-2 leading-snug mt-0.5 min-h-[26px]">
                            {bubble.description}
                          </span>
                        </div>

                        <div className="w-full space-y-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setSelectedBubbleId(bubble.id);
                              setPreviewOverlayBubbleId(bubble.id);
                            }}
                            className="w-full min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-purple-100 hover:text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                          >
                            <Maximize2 className="w-3 h-3 shrink-0" />
                            <span>Preview</span>
                          </button>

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
                                  onEquipBubble?.('default_purple');
                                }}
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
                                onEquipBubble?.(bubble.id);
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
                                onBuyBubble?.(bubble.id, bubble.cost);
                              }}
                              className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform tabular-nums whitespace-nowrap"
                            >
                              <Coins className="w-3.5 h-3.5 fill-black/80" />
                              <span>
                                {bubble.cost} · {durationBadgeText}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </motion.div>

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

        {onEquipBubble && onBuyBubble && (
          <BubblePreviewOverlay
            bubble={overlayPreviewBubble}
            currentUser={currentUser}
            isEquipped={isOverlayBubbleEquipped}
            isOwned={isOverlayBubbleOwned}
            onClose={() => setPreviewOverlayBubbleId(null)}
            onEquip={onEquipBubble}
            onBuy={onBuyBubble}
          />
        )}
      </div>
    </AnimatePresence>
  );
};

