import React from 'react';

interface BubbleCornerOrnamentProps {
  badgeId: string;
  className?: string;
}

export const WheatCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} shrink-0 drop-shadow-sm`}
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="12" r="10" fill="url(#wheat_coin_grad)" stroke="#F59E0B" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="7.8" stroke="#FDE68A" strokeWidth="0.8" strokeDasharray="1.5 1" opacity="0.9" />
    {/* Left Wheat Ear / Laurel */}
    <path
      d="M8.2 16.5C7.8 14.5 7.8 11.5 9.5 9M8 15C7.2 14.2 7 13 7.8 12.2M8.4 13C7.6 12.2 7.5 11 8.3 10.2M8.9 11C8.2 10.2 8.3 9 9.2 8.4"
      stroke="#78350F"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {/* Right Wheat Ear / Laurel */}
    <path
      d="M15.8 16.5C16.2 14.5 16.2 11.5 14.5 9M16 15C16.8 14.2 17 13 16.2 12.2M15.6 13C16.4 12.2 16.5 11 15.7 10.2M15.1 11C15.8 10.2 15.7 9 14.8 8.4"
      stroke="#78350F"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {/* Center Star / Emblem */}
    <path
      d="M12 7.8L12.9 10.2L15.3 10.4L13.5 12L14 14.4L12 13.1L10 14.4L10.5 12L8.7 10.4L11.1 10.2Z"
      fill="#F59E0B"
      stroke="#78350F"
      strokeWidth="0.6"
    />
    <defs>
      <linearGradient id="wheat_coin_grad" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="0.45" stopColor="#FBBF24" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
    </defs>
  </svg>
);

export const BubbleCornerOrnament: React.FC<BubbleCornerOrnamentProps> = ({
  badgeId,
  className = 'w-10 h-10',
}) => {
  switch (badgeId) {
    case 'crystal_emerald':
      // Emerald scepter with glowing green crystals and golden stem
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(16,185,129,0.45)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Main diagonal scepter wand */}
          <path
            d="M14 34L26 22"
            stroke="url(#scepter_gold)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Gold crossguard petals */}
          <path
            d="M22 28L28 22L24 18L18 24Z"
            fill="url(#scepter_gold)"
            stroke="#92400E"
            strokeWidth="0.8"
          />
          <circle cx="23" cy="25" r="2.2" fill="#34D399" />
          {/* Main Emerald Gem on Top Right */}
          <path
            d="M33 7L41 15L33 23L25 15Z"
            fill="url(#emerald_gem_grad)"
            stroke="#047857"
            strokeWidth="1.2"
          />
          {/* Emerald Facet Highlights */}
          <path d="M33 7L33 23M25 15L41 15" stroke="#A7F3D0" strokeWidth="1" strokeLinecap="round" />
          <polygon points="33,10 38,15 33,20 28,15" fill="#6EE7B7" opacity="0.75" />
          {/* Floating Lower Teal Crystals */}
          <path
            d="M13 36L18 31L13 26L8 31Z"
            fill="url(#teal_gem_grad)"
            stroke="#0D9488"
            strokeWidth="0.9"
          />
          <path
            d="M37 28L42 33L37 38L32 33Z"
            fill="url(#teal_gem_grad)"
            stroke="#0D9488"
            strokeWidth="0.9"
          />
          {/* Sparkles */}
          <circle cx="43" cy="11" r="1.5" fill="#FACC15" />
          <circle cx="24" cy="9" r="1.2" fill="#FACC15" />
          <defs>
            <linearGradient id="emerald_gem_grad" x1="25" y1="7" x2="41" y2="23" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6EE7B7" />
              <stop offset="0.5" stopColor="#10B981" />
              <stop offset="1" stopColor="#047857" />
            </linearGradient>
            <linearGradient id="teal_gem_grad" x1="8" y1="26" x2="18" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#5EEAD4" />
              <stop offset="1" stopColor="#0F766E" />
            </linearGradient>
            <linearGradient id="scepter_gold" x1="14" y1="34" x2="28" y2="20" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'golden_bird':
      // Flying golden-yellow hummingbird / phoenix with spread wings
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(245,158,11,0.4)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Upper Wing */}
          <path
            d="M24 22C24 22 28 8 39 8C41 12 37 18 31 22C27 24 24 22 24 22Z"
            fill="url(#bird_wing_grad)"
            stroke="#B45309"
            strokeWidth="0.8"
          />
          {/* Feather strokes upper wing */}
          <path d="M30 14C33 11 36 9 38 9M27 18C31 15 34 13 36 12" stroke="#FEF08A" strokeWidth="0.9" strokeLinecap="round" />
          {/* Lower Back Wing */}
          <path
            d="M20 25C20 25 14 18 10 20C8 23 12 27 18 27Z"
            fill="url(#bird_wing_dark)"
            stroke="#92400E"
            strokeWidth="0.7"
          />
          {/* Body */}
          <path
            d="M17 26C19 23 23 21 28 23C32 24 35 27 34 30C33 33 27 35 22 34C18 33 16 29 17 26Z"
            fill="url(#bird_body_grad)"
            stroke="#B45309"
            strokeWidth="0.8"
          />
          {/* Head & Beak */}
          <circle cx="16" cy="24" r="4" fill="#FBBF24" stroke="#B45309" strokeWidth="0.8" />
          <path d="M12.5 24L7 24.5L12.5 26Z" fill="#DC2626" />
          <circle cx="15.2" cy="23.2" r="0.9" fill="#18181B" />
          {/* Tail Feathers */}
          <path
            d="M32 30C36 33 42 34 44 36C42 38 37 38 30 34Z"
            fill="url(#bird_tail_grad)"
            stroke="#92400E"
            strokeWidth="0.8"
          />
          <path
            d="M31 32C35 37 40 40 42 42C39 43 35 41 28 36Z"
            fill="#B45309"
            stroke="#78350F"
            strokeWidth="0.7"
          />
          <defs>
            <linearGradient id="bird_wing_grad" x1="24" y1="8" x2="39" y2="24" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="0.6" stopColor="#EA580C" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="bird_body_grad" x1="16" y1="21" x2="34" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE047" />
              <stop offset="0.5" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="bird_wing_dark" x1="10" y1="19" x2="20" y2="27" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D97706" />
              <stop offset="1" stopColor="#92400E" />
            </linearGradient>
            <linearGradient id="bird_tail_grad" x1="30" y1="30" x2="44" y2="38" gradientUnits="userSpaceOnUse">
              <stop stopColor="#EA580C" />
              <stop offset="1" stopColor="#991B1B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'heart_lightning':
      // Red passion heart with vivid yellow thunderbolt
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(239,68,68,0.45)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Red Heart */}
          <path
            d="M24 40C24 40 9 30 9 19C9 13.5 13.5 9 19 9C21.8 9 24.3 10.3 26 12.3C27.7 10.3 30.2 9 33 9C38.5 9 43 13.5 43 19C43 30 28 40 28 40L24 40Z"
            fill="url(#heart_red_grad)"
            stroke="#991B1B"
            strokeWidth="1.2"
          />
          {/* Subtle Heart Glint */}
          <path
            d="M13 16C13 14 15 12 18 12"
            stroke="#FECDD3"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.8"
          />
          {/* Lightning Bolt */}
          <path
            d="M34 8L22 25H31L26 42L40 23H30L34 8Z"
            fill="url(#lightning_grad)"
            stroke="#B45309"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M32 11L25 24H32L29 36L37 24H29L32 11Z"
            fill="#FEF08A"
            opacity="0.65"
          />
          <defs>
            <linearGradient id="heart_red_grad" x1="12" y1="9" x2="38" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F43F5E" />
              <stop offset="0.4" stopColor="#E11D48" />
              <stop offset="1" stopColor="#9F1239" />
            </linearGradient>
            <linearGradient id="lightning_grad" x1="34" y1="8" x2="26" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.45" stopColor="#FACC15" />
              <stop offset="1" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'chai_samosa':
      // Cutting chai glass with hot tea + crispy golden samosa on plate with chutney
      return (
        <svg
          viewBox="0 0 54 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(180,83,9,0.35)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Banana leaf / green plate base */}
          <ellipse cx="36" cy="39" rx="16" ry="6.5" fill="#15803D" stroke="#166534" strokeWidth="0.8" />
          <path d="M22 39C29 37 43 37 50 39" stroke="#86EFAC" strokeWidth="0.7" opacity="0.6" />

          {/* Cutting Chai Glass (Left) */}
          <path
            d="M10 21L12 40C12 41 13 42 14.5 42H19.5C21 42 22 41 22 40L24 21H10Z"
            fill="#FDE68A"
            fillOpacity="0.4"
            stroke="#94A3B8"
            strokeWidth="0.9"
          />
          {/* Tea Liquid inside glass */}
          <path
            d="M11 27L12.5 39.5C12.5 40.5 13.5 41 14.5 41H19.5C20.5 41 21.5 40.5 21.5 39.5L23 27H11Z"
            fill="url(#tea_grad)"
          />
          {/* Glass Ribs / Reflections */}
          <line x1="13.5" y1="22" x2="15" y2="40" stroke="#FFFFFF" strokeWidth="0.7" opacity="0.75" />
          <line x1="20.5" y1="22" x2="19" y2="40" stroke="#FFFFFF" strokeWidth="0.7" opacity="0.5" />
          {/* Steam puffs */}
          <path d="M14 18C13 15 15 13 14 10" stroke="#CBD5E1" strokeWidth="0.8" strokeLinecap="round" opacity="0.6" />
          <path d="M19 19C20 16 18 14 19 11" stroke="#CBD5E1" strokeWidth="0.8" strokeLinecap="round" opacity="0.6" />

          {/* Golden Samosa (Center/Right) */}
          <polygon
            points="36,19 25,38 46,38"
            fill="url(#samosa_grad)"
            stroke="#B45309"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Samosa folds & crisp dots */}
          <path d="M36 21L33 37" stroke="#78350F" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
          <circle cx="31" cy="32" r="0.9" fill="#78350F" opacity="0.8" />
          <circle cx="39" cy="33" r="1" fill="#78350F" opacity="0.8" />
          <circle cx="35" cy="27" r="0.8" fill="#78350F" opacity="0.8" />

          {/* Mint Chutney Bowl */}
          <ellipse cx="23" cy="39" rx="5" ry="3.2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.7" />
          <ellipse cx="23" cy="38.5" rx="3.8" ry="2.2" fill="#22C55E" />
          <circle cx="23" cy="38" r="1" fill="#86EFAC" opacity="0.7" />

          <defs>
            <linearGradient id="tea_grad" x1="11" y1="27" x2="23" y2="41" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="0.6" stopColor="#B45309" />
              <stop offset="1" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id="samosa_grad" x1="36" y1="19" x2="36" y2="38" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE68A" />
              <stop offset="0.4" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'champagne_pop':
      // Popping champagne bottle with cork and sparkling bubbles
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(202,138,4,0.4)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Champagne Bottle Body */}
          <path
            d="M17 44L10 37C8.5 35.5 8 33 9 31L18 19C19 17.5 21 16.5 23 16.5L25 18.5C25 20.5 24 22.5 22.5 23.5L13.5 32.5C13 33 13 34 13.5 34.5L19.5 40.5C20 41 21 41 21.5 40.5L24 38L27 41C25 43 23 44 20 44H17Z"
            fill="url(#bottle_glass_grad)"
            stroke="#14532D"
            strokeWidth="0.9"
          />
          {/* Gold Foil Neck */}
          <path
            d="M21 15L25 19L29 15L25 11L21 15Z"
            fill="url(#foil_gold_grad)"
            stroke="#B45309"
            strokeWidth="0.8"
          />
          {/* Label on Bottle */}
          <rect
            x="13"
            y="28"
            width="8"
            height="5"
            transform="rotate(45 13 28)"
            fill="#FEF08A"
            stroke="#D97706"
            strokeWidth="0.5"
          />
          {/* Flying Cork */}
          <rect
            x="35"
            y="7"
            width="5"
            height="7"
            rx="1.5"
            transform="rotate(35 35 7)"
            fill="#92400E"
            stroke="#78350F"
            strokeWidth="0.7"
          />
          {/* White & Gold Sparkling Foam Burst */}
          <circle cx="28" cy="11" r="3" fill="#FFFFFF" opacity="0.9" />
          <circle cx="32" cy="14" r="2.2" fill="#FEF08A" />
          <circle cx="34" cy="9" r="1.8" fill="#FFFFFF" />
          <circle cx="38" cy="16" r="2.5" fill="#FFFFFF" opacity="0.8" />
          <circle cx="43" cy="13" r="1.5" fill="#FDE047" />
          <circle cx="29" cy="6" r="1.5" fill="#FFFFFF" />
          {/* Sparkle Stars */}
          <path d="M41 5L42 8L45 9L42 10L41 13L40 10L37 9L40 8Z" fill="#FACC15" />
          <path d="M30 2L30.7 4L32.7 4.7L30.7 5.3L30 7.3L29.3 5.3L27.3 4.7L29.3 4Z" fill="#FDE047" />
          <defs>
            <linearGradient id="bottle_glass_grad" x1="10" y1="20" x2="26" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22C55E" />
              <stop offset="0.5" stopColor="#15803D" />
              <stop offset="1" stopColor="#14532D" />
            </linearGradient>
            <linearGradient id="foil_gold_grad" x1="21" y1="11" x2="29" y2="19" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'holly_mistletoe':
      // Vibrant spiked green holly leaves with 3 red berries
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(220,38,38,0.4)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Left Holly Leaf */}
          <path
            d="M22 25C18 24 14 28 10 26C11 21 8 18 10 14C14 16 17 13 21 16C23 18 24 22 22 25Z"
            fill="url(#holly_leaf_left)"
            stroke="#14532D"
            strokeWidth="0.8"
          />
          <path d="M11 16C16 19 19 21 21 22" stroke="#86EFAC" strokeWidth="0.7" strokeLinecap="round" />
          {/* Right Holly Leaf */}
          <path
            d="M26 25C30 24 34 28 38 26C37 21 40 18 38 14C34 16 31 13 27 16C25 18 24 22 26 25Z"
            fill="url(#holly_leaf_right)"
            stroke="#14532D"
            strokeWidth="0.8"
          />
          <path d="M37 16C32 19 29 21 27 22" stroke="#86EFAC" strokeWidth="0.7" strokeLinecap="round" />
          {/* Bottom Holly Leaf */}
          <path
            d="M24 27C21 31 17 32 19 36C23 35 25 39 28 36C31 32 27 31 24 27Z"
            fill="url(#holly_leaf_left)"
            stroke="#14532D"
            strokeWidth="0.8"
          />
          {/* 3 Red Berries in Center */}
          <circle cx="21" cy="22" r="4.2" fill="url(#berry_red_grad)" stroke="#7F1D1D" strokeWidth="0.8" />
          <circle cx="19.5" cy="20.5" r="1.1" fill="#FFFFFF" opacity="0.8" />
          <circle cx="27" cy="22" r="4.2" fill="url(#berry_red_grad)" stroke="#7F1D1D" strokeWidth="0.8" />
          <circle cx="25.5" cy="20.5" r="1.1" fill="#FFFFFF" opacity="0.8" />
          <circle cx="24" cy="26" r="4.2" fill="url(#berry_red_grad)" stroke="#7F1D1D" strokeWidth="0.8" />
          <circle cx="22.5" cy="24.5" r="1.1" fill="#FFFFFF" opacity="0.8" />
          <defs>
            <linearGradient id="holly_leaf_left" x1="8" y1="14" x2="24" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22C55E" />
              <stop offset="0.6" stopColor="#15803D" />
              <stop offset="1" stopColor="#14532D" />
            </linearGradient>
            <linearGradient id="holly_leaf_right" x1="40" y1="14" x2="24" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4ADE80" />
              <stop offset="0.6" stopColor="#16A34A" />
              <stop offset="1" stopColor="#14532D" />
            </linearGradient>
            <linearGradient id="berry_red_grad" x1="18" y1="18" x2="28" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F87171" />
              <stop offset="0.45" stopColor="#DC2626" />
              <stop offset="1" stopColor="#991B1B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'casino_roulette':
      // Casino roulette wheel with purple and red dice
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_8px_rgba(124,58,237,0.45)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer Wheel Rim */}
          <circle cx="24" cy="24" r="20" fill="#4C1D95" stroke="#F59E0B" strokeWidth="2.2" />
          {/* Wheel Slots Ring (alternating red / black / green) */}
          <circle cx="24" cy="24" r="16.5" stroke="#DC2626" strokeWidth="3" strokeDasharray="3.2 1.6" />
          <circle cx="24" cy="24" r="13" fill="#1E1B4B" stroke="#D97706" strokeWidth="1" />
          {/* Center Golden Spinner */}
          <circle cx="24" cy="24" r="6" fill="url(#spinner_gold)" stroke="#78350F" strokeWidth="0.8" />
          <path d="M24 18L24 30M18 24L30 24" stroke="#78350F" strokeWidth="1.2" strokeLinecap="round" />

          {/* Pair of Lucky Dice */}
          <rect
            x="24"
            y="12"
            width="12"
            height="12"
            rx="2.5"
            transform="rotate(18 24 12)"
            fill="url(#die_grad_1)"
            stroke="#FDE047"
            strokeWidth="1"
          />
          <circle cx="28" cy="18" r="1.1" fill="#FDE047" />
          <circle cx="33" cy="19.5" r="1.1" fill="#FDE047" />
          <circle cx="31" cy="24" r="1.1" fill="#FDE047" />

          <rect
            x="14"
            y="20"
            width="12"
            height="12"
            rx="2.5"
            transform="rotate(-15 14 20)"
            fill="url(#die_grad_2)"
            stroke="#FDE047"
            strokeWidth="1"
          />
          <circle cx="18" cy="23" r="1.1" fill="#FFFFFF" />
          <circle cx="23" cy="24.5" r="1.1" fill="#FFFFFF" />
          <circle cx="20.5" cy="28.5" r="1.1" fill="#FFFFFF" />

          <defs>
            <linearGradient id="spinner_gold" x1="18" y1="18" x2="30" y2="30" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#92400E" />
            </linearGradient>
            <linearGradient id="die_grad_1" x1="24" y1="12" x2="36" y2="24" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8B5CF6" />
              <stop offset="1" stopColor="#4C1D95" />
            </linearGradient>
            <linearGradient id="die_grad_2" x1="14" y1="20" x2="26" y2="32" gradientUnits="userSpaceOnUse">
              <stop stopColor="#EF4444" />
              <stop offset="1" stopColor="#991B1B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'lucky_wheel':
      // Multi-colored gemstone studded fortune wheel from reference screenshot
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`${className} drop-shadow-[0_2px_8px_rgba(217,70,239,0.45)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer Multi-Color Gem Rim */}
          <circle cx="24" cy="24" r="20" fill="#2E1065" stroke="#F59E0B" strokeWidth="2" />
          {/* Rainbow jewel dots ring around border */}
          <circle cx="24" cy="5.5" r="1.6" fill="#EF4444" />
          <circle cx="33.5" cy="8" r="1.6" fill="#F59E0B" />
          <circle cx="40" cy="14.5" r="1.6" fill="#10B981" />
          <circle cx="42.5" cy="24" r="1.6" fill="#3B82F6" />
          <circle cx="40" cy="33.5" r="1.6" fill="#EC4899" />
          <circle cx="33.5" cy="40" r="1.6" fill="#FBBF24" />
          <circle cx="24" cy="42.5" r="1.6" fill="#8B5CF6" />
          <circle cx="14.5" cy="40" r="1.6" fill="#10B981" />
          <circle cx="8" cy="33.5" r="1.6" fill="#EF4444" />
          <circle cx="5.5" cy="24" r="1.6" fill="#F59E0B" />
          <circle cx="8" cy="14.5" r="1.6" fill="#3B82F6" />
          <circle cx="14.5" cy="8" r="1.6" fill="#EC4899" />

          {/* Inner Golden Radial Wheel Ring */}
          <circle cx="24" cy="24" r="15" fill="#581C87" stroke="#FBBF24" strokeWidth="1.2" />
          <path d="M24 9L24 39M9 24L39 24M13.5 13.5L34.5 34.5M13.5 34.5L34.5 13.5" stroke="#FDE047" strokeWidth="0.8" opacity="0.6" />

          {/* Center Golden Star Hub */}
          <circle cx="24" cy="24" r="6" fill="#F59E0B" stroke="#B45309" strokeWidth="0.8" />
          <circle cx="24" cy="24" r="3.5" fill="#FEF08A" />

          {/* Floating Violet Diamond / Dice Motif */}
          <rect
            x="25"
            y="13"
            width="11"
            height="11"
            rx="2.2"
            transform="rotate(25 25 13)"
            fill="url(#lucky_die_grad)"
            stroke="#FDE047"
            strokeWidth="1"
          />
          <circle cx="29" cy="18" r="1" fill="#FFFFFF" />
          <circle cx="34" cy="20" r="1" fill="#FFFFFF" />
          <circle cx="31.5" cy="24" r="1" fill="#FFFFFF" />
          <defs>
            <linearGradient id="lucky_die_grad" x1="25" y1="13" x2="36" y2="24" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A855F7" />
              <stop offset="1" stopColor="#6B21A8" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'amethyst_crystal':
      // Faceted 3D purple amethyst crystal shards cluster
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_3px_10px_rgba(168,85,247,0.6)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Tall center-right crystal spire */}
          <polygon
            points="38,4 49,17 44,44 33,38 30,15"
            fill="url(#amethyst_main)"
            stroke="#F3E8FF"
            strokeWidth="1.1"
          />
          <polygon points="38,4 44,44 33,38" fill="#7E22CE" opacity="0.55" />
          <polygon points="38,4 49,17 40,24" fill="#E9D5FF" opacity="0.65" />
          {/* Left angled crystal shard */}
          <polygon
            points="16,18 28,22 33,40 19,36"
            fill="url(#amethyst_side)"
            stroke="#E9D5FF"
            strokeWidth="1"
          />
          <polygon points="16,18 28,22 24,33" fill="#F3E8FF" opacity="0.5" />
          {/* Right jutting shard */}
          <polygon
            points="60,24 51,38 37,43 44,27"
            fill="url(#amethyst_main)"
            stroke="#F3E8FF"
            strokeWidth="1"
          />
          {/* Lower crystal base shard */}
          <polygon
            points="34,37 52,44 45,58 29,48"
            fill="url(#amethyst_dark)"
            stroke="#D8B4FE"
            strokeWidth="1"
          />
          {/* Tiny corner jewel glints */}
          <path d="M22 10L23.2 13L26 14L23.2 15L22 18L20.8 15L18 14L20.8 13Z" fill="#FFFFFF" />
          <circle cx="54" cy="14" r="1.4" fill="#F5D0FE" />
          <defs>
            <linearGradient id="amethyst_main" x1="32" y1="4" x2="50" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E9D5FF" />
              <stop offset="0.45" stopColor="#A855F7" />
              <stop offset="1" stopColor="#4C1D95" />
            </linearGradient>
            <linearGradient id="amethyst_side" x1="16" y1="18" x2="33" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#DDD6FE" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
            <linearGradient id="amethyst_dark" x1="29" y1="37" x2="52" y2="58" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9333EA" />
              <stop offset="1" stopColor="#3B0764" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'crimson_filigree':
      // Ornate ruby floral scroll filigree with dual gold-rimmed glossy hearts
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_3px_8px_rgba(185,28,28,0.5)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Decorative red filigree swirls */}
          <path
            d="M28 24C27 12 37 5 44 10C48 13 44 19 39 17M42 26C52 20 58 26 55 34M34 45C28 53 19 52 17 45"
            stroke="#DC2626"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M36 16C40 10 49 12 52 20M45 42C53 45 55 53 48 56"
            stroke="#EF4444"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Primary Gold-Rimmed Glossy Ruby Heart */}
          <path
            d="M26 48C26 48 11 38 11 27.5C11 22 15.2 18 20.5 18C23.5 18 25.5 19.6 26.8 21.6C28.1 19.6 30.1 18 33.1 18C38.4 18 42.6 22 42.6 27.5C42.6 38 27.6 48 27.6 48H26Z"
            fill="url(#filigree_heart_grad)"
            stroke="#FDE68A"
            strokeWidth="1.6"
          />
          <path d="M15 25C15 22.8 17 21 19.5 21" stroke="#FECDD3" strokeWidth="1.6" strokeLinecap="round" />
          {/* Overlapping Secondary Gold-Rimmed Ruby Heart */}
          <path
            d="M44 52C44 52 33 44.5 33 36.8C33 32.8 36.1 29.8 40 29.8C42.2 29.8 43.7 31 44.6 32.5C45.5 31 47 29.8 49.2 29.8C53.1 29.8 56.2 32.8 56.2 36.8C56.2 44.5 45.2 52 45.2 52H44Z"
            fill="url(#filigree_heart_grad_2)"
            stroke="#FDE68A"
            strokeWidth="1.4"
          />
          <defs>
            <linearGradient id="filigree_heart_grad" x1="12" y1="18" x2="40" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FB7185" />
              <stop offset="0.45" stopColor="#DC2626" />
              <stop offset="1" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id="filigree_heart_grad_2" x1="34" y1="30" x2="54" y2="52" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F43F5E" />
              <stop offset="1" stopColor="#991B1B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'silk_ribbon_bow':
      // Luxury 3D pearl-pink silk satin bow
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_3px_8px_rgba(244,114,182,0.45)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Left & Right Hanging Ribbon Tails */}
          <path
            d="M28 31L13 52L21 48L24 55L32 34Z"
            fill="url(#satin_tail)"
            stroke="#EC4899"
            strokeWidth="0.9"
          />
          <path
            d="M36 31L51 52L43 48L40 55L32 34Z"
            fill="url(#satin_tail)"
            stroke="#EC4899"
            strokeWidth="0.9"
          />
          {/* Left Bow Loop */}
          <path
            d="M30 28C22 14 7 15 9 27C11 37 24 33 30 30Z"
            fill="url(#satin_loop_left)"
            stroke="#F472B6"
            strokeWidth="1.1"
          />
          <path d="M14 23C18 22 23 25 27 28" stroke="#FFF1F2" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
          {/* Right Bow Loop */}
          <path
            d="M34 28C42 14 57 15 55 27C53 37 40 33 34 30Z"
            fill="url(#satin_loop_right)"
            stroke="#F472B6"
            strokeWidth="1.1"
          />
          <path d="M50 23C46 22 41 25 37 28" stroke="#FFF1F2" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
          {/* Center Satin Knot */}
          <rect
            x="27"
            y="23"
            width="10"
            height="10"
            rx="4"
            fill="url(#satin_knot)"
            stroke="#FBCFE8"
            strokeWidth="1"
          />
          <defs>
            <linearGradient id="satin_loop_left" x1="9" y1="16" x2="30" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FCE7F3" />
              <stop offset="0.55" stopColor="#F9A8D4" />
              <stop offset="1" stopColor="#DB2777" />
            </linearGradient>
            <linearGradient id="satin_loop_right" x1="55" y1="16" x2="34" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FCE7F3" />
              <stop offset="0.55" stopColor="#F9A8D4" />
              <stop offset="1" stopColor="#DB2777" />
            </linearGradient>
            <linearGradient id="satin_tail" x1="20" y1="31" x2="44" y2="55" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F472B6" />
              <stop offset="1" stopColor="#BE185D" />
            </linearGradient>
            <linearGradient id="satin_knot" x1="27" y1="23" x2="37" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFF1F2" />
              <stop offset="1" stopColor="#EC4899" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'butterfly_lilac':
      // Twin lime-green butterflies with subtle sparkle dots
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_2px_8px_rgba(163,230,53,0.45)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Top-right larger butterfly */}
          <g transform="translate(24 6) rotate(12)">
            <path d="M16 18C12 7 3 8 4 17C5 23 13 23 16 20Z" fill="#BEF264" stroke="#65A30D" strokeWidth="1.2" />
            <path d="M17 18C22 6 32 8 30 18C28 24 20 23 17 20Z" fill="#A3E635" stroke="#65A30D" strokeWidth="1.2" />
            <path d="M16 21C11 22 9 30 14 31C17 31 17 24 16 21Z" fill="#D9F99D" stroke="#65A30D" strokeWidth="1" />
            <path d="M17 21C22 22 25 29 20 31C17 31 17 24 17 21Z" fill="#BEF264" stroke="#65A30D" strokeWidth="1" />
            <line x1="16.5" y1="15" x2="16.5" y2="27" stroke="#4D7C0F" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          {/* Smaller lower butterfly */}
          <g transform="translate(8 30) rotate(-14)">
            <path d="M11 12C8 5 2 6 3 12C4 16 9 16 11 14Z" fill="#D9F99D" stroke="#65A30D" strokeWidth="1.1" />
            <path d="M12 12C15 5 22 6 20 12C19 16 14 16 12 14Z" fill="#A3E635" stroke="#65A30D" strokeWidth="1.1" />
            <line x1="11.5" y1="9" x2="11.5" y2="18" stroke="#4D7C0F" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          {/* Sparkles */}
          <path d="M16 16L17.2 19L20 20L17.2 21L16 24L14.8 21L12 20L14.8 19Z" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="1.5" fill="#FDE047" />
        </svg>
      );

    case 'sakura_blossoms':
      // Lush sakura flower cluster with leaves
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_2px_6px_rgba(236,72,153,0.4)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Green botanical leaves */}
          <path d="M36 32L56 26C52 38 42 40 36 32Z" fill="#65A30D" stroke="#3F6212" strokeWidth="0.9" />
          <path d="M34 34L52 46C40 48 34 42 34 34Z" fill="#84CC16" stroke="#3F6212" strokeWidth="0.9" />
          {/* Main Pink Blossom */}
          <g transform="translate(26 24)">
            <circle cx="0" cy="-11" r="7.5" fill="#F472B6" stroke="#DB2777" strokeWidth="0.9" />
            <circle cx="10.5" cy="-3.4" r="7.5" fill="#FB7185" stroke="#DB2777" strokeWidth="0.9" />
            <circle cx="6.5" cy="9" r="7.5" fill="#F472B6" stroke="#DB2777" strokeWidth="0.9" />
            <circle cx="-6.5" cy="9" r="7.5" fill="#FB7185" stroke="#DB2777" strokeWidth="0.9" />
            <circle cx="-10.5" cy="-3.4" r="7.5" fill="#F472B6" stroke="#DB2777" strokeWidth="0.9" />
            <circle cx="0" cy="0" r="4.8" fill="#BE185D" />
            <circle cx="0" cy="0" r="2.2" fill="#FDE047" />
          </g>
          {/* Secondary Soft Blush Blossom */}
          <g transform="translate(24 46) scale(0.65)">
            <circle cx="0" cy="-10" r="7" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1" />
            <circle cx="9.5" cy="-3" r="7" fill="#FCE7F3" stroke="#F472B6" strokeWidth="1" />
            <circle cx="6" cy="8" r="7" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1" />
            <circle cx="-6" cy="8" r="7" fill="#FCE7F3" stroke="#F472B6" strokeWidth="1" />
            <circle cx="-9.5" cy="-3" r="7" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1" />
            <circle cx="0" cy="0" r="4" fill="#F472B6" />
          </g>
        </svg>
      );

    case 'lily_blush_card':
      // Elegant pink stargazer lily flower
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_3px_8px_rgba(244,114,182,0.4)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* 6 Pointed Lily Petals */}
          <path d="M32 32C26 17 29 7 32 5C35 7 38 17 32 32Z" fill="url(#lily_petal)" stroke="#DB2777" strokeWidth="0.8" />
          <path d="M32 32C44 20 55 21 58 24C54 29 44 33 32 32Z" fill="url(#lily_petal)" stroke="#DB2777" strokeWidth="0.8" />
          <path d="M32 32C45 36 52 46 50 51C44 49 36 42 32 32Z" fill="url(#lily_petal)" stroke="#DB2777" strokeWidth="0.8" />
          <path d="M32 32C36 46 33 57 30 59C27 56 26 46 32 32Z" fill="url(#lily_petal)" stroke="#DB2777" strokeWidth="0.8" />
          <path d="M32 32C20 44 9 43 6 40C10 35 20 31 32 32Z" fill="url(#lily_petal)" stroke="#DB2777" strokeWidth="0.8" />
          <path d="M32 32C19 26 12 16 14 11C20 13 28 22 32 32Z" fill="url(#lily_petal)" stroke="#DB2777" strokeWidth="0.8" />
          {/* Stamens */}
          <line x1="32" y1="32" x2="29" y2="23" stroke="#9D174D" strokeWidth="1.2" />
          <line x1="32" y1="32" x2="37" y2="25" stroke="#9D174D" strokeWidth="1.2" />
          <line x1="32" y1="32" x2="36" y2="39" stroke="#9D174D" strokeWidth="1.2" />
          <circle cx="29" cy="23" r="1.6" fill="#F59E0B" />
          <circle cx="37" cy="25" r="1.6" fill="#F59E0B" />
          <circle cx="36" cy="39" r="1.6" fill="#F59E0B" />
          <circle cx="32" cy="32" r="2.6" fill="#BE185D" />
          <defs>
            <radialGradient id="lily_petal" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#9D174D" />
              <stop offset="45%" stopColor="#F472B6" />
              <stop offset="100%" stopColor="#FCE7F3" />
            </radialGradient>
          </defs>
        </svg>
      );

    case 'obsidian_hearts':
    case 'neon_rose_glass':
    case 'magenta_ring_pill':
    case 'ruby_heart_tab':
      // Twin glossy hearts ornament (glowing neon / crystal / ruby)
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} drop-shadow-[0_2px_8px_rgba(244,63,94,0.5)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Large Heart */}
          <path
            d="M27 49C27 49 10 38 10 26.5C10 20.5 14.8 16 20.6 16C23.9 16 26.2 17.6 27.6 19.7C29 17.6 31.3 16 34.6 16C40.4 16 45.2 20.5 45.2 26.5C45.2 38 28.2 49 28.2 49H27Z"
            fill={
              badgeId === 'ruby_heart_tab'
                ? '#DC2626'
                : badgeId === 'obsidian_hearts'
                  ? '#EC4899'
                  : '#FB7185'
            }
            stroke={badgeId === 'neon_rose_glass' ? '#FFFFFF' : '#FDF2F8'}
            strokeWidth="2"
          />
          <path d="M14.5 24C14.5 21.5 16.5 19.5 19.2 19.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          {/* Accent Mini Heart */}
          <path
            d="M46 31C46 31 38 25.8 38 20.4C38 17.5 40.3 15.2 43.1 15.2C44.7 15.2 45.8 16 46.5 17C47.2 16 48.3 15.2 49.9 15.2C52.7 15.2 55 17.5 55 20.4C55 25.8 47 31 47 31H46Z"
            fill={badgeId === 'ruby_heart_tab' ? '#FFFFFF' : '#F472B6'}
            stroke={badgeId === 'ruby_heart_tab' ? '#DC2626' : '#FFFFFF'}
            strokeWidth="1.5"
          />
        </svg>
      );

    default:
      return null;
  }
};
