import React from 'react';
import { motion } from 'framer-motion';
import { getBubbleDefinition } from '../lib/bubbleAssets';
import { BubbleCornerOrnament } from './BubbleCornerOrnaments';

interface UserStyledBubbleBoxProps {
  bubbleId?: string | null;
  variant?: 'room' | 'comment' | 'dm';
  align?: 'left' | 'right';
  className?: string;
  wrapperStyle?: React.CSSProperties;
  bubbleStyle?: React.CSSProperties;
  overflowVisible?: boolean;
  cornerDecoration?: React.ReactNode;
  children: React.ReactNode;
}

const ORNAMENT_BADGE_IDS = new Set([
  'crystal_emerald',
  'golden_bird',
  'heart_lightning',
  'chai_samosa',
  'champagne_pop',
  'holly_mistletoe',
  'casino_roulette',
  'lucky_wheel',
  'amethyst_crystal',
  'crimson_filigree',
  'obsidian_hearts',
  'silk_ribbon_bow',
  'neon_rose_glass',
  'lily_blush_card',
  'butterfly_lilac',
  'sakura_blossoms',
  'magenta_ring_pill',
  'ruby_heart_tab',
]);

/**
 * Renders a chatroom message, profile post comment, or DM bubble styled according
 * to that specific author's `equippedBubble` with a seamless curved SVG tail,
 * inner top glass bevel, animated luxury shimmer, and properly proportioned corner crest.
 */
