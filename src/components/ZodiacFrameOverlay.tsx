import React from 'react';

interface ZodiacFrameOverlayProps {
  frameId: string;
  fitBox?: boolean;
}

/**
 * Renders intricate ornamental SVG avatar frames matching the 12 Zodiac & Celestial
 * frame designs (horns, wings, scales, lion crown, scorpion tail, bow & arrow,
 * water amphora, twin koi fish, crab claws, etc.).
 * Fits cleanly around any circular avatar container using percentage positioning.
 */
export const ZodiacFrameOverlay: React.FC<ZodiacFrameOverlayProps> = ({
  frameId,
  fitBox = false,
}) => {
  const frameBoxClass = fitBox
    ? 'absolute inset-0 w-full h-full object-contain overflow-hidden pointer-events-none z-[2]'
    : 'absolute -inset-[22%] w-[144%] h-[144%] pointer-events-none z-20';
  switch (frameId) {
    // 1. ARIES — Curly Pastel Ram Horns (Top) + Ice-Blue & Rose Crystal Wing Crest (Bottom)
    case 'zodiac_aries':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_8px_rgba(244,114,182,0.55)]`}
        >
          <defs>
            <linearGradient id="ariesRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="50%" stopColor="#67E8F9" />
              <stop offset="100%" stopColor="#F9A8D4" />
            </linearGradient>
            <linearGradient id="ariesHorn" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF1F2" />
              <stop offset="60%" stopColor="#FBCFE8" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
          </defs>
          {/* Main Ring */}
          <circle cx="60" cy="62" r="41" fill="none" stroke="url(#ariesRing)" strokeWidth="5.5" />
          <circle cx="60" cy="62" r="38" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
          {/* Left & Right Curled Ram Horns at Top */}
          <path
            d="M60 22 C52 10, 34 10, 34 23 C34 32, 46 33, 47 25 C48 20, 42 19, 41 23"
            fill="none"
            stroke="url(#ariesHorn)"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M60 22 C68 10, 86 10, 86 23 C86 32, 74 33, 73 25 C72 20, 78 19, 79 23"
            fill="none"
            stroke="url(#ariesHorn)"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          {/* Bottom Winged Crystal V-Crest */}
          <path
            d="M34 93 Q48 104 60 107 Q72 104 86 93 Q73 97 60 100 Q47 97 34 93 Z"
            fill="#F9A8D4"
            stroke="#FFF1F2"
            strokeWidth="1.2"
          />
          <polygon points="60,96 65,103 60,110 55,103" fill="#E0F2FE" stroke="#F472B6" strokeWidth="1.2" />
          {/* Sparkles */}
          <circle cx="20" cy="52" r="2" fill="#FFF" />
          <circle cx="100" cy="56" r="2" fill="#FFF" />
          <circle cx="25" cy="80" r="1.6" fill="#FDE68A" />
        </svg>
      );

    // 2. TAURUS — Golden Bull Horns + Top Bull Ring Crest + Golden Wing Gem Base
    case 'zodiac_taurus':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(251,191,36,0.65)]`}
        >
          <defs>
            <linearGradient id="taurusGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* Main Golden Ring */}
          <circle cx="60" cy="63" r="41" fill="none" stroke="url(#taurusGold)" strokeWidth="6" />
          {/* Top Bull Horns */}
          <path
            d="M32 34 C18 32, 16 18, 26 12 C23 21, 29 26, 39 27 Z"
            fill="url(#taurusGold)"
            stroke="#FEF3C7"
            strokeWidth="1"
          />
          <path
            d="M88 34 C102 32, 104 18, 94 12 C97 21, 91 26, 81 27 Z"
            fill="url(#taurusGold)"
            stroke="#FEF3C7"
            strokeWidth="1"
          />
          {/* Top Center Bull Nose-Ring Emblem */}
          <circle cx="60" cy="21" r="5.5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
          <path d="M56 24 A5 5 0 0 0 64 24" fill="none" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
          {/* Bottom Golden Wings & Ruby Gem */}
          <path
            d="M38 96 L60 107 L82 96 L73 91 L60 99 L47 91 Z"
            fill="url(#taurusGold)"
            stroke="#FEF08A"
            strokeWidth="1"
          />
          <polygon points="60,95 64,102 60,109 56,102" fill="#FB7185" stroke="#FEF08A" strokeWidth="1" />
        </svg>
      );

    // 3. GEMINI — Crescent Moons (Left) + Glowing Stars (Right) + Pink/Cyan Twin Wings (Bottom)
    case 'zodiac_gemini':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(56,189,248,0.6)]`}
        >
          <defs>
            <linearGradient id="geminiRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="41" fill="none" stroke="url(#geminiRing)" strokeWidth="5.5" />
          {/* Left Golden Crescent Moons */}
          <path d="M25 38 A6 6 0 1 0 25 49 A4.5 4.5 0 1 1 25 38 Z" fill="#FDE047" />
          <path d="M19 57 A6 6 0 1 0 21 68 A4.5 4.5 0 1 1 19 57 Z" fill="#FACC15" />
          <path d="M25 76 A5.5 5.5 0 1 0 29 85 A4.2 4.2 0 1 1 25 76 Z" fill="#FDE047" />
          {/* Right Sky Stars */}
          <polygon points="92,28 94,33 99,33 95,36 96,41 92,38 88,41 89,36 85,33 90,33" fill="#7DD3FC" stroke="#FFF" strokeWidth="0.7" />
          <polygon points="101,52 103,56 107,56 104,59 105,63 101,60 97,63 98,59 95,56 99,56" fill="#BAE6FD" stroke="#FFF" strokeWidth="0.7" />
          <polygon points="95,75 97,79 101,79 98,82 99,86 95,83 91,86 92,82 89,79 93,79" fill="#67E8F9" />
          {/* Bottom Dual Pink & Cyan Feathered Wings + Twin Stars */}
          <path d="M32 91 C38 103, 50 106, 58 102 C50 96, 42 93, 32 91 Z" fill="#F472B6" stroke="#FCE7F3" strokeWidth="1" />
          <path d="M88 91 C82 103, 70 106, 62 102 C70 96, 78 93, 88 91 Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />
          <polygon points="56,96 58,100 62,100 59,103 60,107 56,104 52,107 53,103 50,100 54,100" fill="#FDE047" />
          <polygon points="65,96 67,100 71,100 68,103 69,107 65,104 61,107 62,103 59,100 63,100" fill="#FDE047" />
        </svg>
      );

    // 4. CANCER — Warm Sunset Orange Ring + Twin Crab Claws + Golden Heart Center
    case 'zodiac_cancer':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(251,146,60,0.65)]`}
        >
          <defs>
            <linearGradient id="cancerRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="50%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="41" fill="none" stroke="url(#cancerRing)" strokeWidth="6" />
          {/* Left Crab Pincer */}
          <path
            d="M23 76 C17 88, 26 102, 42 101 C37 94, 38 87, 44 84 C36 86, 31 81, 32 73 Z"
            fill="#FB7185"
            stroke="#FED7AA"
            strokeWidth="1.3"
          />
          {/* Right Crab Pincer */}
          <path
            d="M97 76 C103 88, 94 102, 78 101 C83 94, 82 87, 76 84 C84 86, 89 81, 88 73 Z"
            fill="#FB7185"
            stroke="#FED7AA"
            strokeWidth="1.3"
          />
          {/* Bottom Golden Heart */}
          <path
            d="M60 107 C60 107, 51 101, 51 96 C51 93, 54 91, 57 92 C58.5 92.5, 59.5 93.8, 60 95 C60.5 93.8, 61.5 92.5, 63 92 C66 91, 69 93, 69 96 C69 101, 60 107, 60 107 Z"
            fill="#FBBF24"
            stroke="#FEF08A"
            strokeWidth="1.2"
          />
          <circle cx="22" cy="46" r="2" fill="#FEF08A" />
          <circle cx="98" cy="46" r="2" fill="#FEF08A" />
        </svg>
      );

    // 5. LEO — Golden Lion Ears & Royal Mane Crown (Top) + Golden Tail Tuft (Bottom-Right)
    case 'zodiac_leo':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_10px_rgba(245,158,11,0.7)]`}
        >
          <defs>
            <linearGradient id="leoGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="63" r="40.5" fill="none" stroke="url(#leoGold)" strokeWidth="6" />
          {/* Left & Right Golden Lion Ears */}
          <path d="M27 36 L22 18 L40 24 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.3" />
          <path d="M93 36 L98 18 L80 24 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.3" />
          {/* Flowing Top Golden Mane */}
          <path
            d="M16 42 Q36 22 60 22 Q84 22 104 42 Q88 45 78 36 Q60 28 42 36 Q32 45 16 42 Z"
            fill="url(#leoGold)"
            stroke="#FEF3C7"
            strokeWidth="1.2"
          />
          {/* Mini Royal Crown at Top Center */}
          <path d="M51 23 L53 13 L60 18 L67 13 L69 23 Z" fill="#FEF08A" stroke="#D97706" strokeWidth="1.2" />
          {/* Lion Tail Tuft at Bottom-Right */}
          <path d="M72 101 Q86 104 94 96" fill="none" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
          <path d="M92 96 C97 90, 104 94, 99 101 C95 104, 90 101, 92 96 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
        </svg>
      );

    // 6. VIRGO — Angelic White Wings + Lavender Heart Top + Rose Petal Gem Base
    case 'zodiac_virgo':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(244,114,182,0.55)]`}
        >
          <defs>
            <linearGradient id="virgoRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="50%" stopColor="#E9D5FF" />
              <stop offset="100%" stopColor="#FBCFE8" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="63" r="40.5" fill="none" stroke="url(#virgoRing)" strokeWidth="5.5" />
          {/* White Feathered Angel Wings at Top */}
          <path
            d="M52 22 C40 14, 26 16, 22 25 C30 26, 36 28, 30 33 C40 32, 47 29, 53 26 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1"
          />
          <path
            d="M68 22 C80 14, 94 16, 98 25 C90 26, 84 28, 90 33 C80 32, 73 29, 67 26 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1"
          />
          {/* Top Lavender Heart Emblem */}
          <path
            d="M60 31 C60 31, 49 24, 49 18 C49 14, 53 12, 56.5 14 C58.2 15, 59.3 16.5, 60 18 C60.7 16.5, 61.8 15, 63.5 14 C67 12, 71 14, 71 18 C71 24, 60 31, 60 31 Z"
            fill="#C084FC"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          {/* Bottom Pink Petal Wings + Diamond */}
          <path d="M35 93 Q48 106 60 106 Q72 106 85 93 Q72 97 60 99 Q48 97 35 93 Z" fill="#F9A8D4" stroke="#FFF" strokeWidth="1" />
          <polygon points="60,96 65,102 60,109 55,102" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );

    // 7. LIBRA — Celestial Blue Ribbon & Star Top + Hanging Golden Balance Scales
    case 'zodiac_libra':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(96,165,250,0.6)]`}
        >
          <defs>
            <linearGradient id="libraRing" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="65%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#FDE047" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="62" r="40.5" fill="none" stroke="url(#libraRing)" strokeWidth="5.5" />
          {/* Top Blue Wings & Golden Star */}
          <path d="M31 24 L56 22 L46 31 Z" fill="#60A5FA" stroke="#E0F2FE" strokeWidth="1" />
          <path d="M89 24 L64 22 L74 31 Z" fill="#60A5FA" stroke="#E0F2FE" strokeWidth="1" />
          <polygon
            points="60,14 62.8,20 69,20.5 64,24.8 65.5,31 60,27.5 54.5,31 56,24.8 51,20.5 57.2,20"
            fill="#FDE047"
            stroke="#F59E0B"
            strokeWidth="1"
          />
          {/* Left Hanging Scale Pan */}
          <line x1="31" y1="26" x2="26" y2="43" stroke="#FDE047" strokeWidth="1.3" />
          <line x1="31" y1="26" x2="36" y2="43" stroke="#FDE047" strokeWidth="1.3" />
          <path d="M24 43 Q31 50 38 43 Z" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1" />
          {/* Right Hanging Scale Pan */}
          <line x1="89" y1="26" x2="84" y2="43" stroke="#FDE047" strokeWidth="1.3" />
          <line x1="89" y1="26" x2="94" y2="43" stroke="#FDE047" strokeWidth="1.3" />
          <path d="M82 43 Q89 50 96 43 Z" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1" />
          {/* Bottom Libra Glyph */}
          <circle cx="60" cy="102" r="4.5" fill="#1E3A8A" stroke="#FDE047" strokeWidth="1.5" />
        </svg>
      );

    // 8. SCORPIO — Mystic Violet Segmented Tail (Top-Right) + Twin Claws (Bottom)
    case 'zodiac_scorpio':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_10px_rgba(192,132,252,0.65)]`}
        >
          <defs>
            <linearGradient id="scorpioRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E879F9" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="61" r="40.5" fill="none" stroke="url(#scorpioRing)" strokeWidth="5.8" />
          {/* Segmented Scorpion Tail Arching Over Top-Right */}
          <circle cx="95" cy="42" r="5" fill="#C084FC" stroke="#F5D0FE" strokeWidth="1" />
          <circle cx="90" cy="31" r="5.5" fill="#C084FC" stroke="#F5D0FE" strokeWidth="1" />
          <circle cx="81" cy="23" r="6" fill="#D946EF" stroke="#F5D0FE" strokeWidth="1" />
          <path d="M76 20 C67 16, 61 21, 58 28 C66 27, 71 26, 76 20 Z" fill="#F0ABFC" stroke="#FFF" strokeWidth="1" />
          {/* Bottom Twin Purple Claws */}
          <path d="M24 82 C16 91, 22 103, 35 101 C32 94, 33 88, 24 82 Z" fill="#D8B4FE" stroke="#FAF5FF" strokeWidth="1.2" />
          <path d="M96 82 C104 91, 98 103, 85 101 C88 94, 87 88, 96 82 Z" fill="#D8B4FE" stroke="#FAF5FF" strokeWidth="1.2" />
        </svg>
      );

    // 9. SAGITTARIUS — Cosmic Cyan-Violet Ring + Crystal Heart Arrow (Top-Right) & Feathers (Bottom-Left)
    case 'zodiac_sagittarius':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(56,189,248,0.6)]`}
        >
          <defs>
            <linearGradient id="sagRing" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="50%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="61" r="40.5" fill="none" stroke="url(#sagRing)" strokeWidth="5.5" />
          {/* Top-Right Crystal Heart & Pink Arrowhead */}
          <polygon points="103,17 91,20 96,25 100,29" fill="#FB7185" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="89" cy="30" r="6.5" fill="#38BDF8" stroke="#FDE047" strokeWidth="1.8" />
          {/* Bottom-Left Feathered Fletching & Rose Gem */}
          <path
            d="M19 85 L32 98 L45 106 L31 104 L21 95 Z"
            fill="#FDA4AF"
            stroke="#FFF1F2"
            strokeWidth="1.1"
          />
          <circle cx="29" cy="94" r="5" fill="#67E8F9" stroke="#FDE047" strokeWidth="1.5" />
        </svg>
      );

    // 10. CAPRICORN — Frosted Sea-Goat Horns (Top) + Ocean Wave Tail (Bottom-Right)
    case 'zodiac_capricorn':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_9px_rgba(96,165,250,0.6)]`}
        >
          <defs>
            <linearGradient id="capRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="62" r="40.5" fill="none" stroke="url(#capRing)" strokeWidth="5.8" />
          {/* Frosted Sea-Goat Horns Top-Left & Top-Right */}
          <path
            d="M42 25 C32 14, 18 18, 22 30 C16 32, 18 39, 27 37"
            fill="#7DD3FC"
            stroke="#E0F2FE"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M78 25 C88 14, 102 18, 98 30 C104 32, 102 39, 93 37"
            fill="#7DD3FC"
            stroke="#E0F2FE"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Bottom Ocean Wave Swirl */}
          <path
            d="M42 100 Q65 108 86 95 Q95 88 99 92 Q90 105 64 106 Q50 106 42 100 Z"
            fill="#38BDF8"
            stroke="#BAE6FD"
            strokeWidth="1.2"
          />
        </svg>
      );

    // 11. AQUARIUS — Tilted Sapphire Water Amphora (Top-Left) + Turquoise Sparkling Stream
    case 'zodiac_aquarius':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_10px_rgba(45,212,191,0.65)]`}
        >
          <defs>
            <linearGradient id="aquaRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#2DD4BF" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="61" r="40.5" fill="none" stroke="url(#aquaRing)" strokeWidth="5.8" />
          {/* Tilted Sapphire Water Vase at Top-Left */}
          <g transform="rotate(-35 32 30)">
            <ellipse cx="32" cy="30" rx="10" ry="12" fill="#60A5FA" stroke="#E0F2FE" strokeWidth="1.5" />
            <rect x="27" y="15" width="10" height="5" rx="2" fill="#93C5FD" stroke="#FFF" strokeWidth="1" />
          </g>
          {/* Sparkling Water Droplets & Bubbles */}
          <circle cx="18" cy="54" r="2.6" fill="#BAE6FD" />
          <circle cx="21" cy="70" r="2" fill="#E0F2FE" />
          <circle cx="28" cy="84" r="2.4" fill="#67E8F9" />
          <circle cx="88" cy="92" r="2.8" fill="#A5F3FC" />
          <circle cx="97" cy="80" r="2" fill="#FFFFFF" />
          <circle cx="92" cy="87" r="1.8" fill="#FEF08A" />
        </svg>
      );

    // 12. PISCES — Starry Deep-Blue Ring + Yin-Yang Silver-Cyan Twin Koi Fish
    case 'zodiac_pisces':
      return (
        <svg
          viewBox="0 0 120 120"
          className={`${frameBoxClass} drop-shadow-[0_2px_10px_rgba(96,165,250,0.7)]`}
        >
          <defs>
            <linearGradient id="piscesRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="50%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="61" r="40.5" fill="none" stroke="url(#piscesRing)" strokeWidth="5.2" />
          {/* Top-Right Swimming Fish */}
          <path
            d="M78 24 C89 27, 98 37, 99 50 C104 45, 108 43, 110 46 C106 33, 94 22, 78 24 Z"
            fill="#BAE6FD"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          {/* Bottom-Left Swimming Fish */}
          <path
            d="M42 98 C31 95, 22 85, 21 72 C16 77, 12 79, 10 76 C14 89, 26 100, 42 98 Z"
            fill="#BAE6FD"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          {/* Starlight Sparkles */}
          <circle cx="32" cy="31" r="2" fill="#FFFFFF" />
          <circle cx="88" cy="91" r="2" fill="#FFFFFF" />
          <circle cx="60" cy="20" r="1.8" fill="#BAE6FD" />
          <circle cx="60" cy="102" r="1.8" fill="#BAE6FD" />
        </svg>
      );

    default:
      return null;
  }
};
