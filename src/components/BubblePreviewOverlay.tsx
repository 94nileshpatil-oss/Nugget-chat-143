import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  MessageSquare,
  Sparkles,
  X,
} from 'lucide-react';
import { User } from '../types';
import { BubbleItemDefinition } from '../lib/bubbleAssets';
import { AvatarWithFrame } from './AvatarWithFrame';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { WheatCoinIcon } from './BubbleCornerOrnaments';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

interface BubblePreviewOverlayProps {
  bubble: BubbleItemDefinition | null;
  currentUser: User;
  isEquipped: boolean;
  isOwned: boolean;
  onClose: () => void;
  onEquip: (bubbleId: string) => void;
  onBuy: (bubbleId: string, cost: number) => void;
}

const SAMPLE_MESSAGE_PRESETS = [
  { id: 'vibe', label: 'Room Vibe', text: "Hello room! Let's vibe ✨" },
  { id: 'bday', label: 'Birthday', text: 'Happy Birthday! Wishing you the best day 🎉' },
  { id: 'vip', label: 'VIP Greeting', text: 'Good to see everyone on stage tonight! 👑' },
] as const;

export const BubblePreviewOverlay: React.FC<BubblePreviewOverlayProps> = ({
  bubble,
  currentUser,
  isEquipped,
  isOwned,
  onClose,
  onEquip,
  onBuy,
}) => {
  const [sampleMessageId, setSampleMessageId] = useState<string>(SAMPLE_MESSAGE_PRESETS[0].id);

  useEffect(() => {
    if (!bubble) return;
    setSampleMessageId(SAMPLE_MESSAGE_PRESETS[0].id);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bubble, onClose]);

  if (!bubble) return null;

  const isDefaultBubble = bubble.id === 'default_purple';
  const durationDisplay =
    bubble.durationLabel === '0d' ? '1d' : bubble.durationLabel || '1d';
  const needsRecharge = !isOwned && currentUser.coins < bubble.cost;
  const activeSample =
    SAMPLE_MESSAGE_PRESETS.find((preset) => preset.id === sampleMessageId) ||
    SAMPLE_MESSAGE_PRESETS[0];

  const handleBuyFromPreview = () => {
    playSound('win');
    if (needsRecharge) {
      onClose();
    }
    onBuy(bubble.id, bubble.cost);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${bubble.name} sample message preview`}
      onClick={onClose}
      className="fixed inset-0 z-[90] isolate flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#200b38] via-[#130624] to-[#090212] border-t-2 sm:border-2 border-pink-500/40 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <header className="px-4 pt-4 pb-3 border-b border-purple-500/20 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-pink-200/90 tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Sparkles className="w-3 h-3" />
                <span>{bubble.tag || 'Chat Bubble'}</span>
              </span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1 text-purple-200/80">
                <Clock className="w-3 h-3" />
                {durationDisplay}
              </span>
            </div>
            <h3 className="text-base font-black text-white truncate mt-0.5">
              {bubble.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onClose();
            }}
            aria-label="Close bubble preview"
            className="min-h-[44px] min-w-[44px] rounded-full bg-white/10 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Live Chat Stage Preview */}
        <div className="p-4 space-y-3.5">
          {/* Interactive Sample Text Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {SAMPLE_MESSAGE_PRESETS.map((preset) => {
              const isSelected = preset.id === activeSample.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSampleMessageId(preset.id);
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-pink-600/40 border-pink-400 text-white'
                      : 'bg-white/5 border-white/10 text-purple-200/75 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Room Chat Stage Sample Card */}
          <div className="rounded-2xl bg-[#080311] bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:16px_16px] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-purple-200/75">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-pink-400" />
                <span>In-Room Message Preview</span>
              </span>
              <span className="text-purple-300/60">Seat &amp; Chat</span>
            </div>

            {/* Incoming / Room Speaker Sample */}
            <div className="flex items-start gap-2.5">
              <AvatarWithFrame user={currentUser} size="sm" className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <DisplayName
                    name={currentUser.displayName}
                    className={`text-xs truncate ${
                      bubble.nameColor || 'text-pink-300'
                    }`}
                  />
                  <span className="text-[10px] font-bold text-purple-300/75 tabular-nums">
                    · Lv.{currentUser.level || 1}
                  </span>
                </div>
                <UserStyledBubbleBox
                  bubbleId={bubble.id}
                  variant="room"
                  className="inline-block text-xs max-w-full"
                >
                  <span className="font-semibold leading-snug">
                    {activeSample.text}
                  </span>
                </UserStyledBubbleBox>
              </div>
            </div>

            {/* Direct Message Right-Aligned Sample */}
            <div className="pt-3 border-t border-white/10 flex flex-col items-end gap-1">
              <span className="text-[10px] font-semibold text-purple-300/65">
                Direct Message Look
              </span>
              <UserStyledBubbleBox
                bubbleId={bubble.id}
                variant="dm"
                align="right"
                className="inline-block text-xs max-w-[85%]"
              >
                <span className="font-semibold leading-snug">
                  See you in the party room!
                </span>
              </UserStyledBubbleBox>
            </div>
          </div>

          <p className="text-xs text-purple-200/75 leading-relaxed px-0.5">
            {bubble.description || 'Custom chat bubble style visible in voice rooms, comments, and DMs.'}
          </p>
        </div>

        {/* Footer Actions */}
        <footer className="px-4 pb-5 pt-2 border-t border-purple-500/20 bg-black/30 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-purple-200/75 font-medium">Your Balance</span>
            <span className="inline-flex items-center gap-1 text-yellow-300 font-extrabold tabular-nums">
              <WheatCoinIcon className="w-4 h-4" />
              <span>{currentUser.coins} Coins</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              Close
            </button>

            <div className="flex-1">
              {isEquipped ? (
                isDefaultBubble ? (
                  <div className="w-full min-h-[44px] px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Currently Equipped</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onEquip('default_purple');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-rose-600/85 hover:bg-rose-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                  >
                    <span>Reset to Default Bubble</span>
                  </button>
                )
              ) : isOwned ? (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onEquip(bubble.id);
                    onClose();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs shadow-lg cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                >
                  {isDefaultBubble ? 'Use Default Bubble' : 'Equip Bubble Now'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBuyFromPreview}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs shadow-lg flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all tabular-nums whitespace-nowrap"
                >
                  <Coins className="w-4 h-4 fill-black/80" />
                  <span>
                    {needsRecharge
                      ? `Recharge & Buy · ${bubble.cost} Coins`
                      : `Buy Bubble · ${bubble.cost} Coins`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