export const UserStyledBubbleBox: React.FC<UserStyledBubbleBoxProps> = ({
  bubbleId,
  variant = 'room',
  align = 'left',
  className = '',
  wrapperStyle,
  bubbleStyle,
  overflowVisible = false,
  cornerDecoration,
  children,
}) => {
  const def = getBubbleDefinition(bubbleId);
  const isCustom = Boolean(
    bubbleId && bubbleId !== 'default_purple' && def.id !== 'default_purple'
  );
  const hasGraphicOrnament = Boolean(def.badge && ORNAMENT_BADGE_IDS.has(def.badge));
  const hasEmojiCrest = Boolean(isCustom && def.badge && !hasGraphicOrnament);
  const isLightPastel = Boolean(def.bubbleBgColor || def.isLightSurface);
  const special = def.specialStyle;

  const cornerClass =
    special === 'butterfly_pill' || special === 'magenta_ring' || special === 'satin_bow' || special === 'neon_glass'
      ? align === 'right'
        ? 'rounded-[22px] rounded-tr-none'
        : 'rounded-[22px] rounded-tl-none'
      : align === 'right'
        ? 'rounded-2xl rounded-tr-none'
        : 'rounded-2xl rounded-tl-none';

  const paddingClass =
    variant === 'comment'
      ? 'px-3 py-2'
      : variant === 'dm'
        ? 'px-3.5 py-2.5'
        : 'px-3.5 py-2';

  const tailColor =
    align === 'right'
      ? def.tailRightColor || def.tailColor || def.bubbleBgColor || '#16082c'
      : def.tailColor || def.bubbleBgColor || '#241046';

  const tailBorderColor =
    def.tailBorderColor ||
    (isLightPastel ? 'rgba(255, 255, 255, 0.7)' : 'rgba(168, 85, 247, 0.35)');

  const ornamentPositionClass = (() => {
    switch (special) {
      case 'plaque':
        return variant === 'comment'
          ? '-bottom-2 -right-2.5 w-8 h-8'
          : '-bottom-2.5 -right-3 w-10 h-10';
      case 'crimson_filigree':
        return variant === 'comment'
          ? '-bottom-2 -right-2.5 w-8 h-8'
          : '-bottom-2 -right-3 w-10 h-10';
      case 'satin_bow':
        return variant === 'comment'
          ? '-top-2.5 -right-2.5 w-8 h-8'
          : '-top-3 -right-3 w-10 h-10';
      case 'butterfly_pill':
        return variant === 'comment'
          ? '-top-2.5 -right-2 w-8 h-8'
          : '-top-3 -right-2.5 w-10 h-10';
      case 'magenta_ring':
      case 'obsidian_hearts':
        return variant === 'comment'
          ? '-top-2 -right-2 w-7 h-7'
          : '-top-2.5 -right-2 w-8 h-8';
      case 'neon_glass':
        return variant === 'comment'
          ? '-bottom-1.5 -right-1.5 w-6 h-6'
          : '-bottom-1.5 -right-2 w-7 h-7';
      case 'lily_layered':
      case 'sakura_dual':
        return variant === 'comment'
          ? '-bottom-2 -right-2 w-7 h-7'
          : '-bottom-2.5 -right-2.5 w-8 h-8';
      case 'ruby_tab':
        return variant === 'comment'
          ? '-top-2.5 -left-1.5 w-7 h-7'
          : '-top-3 -left-1.5 w-8 h-8';
      default:
        return variant === 'comment'
          ? '-bottom-1.5 -right-1.5 w-7 h-7'
          : '-bottom-1.5 -right-1.5 w-8 h-8';
    }
  })();

  const contentClearanceClass = (() => {
    if (special === 'sakura_dual' || special === 'lily_layered') return 'pl-4 pr-6';
    if (special === 'ruby_tab') return 'pl-4 pr-5';
    if (special === 'plaque' || special === 'crimson_filigree' || special === 'satin_bow' || special === 'butterfly_pill') {
      return 'pr-7';
    }
    if (hasGraphicOrnament) return 'pr-6';
    if (hasEmojiCrest) return 'pr-5';
    return '';
  })();

  const bubbleShadowClass =
    special === 'butterfly_pill'
      ? 'shadow-[0_3px_0_#a3e635]'
      : def.glowShadow || 'shadow-md';

  const resolvedBubbleStyle: React.CSSProperties | undefined =
    def.bubbleBgColor || bubbleStyle
      ? {
          ...(def.bubbleBgColor ? { backgroundColor: def.bubbleBgColor } : {}),
          ...(bubbleStyle || {}),
        }
      : undefined;

  const shimmerMaskStyle: React.CSSProperties | undefined =
    overflowVisible && bubbleStyle?.borderRadius
      ? { borderRadius: bubbleStyle.borderRadius }
      : undefined;

  return (
    <div
      className={`relative inline-block ${className}`}
      style={wrapperStyle}
    >
      {/* Angled Blush Backing Plate for Blush Lily Couture */}
      {special === 'lily_layered' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] translate-y-[2px] rotate-[-1.5deg] rounded-2xl bg-gradient-to-r from-rose-300/75 via-pink-300/65 to-rose-400/75 border border-rose-400/60"
        />
      )}

      {/* Offset Neon Magenta Wire Ring for Velvet Pink Neon Ring */}
      {special === 'magenta_ring' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[3px] border border-pink-400/80 shadow-[0_0_10px_rgba(236,72,153,0.45)] ${cornerClass}`}
        />
      )}

      {/* Top-Right Red Tab Strip for Ruby Heart Comic Card */}
      {special === 'ruby_tab' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[4px] right-4 w-12 h-[5px] rounded-t-full bg-[#dc2626] z-10"
        />
      )}

      {/* Seamless Curved SVG Speech Tail (overlaps 1.5px inside bubble border for zero seam) */}
      <svg
        viewBox="0 0 10 14"
        width="10"
        height="14"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 z-20 ${
          align === 'right' ? '-right-[7.5px] -scale-x-100' : '-left-[7.5px]'
        }`}
      >
        {/* Solid fill body masking the vertical bubble border at the tail mouth */}
        <path
          d="M 10 0.5 H 2.4 C 0.8 0.5 0.3 1.7 1.4 3 L 8.8 11.8 L 10 12.2 Z"
          fill={tailColor}
        />
        {/* Outer curved edge stroke matching bubble border */}
        <path
          d="M 9.8 0.5 H 2.4 C 0.8 0.5 0.3 1.7 1.4 3 L 8 10.9"
          stroke={tailBorderColor}
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>

      {/* Main Styled Speech Bubble Container */}
      <div
        className={`relative ${overflowVisible ? 'overflow-visible' : 'overflow-hidden'} bg-gradient-to-r ${def.gradient} border ${def.border} ${bubbleShadowClass} ${def.textColor} ${cornerClass} ${paddingClass}`}
        style={resolvedBubbleStyle}
      >
        {/* Top inner edge glass bevel highlight */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-px ${
            isLightPastel
              ? 'bg-gradient-to-r from-transparent via-white/85 to-transparent'
              : 'bg-gradient-to-r from-transparent via-white/25 to-transparent'
          }`}
        />

        {/* Metallic Plaque Inner Frame & Left Diamond Rivets (Amethyst Crystal) */}
        {special === 'plaque' && (
          <>
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-[2px] border border-purple-500/35 ${cornerClass}`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1.5 top-1.5 w-1.5 h-1.5 rotate-45 bg-purple-600/80 border border-white/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1.5 bottom-1.5 w-1.5 h-1.5 rotate-45 bg-purple-600/80 border border-white/70"
            />
          </>
        )}

        {/* Double Inner Metallic / Satin Trim (Crimson Filigree & Silk Satin Bow) */}
        {(special === 'crimson_filigree' || special === 'satin_bow') && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-[2.5px] border ${
              special === 'crimson_filigree' ? 'border-amber-200/45' : 'border-pink-400/50'
            } ${cornerClass}`}
          />
        )}

        {/* Translucent White Frosted Bottom Glass Lip (Neon Rose Candy Glass) */}
        {special === 'neon_glass' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 bottom-0 h-[4px] rounded-t-full bg-white/45 border-t border-white/60"
          />
        )}

        {/* Subtle Animated Luxury Shimmer Sweep for Animated VIP Bubbles */}
        {def.isAnimated && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 overflow-hidden ${cornerClass}`}
            style={shimmerMaskStyle}
          >
            <motion.div
              initial={{ x: '-140%' }}
              animate={{ x: '260%' }}
              transition={{
                duration: 3.4,
                repeat: Infinity,
                repeatDelay: 2.2,
                ease: 'easeInOut',
              }}
              className="pointer-events-none absolute inset-y-0 w-14 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12"
            />
          </div>
        )}

        <div className={`relative z-10 ${contentClearanceClass}`}>
          {children}
        </div>

        {cornerDecoration}
      </div>

      {/* Secondary Corner Accents for Dual-Corner Designer Styles */}
      {(special === 'sakura_dual' || special === 'lily_layered') && def.badge && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-2 -left-2 z-20 w-6 h-6 -scale-x-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
        >
          <BubbleCornerOrnament badgeId={def.badge} className="w-full h-full" />
        </div>
      )}

      {special === 'obsidian_hearts' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-1.5 -left-1 z-20 w-4 h-4 drop-shadow-[0_0_5px_rgba(236,72,153,0.75)]"
        >
          <path
            d="M12 20C12 20 4 14.5 4 9.5C4 6.8 6.1 5 8.5 5C10 5 11.2 5.8 12 6.8C12.8 5.8 14 5 15.5 5C17.9 5 20 6.8 20 9.5C20 14.5 12 20 12 20Z"
            fill="#EC4899"
            stroke="#FCE7F3"
            strokeWidth="1.4"
          />
        </svg>
      )}

      {special === 'ruby_tab' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-1.5 right-2 z-20 w-4 h-4"
        >
          <path
            d="M12 20C12 20 4 14.5 4 9.5C4 6.8 6.1 5 8.5 5C10 5 11.2 5.8 12 6.8C12.8 5.8 14 5 15.5 5C17.9 5 20 6.8 20 9.5C20 14.5 12 20 12 20Z"
            fill="#FFFFFF"
            stroke="#DC2626"
            strokeWidth="1.8"
          />
        </svg>
      )}

      {special === 'neon_glass' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-2 -left-1 z-20 w-5 h-5 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]"
        >
          <path
            d="M12 20C12 20 4 14.5 4 9.5C4 6.8 6.1 5 8.5 5C10 5 11.2 5.8 12 6.8C12.8 5.8 14 5 15.5 5C17.9 5 20 6.8 20 9.5C20 14.5 12 20 12 20Z"
            fill="#FB7185"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </svg>
      )}

      {/* Proportioned Vector Corner Ornament */}
      {hasGraphicOrnament && def.badge && (
        <div
          aria-hidden="true"
          className={`pointer-events-none select-none absolute z-20 drop-shadow-[0_2px_6px_rgba(0,0,0,0.22)] ${ornamentPositionClass}`}
        >
          <BubbleCornerOrnament badgeId={def.badge} className="w-full h-full" />
        </div>
      )}

      {/* Sleek Gem Crest for Dark Luxury / Animated Emoji Bubbles */}
      {hasEmojiCrest && def.badge && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-1.5 -right-1.5 z-20 w-6 h-6 rounded-full bg-[#120624]/95 border border-white/25 shadow-md flex items-center justify-center text-[11px] leading-none"
        >
          {def.badge}
        </div>
      )}
    </div>
  );
};
