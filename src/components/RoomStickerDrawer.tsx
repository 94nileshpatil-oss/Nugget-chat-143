import React, { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { playSound } from '../lib/sounds';

export type StickerCategoryId =
  | 'special'
  | 'birthday'
  | 'super'
  | 'hasya'
  | 'prem'
  | 'dukhi'
  | 'raag'
  | 'cartoon'
  | 'namaskar';

export interface StickerCategoryTab {
  id: StickerCategoryId;
  label: string;
}

export interface RoomStickerItem {
  id: string;
  category: StickerCategoryId;
  label: string;
  imageUrl?: string;
  renderSvg?: (gradPrefix: string) => React.ReactNode;
}

export const STICKER_CATEGORIES: StickerCategoryTab[] = [
  { id: 'special', label: 'स्पेशल ✨' },
  { id: 'birthday', label: 'बर्थडे 🎂' },
  { id: 'super', label: 'सुपर' },
  { id: 'hasya', label: 'हास्य' },
  { id: 'prem', label: 'प्रेम' },
  { id: 'dukhi', label: 'दुखी' },
  { id: 'raag', label: 'राग' },
  { id: 'cartoon', label: 'कार्टून' },
  { id: 'namaskar', label: 'नमस्कार' },
];

const STICKER_TOKEN_REGEX = /^\[\[sticker:([a-z0-9_-]+)\]\]$/i;

export function buildRoomStickerMessageToken(stickerId: string): string {
  return `[[sticker:${stickerId}]]`;
}

export const ROOM_STICKER_ITEMS: RoomStickerItem[] = [
  // =========================================================================
  // 1. सुपर (SUPER) — Exact 6 Reference Stickers First in 3x2 Order + Extras
  // =========================================================================
  {
    id: 'st-super-ek-number',
    category: 'super',
    label: '1 एक नंबर',
    renderSvg: (gp) => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-ekNumTeal`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#35E6D3" />
            <stop offset="55%" stopColor="#12B5B0" />
            <stop offset="100%" stopColor="#0D8A6A" />
          </linearGradient>
          <linearGradient id={`${gp}-ekNumOne`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D946EF" />
            <stop offset="100%" stopColor="#7E22CE" />
          </linearGradient>
        </defs>
        {/* Soft Sunburst Halo */}
        <circle cx="80" cy="40" r="24" fill="#FFF35C" />
        {/* Left & Right Tropical Teal Leaves */}
        <path
          d="M55 62C34 52 24 34 26 20c14 2 28 14 34 34z"
          fill="#22C1C3"
        />
        <path
          d="M46 72C26 68 16 56 15 44c13 0 26 8 34 23z"
          fill="#38BDF8"
        />
        <path
          d="M105 62c21-10 31-28 29-42-14 2-28 14-34 34z"
          fill="#22C1C3"
        />
        <path
          d="M114 72c20-4 30-16 31-28-13 0-26 8-34 23z"
          fill="#14B8A6"
        />
        {/* Leaf Veins */}
        <path
          d="M30 26l22 26M130 26l-22 26"
          stroke="#CCFBF1"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Decorative Confetti Dots */}
        <circle cx="22" cy="84" r="3" fill="#14B8A6" />
        <circle cx="17" cy="96" r="2.2" fill="#0D9488" />
        <circle cx="138" cy="88" r="3" fill="#2DD4BF" />
        <circle cx="132" cy="134" r="2.5" fill="#10B981" />
        <circle cx="24" cy="136" r="2.8" fill="#0D9488" />
        {/* Top "1" Trophy Badge */}
        <rect x="64" y="54" width="32" height="7" rx="3" fill="#FACC15" />
        <text
          x="80"
          y="53"
          textAnchor="middle"
          fontSize="44"
          fontWeight="900"
          fill={`url(#${gp}-ekNumOne)`}
          stroke="#FFFFFF"
          strokeWidth="3"
          paintOrder="stroke"
        >
          1
        </text>
        {/* 3D Extruded "एक" */}
        <text
          x="82"
          y="100"
          textAnchor="middle"
          fontSize="38"
          fontWeight="900"
          fill="#064E3B"
        >
          एक
        </text>
        <text
          x="80"
          y="97"
          textAnchor="middle"
          fontSize="38"
          fontWeight="900"
          fill={`url(#${gp}-ekNumTeal)`}
          stroke="#E6FFFA"
          strokeWidth="1.5"
          paintOrder="stroke"
        >
          एक
        </text>
        {/* 3D Extruded "नंबर" */}
        <text
          x="82"
          y="141"
          textAnchor="middle"
          fontSize="41"
          fontWeight="900"
          fill="#064E3B"
        >
          नंबर
        </text>
        <text
          x="80"
          y="138"
          textAnchor="middle"
          fontSize="41"
          fontWeight="900"
          fill={`url(#${gp}-ekNumTeal)`}
          stroke="#E6FFFA"
          strokeWidth="1.5"
          paintOrder="stroke"
        >
          नंबर
        </text>
      </svg>
    ),
  },
  {
    id: 'st-super-wah-chhan',
    category: 'super',
    label: 'वाह छान',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        {/* Deep Navy Splash Cloud */}
        <path
          d="M36 52C30 33 52 22 72 26c16-10 46-7 50 14 14 6 16 26 6 38 14 12 15 39-3 50-12 8-30 5-41-2-14 9-36 8-45-8-14-4-20-23-9-36-9-9-7-23 6-30z"
          fill="#073768"
        />
        {/* Outer Comic Motion Arcs */}
        <path
          d="M31 38c-6 7-8 16-5 25M128 24c7 5 11 13 11 22M138 122c-3 9-10 16-19 20M19 88c3-7 8-12 14-15"
          fill="none"
          stroke="#073768"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Tilted Neon Yellow + Cyan Glow "वाह" */}
        <g transform="rotate(-11 78 66)">
          <text
            x="78"
            y="72"
            textAnchor="middle"
            fontSize="40"
            fontWeight="900"
            fill="#FFF200"
            stroke="#00AEEF"
            strokeWidth="5.5"
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            वाह
          </text>
        </g>
        {/* Bold Neon Yellow + Cyan Glow "छान" */}
        <g transform="rotate(-8 84 118)">
          <text
            x="84"
            y="122"
            textAnchor="middle"
            fontSize="43"
            fontWeight="900"
            fill="#FFF200"
            stroke="#00AEEF"
            strokeWidth="5.5"
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            छान
          </text>
        </g>
      </svg>
    ),
  },
  {
    id: 'st-super-mast',
    category: 'super',
    label: 'मस्त',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        {/* Voluminous Lavender-Purple Hair Back */}
        <path
          d="M34 98C26 62 42 22 80 22s54 40 46 76c-8 10-22 14-46 14s-38-4-46-14z"
          fill="#BD5BFF"
        />
        <path
          d="M42 36c12-10 26-14 38-14 15 0 30 6 40 18-8-5-22-9-38-8-16 1-29 6-40 4z"
          fill="#D896FF"
        />
        {/* Warm Face */}
        <path
          d="M53 56c0-16 12-26 27-26s27 10 27 26c0 21-11 38-27 38S53 77 53 56z"
          fill="#E5985E"
        />
        {/* Hair Front Waves */}
        <path
          d="M50 54c4-14 18-22 32-20 14 2 24 12 27 24 4-16-9-34-29-34-21 0-35 16-30 30z"
          fill="#A838F5"
        />
        {/* Expressive Arched Brows & Eyes */}
        <path
          d="M60 52c4-3 9-3 13 0M87 52c4-3 9-3 13 0"
          fill="none"
          stroke="#1E1B4B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <ellipse cx="67" cy="60" rx="4.2" ry="2.8" fill="#1E1B4B" />
        <ellipse cx="93" cy="60" rx="4.2" ry="2.8" fill="#1E1B4B" />
        <circle cx="68.2" cy="59.2" r="1" fill="#FFFFFF" />
        <circle cx="94.2" cy="59.2" r="1" fill="#FFFFFF" />
        {/* Nose */}
        <path
          d="M78 68c1.5 2 3.5 2 5 0"
          fill="none"
          stroke="#9A5226"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Surprised Happy Open "O" Mouth */}
        <ellipse cx="80.5" cy="80" rx="6.5" ry="7.5" fill="#9F1239" />
        <ellipse cx="80.5" cy="82.5" rx="4.2" ry="3.6" fill="#FB7185" />
        <ellipse
          cx="80.5"
          cy="80"
          rx="6.5"
          ry="7.5"
          fill="none"
          stroke="#F43F5E"
          strokeWidth="2.2"
        />
        {/* Cupped Hands on Cheeks */}
        <path
          d="M52 72c4 6 8 15 10 24l-10 2c-3-9-4-18 0-26zM108 72c-4 6-8 15-10 24l10 2c3-9 4-18 0-26z"
          fill="#DC8B50"
          stroke="#B46530"
          strokeWidth="1.2"
        />
        {/* Bold Navy Shirorekha Ribbon + Vibrant Purple "मस्त" */}
        <rect x="24" y="96" width="112" height="10" rx="2.5" fill="#0B1354" />
        <text
          x="80"
          y="138"
          textAnchor="middle"
          fontSize="49"
          fontWeight="900"
          fill="#6E00FF"
          stroke="#FFFFFF"
          strokeWidth="2"
          paintOrder="stroke"
        >
          मस्त
        </text>
      </svg>
    ),
  },
  {
    id: 'st-super-lai-bhari',
    category: 'super',
    label: 'लै भारी',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        {/* Mint-Turquoise Backdrop Block & Contours */}
        <rect x="22" y="42" width="116" height="94" rx="10" fill="#1CE8B5" />
        <circle cx="62" cy="36" r="16" fill="#1CE8B5" />
        <circle cx="116" cy="134" r="14" fill="#1CE8B5" />
        {/* Bold Berry-Magenta Marathi "लै" */}
        <text
          x="65"
          y="86"
          textAnchor="middle"
          fontSize="50"
          fontWeight="900"
          fill="#C40D68"
          stroke="#1CE8B5"
          strokeWidth="3"
          paintOrder="stroke"
        >
          लै
        </text>
        {/* Bold Berry-Magenta Marathi "भारी" */}
        <text
          x="82"
          y="134"
          textAnchor="middle"
          fontSize="52"
          fontWeight="900"
          fill="#C40D68"
          stroke="#67F5D4"
          strokeWidth="2.5"
          paintOrder="stroke"
        >
          भारी
        </text>
      </svg>
    ),
  },
  {
    id: 'st-super-heart-eyes',
    category: 'super',
    label: 'सुपर 😍',
    renderSvg: (gp) => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-superPurpleGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9333EA" />
            <stop offset="50%" stopColor="#C026D3" />
            <stop offset="100%" stopColor="#6B21A8" />
          </linearGradient>
        </defs>
        {/* Golden Emoji Peeking Over Top Bar */}
        <circle cx="96" cy="52" r="24" fill="#FFB800" />
        {/* Left Pink-Red 3D Heart Eye */}
        <path
          d="M83 51s-12-7-12-15c0-4.5 3.6-7.8 7.5-7.8 2.6 0 4.5 1.4 4.5 3.4 0-2 1.9-3.4 4.5-3.4 3.9 0 7.5 3.3 7.5 7.8 0 8-12 15-12 15z"
          fill="#F43F5E"
        />
        {/* Right Pink-Red 3D Heart Eye */}
        <path
          d="M111 51s-12-7-12-15c0-4.5 3.6-7.8 7.5-7.8 2.6 0 4.5 1.4 4.5 3.4 0-2 1.9-3.4 4.5-3.4 3.9 0 7.5 3.3 7.5 7.8 0 8-12 15-12 15z"
          fill="#E11D48"
        />
        {/* Wide Striped Purple Shirorekha Bar */}
        <rect x="20" y="70" width="120" height="8.5" rx="2" fill={`url(#${gp}-superPurpleGrad)`} />
        <line x1="22" y1="74" x2="138" y2="74" stroke="#F59E0B" strokeWidth="1.4" opacity="0.65" />
        {/* Bold Purple "सुपर" */}
        <text
          x="80"
          y="122"
          textAnchor="middle"
          fontSize="54"
          fontWeight="900"
          fill={`url(#${gp}-superPurpleGrad)`}
        >
          सुपर
        </text>
      </svg>
    ),
  },
  {
    id: 'st-super-star-eyes',
    category: 'super',
    label: 'सुपर! 🤩',
    renderSvg: (gp) => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-superBangGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="55%" stopColor="#DB2777" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>
        {/* 4-Point Sparkle Stars */}
        <path
          d="M52 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7zM30 62l2.5 5.5 5.5 2.5-5.5 2.5L30 78l-2.5-5.5L22 70l5.5-2.5L30 62z"
          fill="#F59E0B"
          stroke="#78350F"
          strokeWidth="1"
        />
        <circle cx="58" cy="54" r="2.8" fill="#FBBF24" stroke="#78350F" strokeWidth="1" />
        {/* Grinning Star-Struck Emoji */}
        <circle
          cx="104"
          cy="58"
          r="33"
          fill="#FACC15"
          stroke="#1E1B4B"
          strokeWidth="2.5"
        />
        {/* White Big Grin */}
        <path
          d="M80 63c6 18 36 20 46 3-14 4-32 3-46-3z"
          fill="#FFFFFF"
          stroke="#1E1B4B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Blue Star Eyes */}
        <polygon
          points="90,30 94,40 104,41 96,48 98,58 90,52 82,58 84,48 76,41 86,40"
          fill="#0284C7"
          stroke="#1E1B4B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon
          points="121,32 125,42 135,43 127,50 129,60 121,54 113,60 115,50 107,43 117,42"
          fill="#0284C7"
          stroke="#1E1B4B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* 3D Extruded "सुपर!" */}
        <g transform="rotate(4 78 122)">
          <text
            x="80"
            y="129"
            textAnchor="middle"
            fontSize="46"
            fontWeight="900"
            fill="#1E1B4B"
          >
            सुपर!
          </text>
          <text
            x="77"
            y="126"
            textAnchor="middle"
            fontSize="46"
            fontWeight="900"
            fill={`url(#${gp}-superBangGrad)`}
            stroke="#1E1B4B"
            strokeWidth="2"
            paintOrder="stroke"
          >
            सुपर!
          </text>
        </g>
      </svg>
    ),
  },
  {
    id: 'st-super-kadak',
    category: 'super',
    label: 'कडक 🔥',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <path
          d="M82 16c10 18-4 28 8 42 10-8 14-20 12-30 18 14 26 40 14 62-10 18-32 26-52 18-20-8-28-32-16-52 6 8 14 10 18 4-2-16 6-32 16-44z"
          fill="#FF5722"
        />
        <path
          d="M82 40c6 12-2 20 6 28 6-5 8-12 8-18 10 10 14 26 6 40-6 10-20 14-32 10-12-4-16-18-8-30 4 4 8 6 11 2-1-10 3-22 9-32z"
          fill="#FFC107"
        />
        <text
          x="82"
          y="130"
          textAnchor="middle"
          fontSize="46"
          fontWeight="900"
          fill="#7F1D1D"
        >
          कडक!
        </text>
        <text
          x="79"
          y="127"
          textAnchor="middle"
          fontSize="46"
          fontWeight="900"
          fill="#FEF08A"
          stroke="#DC2626"
          strokeWidth="5"
          paintOrder="stroke"
        >
          कडक!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-super-jhakaas',
    category: 'super',
    label: 'झक्कास 😎',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="54" r="30" fill="#FBBF24" stroke="#1E1B4B" strokeWidth="2.5" />
        {/* Cool Sunglasses */}
        <path d="M50 46h60l-4 14H90l-4-8h-12l-4 8H54l-4-14z" fill="#111827" />
        <path d="M55 49h16l-3 7H55zM89 49h16l-3 7H89z" fill="#38BDF8" opacity="0.55" />
        <path
          d="M68 68c6 6 18 6 24 0"
          fill="none"
          stroke="#1E1B4B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="20" y="92" width="120" height="44" rx="14" fill="#4F46E5" />
        <text
          x="80"
          y="124"
          textAnchor="middle"
          fontSize="37"
          fontWeight="900"
          fill="#FDE047"
          stroke="#1E1B4B"
          strokeWidth="3"
          paintOrder="stroke"
        >
          झक्कास
        </text>
      </svg>
    ),
  },
  {
    id: 'st-super-jabardast',
    category: 'super',
    label: 'जबरदस्त ⚡',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <polygon
          points="86,14 60,64 82,64 70,104 106,50 84,50"
          fill="#FACC15"
          stroke="#EA580C"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="14" y="92" width="132" height="46" rx="14" fill="#0F172A" />
        <text
          x="80"
          y="125"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#38BDF8"
          stroke="#FFFFFF"
          strokeWidth="2"
          paintOrder="stroke"
        >
          जबरदस्त!
        </text>
      </svg>
    ),
  },

  // =========================================================================
  // 2. हास्य (FUNNY / LAUGH)
  // =========================================================================
  {
    id: 'st-hasya-hahaha',
    category: 'hasya',
    label: 'हाहाहा 😂',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="56" r="32" fill="#FACC15" stroke="#92400E" strokeWidth="2.5" />
        <path
          d="M62 46c4-5 10-5 14 0M84 46c4-5 10-5 14 0"
          fill="none"
          stroke="#78350F"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M60 58h40c-2 16-12 22-20 22s-18-6-20-22z" fill="#991B1B" />
        <path d="M63 58h34v5H63z" fill="#FFFFFF" />
        {/* Joy Tears */}
        <ellipse cx="46" cy="60" rx="6" ry="10" fill="#38BDF8" transform="rotate(25 46 60)" />
        <ellipse cx="114" cy="60" rx="6" ry="10" fill="#38BDF8" transform="rotate(-25 114 60)" />
        <text
          x="80"
          y="128"
          textAnchor="middle"
          fontSize="40"
          fontWeight="900"
          fill="#EC4899"
          stroke="#1E1B4B"
          strokeWidth="4"
          paintOrder="stroke"
        >
          हाहाहा!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-hasya-kay-rao',
    category: 'hasya',
    label: 'काय राव!',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <path
          d="M24 54C24 30 52 22 80 24c30-2 56 10 56 32 0 18-10 34-26 42 8 18-8 38-34 38-28 0-52-14-52-40 0-16 4-28 0-42z"
          fill="#FEF08A"
          stroke="#CA8A04"
          strokeWidth="3"
        />
        <text
          x="80"
          y="76"
          textAnchor="middle"
          fontSize="38"
          fontWeight="900"
          fill="#7C2D12"
        >
          काय
        </text>
        <text
          x="80"
          y="118"
          textAnchor="middle"
          fontSize="42"
          fontWeight="900"
          fill="#EA580C"
        >
          राव! 🤭
        </text>
      </svg>
    ),
  },
  {
    id: 'st-hasya-lotpot',
    category: 'hasya',
    label: 'हसून लोटपोट 🤣',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <g transform="rotate(-18 80 54)">
          <circle cx="80" cy="54" r="30" fill="#FBBF24" stroke="#78350F" strokeWidth="2.5" />
          <path d="M63 45l10 5-10 5M97 45l-10 5 10 5" fill="none" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <path d="M62 60h36c-3 14-11 18-18 18s-15-4-18-18z" fill="#DC2626" />
        </g>
        <rect x="16" y="96" width="128" height="42" rx="14" fill="#F97316" />
        <text
          x="80"
          y="126"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#FFFFFF"
        >
          लोटपोट!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-hasya-full-comedy',
    category: 'hasya',
    label: 'फुल कॉमेडी',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="20" y="28" width="120" height="104" rx="22" fill="#EC4899" />
        <circle cx="38" cy="44" r="6" fill="#FDE047" />
        <circle cx="124" cy="114" r="7" fill="#38BDF8" />
        <text x="80" y="74" textAnchor="middle" fontSize="34" fontWeight="900" fill="#FEF08A">
          फुल
        </text>
        <text x="80" y="114" textAnchor="middle" fontSize="36" fontWeight="900" fill="#FFFFFF">
          कॉमेडी!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-hasya-bhannat',
    category: 'hasya',
    label: 'भन्नाट!',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <polygon
          points="80,14 96,36 124,26 118,54 146,66 124,86 138,112 108,114 98,142 78,122 54,140 50,112 20,108 38,84 18,60 46,52 44,24 68,38"
          fill="#FACC15"
          stroke="#DC2626"
          strokeWidth="3"
        />
        <text
          x="80"
          y="92"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#7C2D12"
        >
          भन्नाट!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-hasya-gammat',
    category: 'hasya',
    label: 'गंमत केली 😜',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="54" r="30" fill="#FDE047" stroke="#854D0E" strokeWidth="2.5" />
        <circle cx="68" cy="48" r="4" fill="#1E293B" />
        <path d="M86 48c4-4 9-4 13 0" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        <path d="M66 62c6 8 22 8 28 0" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        <path d="M74 66h12v11a6 6 0 0 1-12 0V66z" fill="#FB7185" stroke="#BE123C" strokeWidth="1.8" />
        <text
          x="80"
          y="126"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#7C3AED"
          stroke="#FDE047"
          strokeWidth="3"
          paintOrder="stroke"
        >
          गंमत केली!
        </text>
      </svg>
    ),
  },

  // =========================================================================
  // 3. प्रेम (LOVE)
  // =========================================================================
  {
    id: 'st-prem-khup-prem',
    category: 'prem',
    label: 'खूप प्रेम ❤️',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <path
          d="M80 112S32 82 32 50c0-16 13-28 28-28 9 0 16 5 20 12 4-7 11-12 20-12 15 0 28 12 28 28 0 32-48 62-48 62z"
          fill="#F43F5E"
        />
        <circle cx="54" cy="42" r="6" fill="#FDA4AF" opacity="0.7" />
        <text
          x="80"
          y="136"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#BE123C"
          stroke="#FFE4E6"
          strokeWidth="4"
          paintOrder="stroke"
        >
          खूप प्रेम
        </text>
      </svg>
    ),
  },
  {
    id: 'st-prem-dil-se',
    category: 'prem',
    label: 'दिल से 💖',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="78" r="56" fill="#FDF2F8" stroke="#F472B6" strokeWidth="3" />
        <path
          d="M80 76S54 58 54 41c0-9 7-15 15-15 5 0 9 3 11 7 2-4 6-7 11-7 8 0 15 6 15 15 0 17-26 35-26 35z"
          fill="#EC4899"
        />
        <text x="80" y="118" textAnchor="middle" fontSize="38" fontWeight="900" fill="#DB2777">
          दिल से
        </text>
      </svg>
    ),
  },
  {
    id: 'st-prem-khup-cute',
    category: 'prem',
    label: 'खूप क्यूट 🥰',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="56" r="30" fill="#FDE047" stroke="#B45309" strokeWidth="2.2" />
        <circle cx="62" cy="60" r="6" fill="#FB7185" opacity="0.65" />
        <circle cx="98" cy="60" r="6" fill="#FB7185" opacity="0.65" />
        <path d="M66 49c3-3 7-3 10 0M84 49c3-3 7-3 10 0" fill="none" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M69 63c5 6 17 6 22 0" fill="none" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
        <text x="40" y="40" fontSize="18">💖</text>
        <text x="108" y="42" fontSize="18">💕</text>
        <text
          x="80"
          y="126"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#E11D48"
        >
          खूप क्यूट!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-prem-love-you',
    category: 'prem',
    label: 'लव्ह यू 💕',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="34" width="124" height="92" rx="26" fill="#FB7185" />
        <text x="80" y="76" textAnchor="middle" fontSize="34" fontWeight="900" fill="#FFFFFF">
          लव्ह यू
        </text>
        <text x="80" y="112" textAnchor="middle" fontSize="28">
          💖✨💖
        </text>
      </svg>
    ),
  },
  {
    id: 'st-prem-kalij',
    category: 'prem',
    label: 'माझं काळीज 💘',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <path
          d="M80 96S42 72 42 46c0-13 10-22 22-22 7 0 13 4 16 9 3-5 9-9 16-9 12 0 22 9 22 22 0 26-38 50-38 50z"
          fill="#E11D48"
        />
        <line x1="28" y1="78" x2="132" y2="32" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
        <text
          x="80"
          y="132"
          textAnchor="middle"
          fontSize="33"
          fontWeight="900"
          fill="#9F1239"
        >
          माझं काळीज
        </text>
      </svg>
    ),
  },
  {
    id: 'st-prem-god-smile',
    category: 'prem',
    label: 'गोड स्माईल 🌹',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="28" width="124" height="104" rx="24" fill="#FFF1F2" stroke="#FB7185" strokeWidth="3" />
        <text x="80" y="72" textAnchor="middle" fontSize="34" fontWeight="900" fill="#BE123C">
          गोड
        </text>
        <text x="80" y="114" textAnchor="middle" fontSize="34" fontWeight="900" fill="#E11D48">
          स्माईल 🌹
        </text>
      </svg>
    ),
  },

  // =========================================================================
  // 4. दुखी (SAD)
  // =========================================================================
  {
    id: 'st-dukhi-are-yaar',
    category: 'dukhi',
    label: 'अरे यार 😢',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="56" r="30" fill="#FDE047" stroke="#92400E" strokeWidth="2.4" />
        <circle cx="69" cy="50" r="3.8" fill="#1E293B" />
        <circle cx="91" cy="50" r="3.8" fill="#1E293B" />
        <path d="M68 70c6-7 18-7 24 0" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        <path d="M96 58c4 8 4 14 0 16-4-2-4-8 0-16z" fill="#38BDF8" />
        <text
          x="80"
          y="126"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#1D4ED8"
        >
          अरे यार...
        </text>
      </svg>
    ),
  },
  {
    id: 'st-dukhi-miss-you',
    category: 'dukhi',
    label: 'मिस यू 🥺',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="20" y="28" width="120" height="104" rx="24" fill="#EEF2FF" stroke="#6366F1" strokeWidth="3" />
        <text x="80" y="70" textAnchor="middle" fontSize="36">
          🥺💙
        </text>
        <text x="80" y="114" textAnchor="middle" fontSize="38" fontWeight="900" fill="#4338CA">
          मिस यू
        </text>
      </svg>
    ),
  },
  {
    id: 'st-dukhi-dil-tutla',
    category: 'dukhi',
    label: 'दिल तुटलं 💔',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <path
          d="M80 98S38 72 38 45c0-13 10-23 23-23 7 0 14 4 19 11 5-7 12-11 19-11 13 0 23 10 23 23 0 27-42 53-42 53z"
          fill="#E11D48"
        />
        <polyline
          points="80,32 72,50 86,62 74,80 80,98"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <text x="80" y="132" textAnchor="middle" fontSize="34" fontWeight="900" fill="#334155">
          दिल तुटलं
        </text>
      </svg>
    ),
  },
  {
    id: 'st-dukhi-jau-de',
    category: 'dukhi',
    label: 'जाऊ दे 😔',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="20" y="34" width="120" height="92" rx="22" fill="#334155" />
        <text x="80" y="76" textAnchor="middle" fontSize="34" fontWeight="900" fill="#93C5FD">
          जाऊ दे...
        </text>
        <text x="80" y="110" textAnchor="middle" fontSize="26">
          😔💭
        </text>
      </svg>
    ),
  },
  {
    id: 'st-dukhi-udas',
    category: 'dukhi',
    label: 'उदास 🌧️',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <path
          d="M46 72a20 20 0 0 1 6-39 26 26 0 0 1 50 4 18 18 0 0 1 12 35H46z"
          fill="#64748B"
        />
        <line x1="58" y1="80" x2="52" y2="94" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="80" y1="80" x2="74" y2="94" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="102" y1="80" x2="96" y2="94" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        <text x="80" y="132" textAnchor="middle" fontSize="38" fontWeight="900" fill="#475569">
          उदास
        </text>
      </svg>
    ),
  },
  {
    id: 'st-dukhi-sorry',
    category: 'dukhi',
    label: 'सॉरी यार 🙏',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="28" width="124" height="104" rx="24" fill="#F0F9FF" stroke="#0284C7" strokeWidth="3" />
        <text x="80" y="70" textAnchor="middle" fontSize="34">
          🙏🥺
        </text>
        <text x="80" y="114" textAnchor="middle" fontSize="35" fontWeight="900" fill="#0369A1">
          सॉरी यार
        </text>
      </svg>
    ),
  },

  // =========================================================================
  // 5. राग (ANGRY)
  // =========================================================================
  {
    id: 'st-raag-gapp-bas',
    category: 'raag',
    label: 'गप्प बस! 😠',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="54" r="30" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.5" />
        <path d="M60 42l14 6M100 42l-14 6" stroke="#1E1B4B" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="69" cy="52" r="3.6" fill="#1E1B4B" />
        <circle cx="91" cy="52" r="3.6" fill="#1E1B4B" />
        <path d="M68 69c6-5 18-5 24 0" fill="none" stroke="#1E1B4B" strokeWidth="3.2" strokeLinecap="round" />
        <text
          x="80"
          y="126"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#DC2626"
          stroke="#FEF08A"
          strokeWidth="3"
          paintOrder="stroke"
        >
          गप्प बस!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-raag-doka-firla',
    category: 'raag',
    label: 'डोकं फिरलं! 🤬',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <polygon
          points="80,14 98,34 128,24 118,54 146,72 118,90 128,120 98,110 80,136 62,110 32,120 42,90 14,72 42,54 32,24 62,34"
          fill="#DC2626"
        />
        <text x="80" y="72" textAnchor="middle" fontSize="31" fontWeight="900" fill="#FEF08A">
          डोकं
        </text>
        <text x="80" y="106" textAnchor="middle" fontSize="31" fontWeight="900" fill="#FFFFFF">
          फिरलं!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-raag-ja-tithun',
    category: 'raag',
    label: 'जा तिथून! 😤',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="16" y="34" width="128" height="92" rx="22" fill="#7F1D1D" />
        <text x="80" y="76" textAnchor="middle" fontSize="33" fontWeight="900" fill="#FCA5A5">
          जा तिथून!
        </text>
        <text x="80" y="112" textAnchor="middle" fontSize="28">
          😤💨
        </text>
      </svg>
    ),
  },
  {
    id: 'st-raag-full-raag',
    category: 'raag',
    label: 'फुल राग 🔥',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="28" width="124" height="104" rx="24" fill="#FEF2F2" stroke="#EF4444" strokeWidth="3.5" />
        <text x="80" y="70" textAnchor="middle" fontSize="34">
          😡🔥
        </text>
        <text x="80" y="114" textAnchor="middle" fontSize="36" fontWeight="900" fill="#B91C1C">
          फुल राग!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-raag-nako-bolu',
    category: 'raag',
    label: 'नको बोलू!',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="54" r="28" fill="#FEE2E2" stroke="#DC2626" strokeWidth="5" />
        <line x1="60" y1="34" x2="100" y2="74" stroke="#DC2626" strokeWidth="5" />
        <text x="80" y="124" textAnchor="middle" fontSize="35" fontWeight="900" fill="#991B1B">
          नको बोलू!
        </text>
      </svg>
    ),
  },
  {
    id: 'st-raag-baghun-ghein',
    category: 'raag',
    label: 'बघून घेईन! 🤨',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="16" y="34" width="128" height="92" rx="20" fill="#F97316" />
        <text x="80" y="74" textAnchor="middle" fontSize="32" fontWeight="900" fill="#FFFFFF">
          बघून
        </text>
        <text x="80" y="112" textAnchor="middle" fontSize="32" fontWeight="900" fill="#FEF08A">
          घेईन! 🤨
        </text>
      </svg>
    ),
  },

  // =========================================================================
  // 6. नमस्कार (GREETINGS)
  // =========================================================================
  {
    id: 'st-namaskar-namaskar',
    category: 'namaskar',
    label: 'नमस्कार 🙏',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="54" r="30" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3" />
        <text x="80" y="66" textAnchor="middle" fontSize="36">
          🙏
        </text>
        <text
          x="80"
          y="124"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#D97706"
        >
          नमस्कार
        </text>
      </svg>
    ),
  },
  {
    id: 'st-namaskar-shubh-sakal',
    category: 'namaskar',
    label: 'शुभ सकाळ ☀️',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <circle cx="80" cy="54" r="24" fill="#FACC15" />
        <path
          d="M80 18v8M80 82v8M44 54h8M108 54h8M55 29l6 6M99 73l6 6M105 29l-6 6M61 73l-6 6"
          stroke="#F59E0B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <text x="80" y="126" textAnchor="middle" fontSize="35" fontWeight="900" fill="#EA580C">
          शुभ सकाळ
        </text>
      </svg>
    ),
  },
  {
    id: 'st-namaskar-shubh-ratri',
    category: 'namaskar',
    label: 'शुभ रात्री 🌙',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="26" width="124" height="108" rx="24" fill="#1E1B4B" />
        <path
          d="M92 38a20 20 0 1 0 14 34 16 16 0 1 1-14-34z"
          fill="#FDE047"
        />
        <circle cx="56" cy="48" r="2.5" fill="#FEF08A" />
        <circle cx="114" cy="46" r="2" fill="#FEF08A" />
        <text x="80" y="114" textAnchor="middle" fontSize="33" fontWeight="900" fill="#E0E7FF">
          शुभ रात्री
        </text>
      </svg>
    ),
  },
  {
    id: 'st-namaskar-ram-ram',
    category: 'namaskar',
    label: 'राम राम 🚩',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="34" width="124" height="92" rx="22" fill="#FFedd5" stroke="#EA580C" strokeWidth="3" />
        <text x="80" y="92" textAnchor="middle" fontSize="38" fontWeight="900" fill="#EA580C">
          राम राम
        </text>
      </svg>
    ),
  },
  {
    id: 'st-namaskar-swagat',
    category: 'namaskar',
    label: 'स्वागत आहे 🎉',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="16" y="30" width="128" height="100" rx="24" fill="#7C3AED" />
        <text x="80" y="74" textAnchor="middle" fontSize="32" fontWeight="900" fill="#FDE047">
          स्वागत
        </text>
        <text x="80" y="112" textAnchor="middle" fontSize="32" fontWeight="900" fill="#FFFFFF">
          आहे! 🎉
        </text>
      </svg>
    ),
  },
  {
    id: 'st-namaskar-dhanyavad',
    category: 'namaskar',
    label: 'धन्यवाद 🌸',
    renderSvg: () => (
      <svg viewBox="0 0 160 160" className="w-full h-full select-none" aria-hidden="true">
        <rect x="18" y="30" width="124" height="100" rx="24" fill="#ECFDF5" stroke="#10B981" strokeWidth="3" />
        <text x="80" y="70" textAnchor="middle" fontSize="32">
          🌸✨
        </text>
        <text x="80" y="112" textAnchor="middle" fontSize="35" fontWeight="900" fill="#047857">
          धन्यवाद!
        </text>
      </svg>
    ),
  },
  // =========================================================================
  // 7. HIGH-QUALITY PNG CHARACTER STICKER PACK (20 Stickers)
  // =========================================================================
  {
    id: 'st-png-super-boy',
    category: 'special',
    label: 'Super!',
    imageUrl: '/stickers/pack/super-boy.png',
  },
  {
    id: 'st-png-wow-girl',
    category: 'special',
    label: 'Wow!',
    imageUrl: '/stickers/pack/wow-girl.png',
  },
  {
    id: 'st-png-okay-girl',
    category: 'special',
    label: 'Okay',
    imageUrl: '/stickers/pack/okay-girl.png',
  },
  {
    id: 'st-png-love-you-boy',
    category: 'prem',
    label: 'Love You!',
    imageUrl: '/stickers/pack/love-you-boy.png',
  },
  {
    id: 'st-png-kiss-girl',
    category: 'prem',
    label: 'Flying Kiss',
    imageUrl: '/stickers/pack/kiss-girl.png',
  },
  {
    id: 'st-png-butterfly-boy',
    category: 'prem',
    label: 'Sweet Dream',
    imageUrl: '/stickers/pack/butterfly-boy.png',
  },
  {
    id: 'st-png-angry-boy',
    category: 'raag',
    label: 'Angry!',
    imageUrl: '/stickers/pack/angry-boy.png',
  },
  {
    id: 'st-png-angry-girl',
    category: 'raag',
    label: 'Angry Girl!',
    imageUrl: '/stickers/pack/angry-girl.png',
  },
  {
    id: 'st-png-trophy-boy',
    category: 'super',
    label: 'Champion',
    imageUrl: '/stickers/pack/trophy-boy.png',
  },
  {
    id: 'st-png-trophy-girl',
    category: 'super',
    label: 'Winner',
    imageUrl: '/stickers/pack/trophy-girl.png',
  },
  {
    id: 'st-png-strong-girl',
    category: 'super',
    label: 'Girl Power',
    imageUrl: '/stickers/pack/strong-girl.png',
  },
  {
    id: 'st-png-music-boy',
    category: 'hasya',
    label: 'Music Vibe',
    imageUrl: '/stickers/pack/music-boy.png',
  },
  {
    id: 'st-png-dance-girl',
    category: 'hasya',
    label: 'Dance Party',
    imageUrl: '/stickers/pack/dance-girl.png',
  },
  {
    id: 'st-png-singer-girl',
    category: 'hasya',
    label: 'Singer Star',
    imageUrl: '/stickers/pack/singer-girl.png',
  },
  {
    id: 'st-png-soccer-girl',
    category: 'super',
    label: 'Goal Girl',
    imageUrl: '/stickers/pack/soccer-girl.png',
  },
  {
    id: 'st-png-soccer-boy',
    category: 'super',
    label: 'Football Star',
    imageUrl: '/stickers/pack/soccer-boy.png',
  },
  {
    id: 'st-png-doraemon',
    category: 'cartoon',
    label: 'Doraemon',
    imageUrl: '/stickers/pack/doraemon.png',
  },
  {
    id: 'st-png-nobita',
    category: 'cartoon',
    label: 'Nobita',
    imageUrl: '/stickers/pack/nobita.png',
  },
  {
    id: 'st-png-shizuka',
    category: 'cartoon',
    label: 'Shizuka',
    imageUrl: '/stickers/pack/shizuka.png',
  },
  {
    id: 'st-png-tom-milk',
    category: 'cartoon',
    label: 'Tom Milk',
    imageUrl: '/stickers/pack/tom-milk.png',
  },
  // =========================================================================
  // 8. BIRTHDAY & SPECIAL ROMANTIC PNG STICKER PACK (9 High-Quality PNGs)
  // =========================================================================
  {
    id: 'st-png-bday-happy-banner',
    category: 'birthday',
    label: 'Happy Birthday!',
    imageUrl: '/stickers/pack/bday-happy-banner.png',
  },
  {
    id: 'st-png-bday-couple-cake',
    category: 'birthday',
    label: 'Birthday Cake',
    imageUrl: '/stickers/pack/bday-couple-cake.png',
  },
  {
    id: 'st-png-bday-party-couple',
    category: 'birthday',
    label: 'Party Time!',
    imageUrl: '/stickers/pack/bday-party-couple.png',
  },
  {
    id: 'st-png-bday-gift-kiss',
    category: 'birthday',
    label: 'Birthday Gift',
    imageUrl: '/stickers/pack/bday-gift-kiss.png',
  },
  {
    id: 'st-png-bday-tom-cake',
    category: 'birthday',
    label: 'Tom Birthday',
    imageUrl: '/stickers/pack/bday-tom-cake.png',
  },
  {
    id: 'st-png-bday-jerry-cake',
    category: 'birthday',
    label: 'Jerry Cake',
    imageUrl: '/stickers/pack/bday-jerry-cake.png',
  },
  {
    id: 'st-png-scooter-couple',
    category: 'prem',
    label: 'Scooter Ride',
    imageUrl: '/stickers/pack/scooter-couple.png',
  },
  {
    id: 'st-png-umbrella-kiss',
    category: 'prem',
    label: 'Rain Kiss',
    imageUrl: '/stickers/pack/umbrella-kiss.png',
  },
  {
    id: 'st-png-come-to-me',
    category: 'prem',
    label: 'Come to Me',
    imageUrl: '/stickers/pack/come-to-me.png',
  },
];

export interface StickerItem {
  id: number | string;
  url: string;
  type?: 'png' | 'webp' | 'gif' | string;
  name?: string;
  stickerTokenId?: string;
}

export const stickers: Record<string, StickerItem[]> = {
  "स्पेशल ✨": [
    { id: 201, url: "/stickers/pack/bday-happy-banner.png", type: "png", name: "Happy Birthday!", stickerTokenId: "st-png-bday-happy-banner" },
    { id: 202, url: "/stickers/pack/bday-couple-cake.png", type: "png", name: "Birthday Cake", stickerTokenId: "st-png-bday-couple-cake" },
    { id: 203, url: "/stickers/pack/bday-party-couple.png", type: "png", name: "Party Time!", stickerTokenId: "st-png-bday-party-couple" },
    { id: 204, url: "/stickers/pack/bday-gift-kiss.png", type: "png", name: "Birthday Gift", stickerTokenId: "st-png-bday-gift-kiss" },
    { id: 205, url: "/stickers/pack/bday-tom-cake.png", type: "png", name: "Tom Birthday", stickerTokenId: "st-png-bday-tom-cake" },
    { id: 206, url: "/stickers/pack/bday-jerry-cake.png", type: "png", name: "Jerry Cake", stickerTokenId: "st-png-bday-jerry-cake" },
    { id: 207, url: "/stickers/pack/scooter-couple.png", type: "png", name: "Scooter Ride", stickerTokenId: "st-png-scooter-couple" },
    { id: 208, url: "/stickers/pack/umbrella-kiss.png", type: "png", name: "Rain Kiss", stickerTokenId: "st-png-umbrella-kiss" },
    { id: 209, url: "/stickers/pack/come-to-me.png", type: "png", name: "Come to Me", stickerTokenId: "st-png-come-to-me" },
    { id: 101, url: "/stickers/pack/super-boy.png", type: "png", name: "Super!", stickerTokenId: "st-png-super-boy" },
    { id: 102, url: "/stickers/pack/wow-girl.png", type: "png", name: "Wow!", stickerTokenId: "st-png-wow-girl" },
    { id: 103, url: "/stickers/pack/okay-girl.png", type: "png", name: "Okay", stickerTokenId: "st-png-okay-girl" },
    { id: 104, url: "/stickers/pack/love-you-boy.png", type: "png", name: "Love You!", stickerTokenId: "st-png-love-you-boy" },
    { id: 105, url: "/stickers/pack/kiss-girl.png", type: "png", name: "Flying Kiss", stickerTokenId: "st-png-kiss-girl" },
    { id: 106, url: "/stickers/pack/angry-boy.png", type: "png", name: "Angry!", stickerTokenId: "st-png-angry-boy" },
    { id: 107, url: "/stickers/pack/angry-girl.png", type: "png", name: "Angry Girl!", stickerTokenId: "st-png-angry-girl" },
    { id: 108, url: "/stickers/pack/trophy-boy.png", type: "png", name: "Champion", stickerTokenId: "st-png-trophy-boy" },
    { id: 109, url: "/stickers/pack/trophy-girl.png", type: "png", name: "Winner", stickerTokenId: "st-png-trophy-girl" },
    { id: 110, url: "/stickers/pack/strong-girl.png", type: "png", name: "Girl Power", stickerTokenId: "st-png-strong-girl" },
    { id: 111, url: "/stickers/pack/music-boy.png", type: "png", name: "Music Vibe", stickerTokenId: "st-png-music-boy" },
    { id: 112, url: "/stickers/pack/dance-girl.png", type: "png", name: "Dance Party", stickerTokenId: "st-png-dance-girl" },
    { id: 113, url: "/stickers/pack/singer-girl.png", type: "png", name: "Singer Star", stickerTokenId: "st-png-singer-girl" },
    { id: 114, url: "/stickers/pack/butterfly-boy.png", type: "png", name: "Sweet Dream", stickerTokenId: "st-png-butterfly-boy" },
    { id: 115, url: "/stickers/pack/soccer-girl.png", type: "png", name: "Goal Girl", stickerTokenId: "st-png-soccer-girl" },
    { id: 116, url: "/stickers/pack/soccer-boy.png", type: "png", name: "Football Star", stickerTokenId: "st-png-soccer-boy" },
    { id: 117, url: "/stickers/pack/doraemon.png", type: "png", name: "Doraemon", stickerTokenId: "st-png-doraemon" },
    { id: 118, url: "/stickers/pack/nobita.png", type: "png", name: "Nobita", stickerTokenId: "st-png-nobita" },
    { id: 119, url: "/stickers/pack/shizuka.png", type: "png", name: "Shizuka", stickerTokenId: "st-png-shizuka" },
    { id: 120, url: "/stickers/pack/tom-milk.png", type: "png", name: "Tom Milk", stickerTokenId: "st-png-tom-milk" },
  ],
  "बर्थडे 🎂": [
    { id: 201, url: "/stickers/pack/bday-happy-banner.png", type: "png", name: "Happy Birthday!", stickerTokenId: "st-png-bday-happy-banner" },
    { id: 202, url: "/stickers/pack/bday-couple-cake.png", type: "png", name: "Birthday Cake", stickerTokenId: "st-png-bday-couple-cake" },
    { id: 203, url: "/stickers/pack/bday-party-couple.png", type: "png", name: "Party Time!", stickerTokenId: "st-png-bday-party-couple" },
    { id: 204, url: "/stickers/pack/bday-gift-kiss.png", type: "png", name: "Birthday Gift", stickerTokenId: "st-png-bday-gift-kiss" },
    { id: 205, url: "/stickers/pack/bday-tom-cake.png", type: "png", name: "Tom Birthday", stickerTokenId: "st-png-bday-tom-cake" },
    { id: 206, url: "/stickers/pack/bday-jerry-cake.png", type: "png", name: "Jerry Cake", stickerTokenId: "st-png-bday-jerry-cake" },
    { id: 207, url: "/stickers/pack/scooter-couple.png", type: "png", name: "Scooter Ride", stickerTokenId: "st-png-scooter-couple" },
    { id: 208, url: "/stickers/pack/umbrella-kiss.png", type: "png", name: "Rain Kiss", stickerTokenId: "st-png-umbrella-kiss" },
    { id: 209, url: "/stickers/pack/come-to-me.png", type: "png", name: "Come to Me", stickerTokenId: "st-png-come-to-me" },
  ],
  "सुपर": [
    { id: 101, url: "/stickers/pack/super-boy.png", type: "png", name: "Super!", stickerTokenId: "st-png-super-boy" },
    { id: 102, url: "/stickers/pack/wow-girl.png", type: "png", name: "Wow!", stickerTokenId: "st-png-wow-girl" },
    { id: 108, url: "/stickers/pack/trophy-boy.png", type: "png", name: "Champion", stickerTokenId: "st-png-trophy-boy" },
    { id: 109, url: "/stickers/pack/trophy-girl.png", type: "png", name: "Winner", stickerTokenId: "st-png-trophy-girl" },
    { id: 110, url: "/stickers/pack/strong-girl.png", type: "png", name: "Girl Power", stickerTokenId: "st-png-strong-girl" },
    { id: 115, url: "/stickers/pack/soccer-girl.png", type: "png", name: "Goal Girl", stickerTokenId: "st-png-soccer-girl" },
    { id: 116, url: "/stickers/pack/soccer-boy.png", type: "png", name: "Football Star", stickerTokenId: "st-png-soccer-boy" },
    { id: 1, url: "/stickers/super/1.webp", type: "webp", name: "1 एक नंबर", stickerTokenId: "st-super-ek-number" },
    { id: 2, url: "/stickers/super/2.webp", type: "webp", name: "वाह छान", stickerTokenId: "st-super-wah-chhan" },
    { id: 3, url: "/stickers/super/3.gif", type: "gif", name: "मस्त", stickerTokenId: "st-super-mast" },
    { id: 4, url: "/stickers/super/4.webp", type: "webp", name: "लय भारी", stickerTokenId: "st-super-lai-bhari" },
    { id: 5, url: "/stickers/super/5.webp", type: "webp", name: "सुपर", stickerTokenId: "st-super-heart-eyes" },
    { id: 6, url: "/stickers/super/6.webp", type: "webp", name: "सुपर!", stickerTokenId: "st-super-star-eyes" },
  ],
  "हास्य": [
    { id: 111, url: "/stickers/pack/music-boy.png", type: "png", name: "Music Vibe", stickerTokenId: "st-png-music-boy" },
    { id: 112, url: "/stickers/pack/dance-girl.png", type: "png", name: "Dance Party", stickerTokenId: "st-png-dance-girl" },
    { id: 113, url: "/stickers/pack/singer-girl.png", type: "png", name: "Singer Star", stickerTokenId: "st-png-singer-girl" },
    { id: 1, url: "/stickers/hasya/1.webp", type: "webp", name: "हाहाहा", stickerTokenId: "st-hasya-hahaha" },
    { id: 2, url: "/stickers/hasya/2.webp", type: "webp", name: "काय राव", stickerTokenId: "st-hasya-kay-rao" },
    { id: 3, url: "/stickers/hasya/3.webp", type: "webp", name: "हसू आवरत नाही", stickerTokenId: "st-hasya-lotpot" },
    { id: 4, url: "/stickers/hasya/4.webp", type: "webp", name: "फुल कॉमेडी", stickerTokenId: "st-hasya-full-comedy" },
    { id: 5, url: "/stickers/hasya/5.webp", type: "webp", name: "भन्नाट", stickerTokenId: "st-hasya-bhannat" },
    { id: 6, url: "/stickers/hasya/6.webp", type: "webp", name: "गम्मत", stickerTokenId: "st-hasya-gammat" },
  ],
  "प्रेम": [
    { id: 207, url: "/stickers/pack/scooter-couple.png", type: "png", name: "Scooter Ride", stickerTokenId: "st-png-scooter-couple" },
    { id: 208, url: "/stickers/pack/umbrella-kiss.png", type: "png", name: "Rain Kiss", stickerTokenId: "st-png-umbrella-kiss" },
    { id: 209, url: "/stickers/pack/come-to-me.png", type: "png", name: "Come to Me", stickerTokenId: "st-png-come-to-me" },
    { id: 104, url: "/stickers/pack/love-you-boy.png", type: "png", name: "Love You!", stickerTokenId: "st-png-love-you-boy" },
    { id: 105, url: "/stickers/pack/kiss-girl.png", type: "png", name: "Flying Kiss", stickerTokenId: "st-png-kiss-girl" },
    { id: 114, url: "/stickers/pack/butterfly-boy.png", type: "png", name: "Sweet Dream", stickerTokenId: "st-png-butterfly-boy" },
    { id: 1, url: "/stickers/prem/1.webp", type: "webp", name: "खूप प्रेम", stickerTokenId: "st-prem-khup-prem" },
    { id: 2, url: "/stickers/prem/2.webp", type: "webp", name: "दिल से", stickerTokenId: "st-prem-dil-se" },
    { id: 3, url: "/stickers/prem/3.webp", type: "webp", name: "खूप क्युट", stickerTokenId: "st-prem-khup-cute" },
    { id: 4, url: "/stickers/prem/4.webp", type: "webp", name: "लव्ह यू", stickerTokenId: "st-prem-love-you" },
    { id: 5, url: "/stickers/prem/5.webp", type: "webp", name: "काळिज", stickerTokenId: "st-prem-kalij" },
    { id: 6, url: "/stickers/prem/6.webp", type: "webp", name: "गोड स्माईल", stickerTokenId: "st-prem-god-smile" },
  ],
  "दुखी": [
    { id: 1, url: "/stickers/dukhi/1.webp", type: "webp", name: "अरे यार", stickerTokenId: "st-dukhi-are-yaar" },
    { id: 2, url: "/stickers/dukhi/2.webp", type: "webp", name: "मिस यू", stickerTokenId: "st-dukhi-miss-you" },
    { id: 3, url: "/stickers/dukhi/3.webp", type: "webp", name: "दिल तुटलं", stickerTokenId: "st-dukhi-dil-tutla" },
    { id: 4, url: "/stickers/dukhi/4.webp", type: "webp", name: "जाऊ दे", stickerTokenId: "st-dukhi-jau-de" },
    { id: 5, url: "/stickers/dukhi/5.webp", type: "webp", name: "खूप वाईट वाटलं", stickerTokenId: "st-dukhi-udas" },
    { id: 6, url: "/stickers/dukhi/6.webp", type: "webp", name: "सॉरी", stickerTokenId: "st-dukhi-sorry" },
  ],
  "राग": [
    { id: 106, url: "/stickers/pack/angry-boy.png", type: "png", name: "Angry!", stickerTokenId: "st-png-angry-boy" },
    { id: 107, url: "/stickers/pack/angry-girl.png", type: "png", name: "Angry Girl!", stickerTokenId: "st-png-angry-girl" },
    { id: 1, url: "/stickers/rag/1.webp", type: "webp", name: "गप्प बस!", stickerTokenId: "st-raag-gapp-bas" },
    { id: 2, url: "/stickers/rag/2.webp", type: "webp", name: "डोका फिरला", stickerTokenId: "st-raag-doka-firla" },
    { id: 3, url: "/stickers/rag/3.webp", type: "webp", name: "जा तिथून", stickerTokenId: "st-raag-ja-tithun" },
    { id: 4, url: "/stickers/rag/4.webp", type: "webp", name: "फुल राग", stickerTokenId: "st-raag-full-raag" },
    { id: 5, url: "/stickers/rag/5.webp", type: "webp", name: "नको बोलू!", stickerTokenId: "st-raag-nako-bolu" },
    { id: 6, url: "/stickers/rag/6.webp", type: "webp", name: "बघून घेईन!", stickerTokenId: "st-raag-baghun-ghein" },
  ],
  "कार्टून": [
    { id: 205, url: "/stickers/pack/bday-tom-cake.png", type: "png", name: "Tom Birthday", stickerTokenId: "st-png-bday-tom-cake" },
    { id: 206, url: "/stickers/pack/bday-jerry-cake.png", type: "png", name: "Jerry Cake", stickerTokenId: "st-png-bday-jerry-cake" },
    { id: 117, url: "/stickers/pack/doraemon.png", type: "png", name: "Doraemon", stickerTokenId: "st-png-doraemon" },
    { id: 118, url: "/stickers/pack/nobita.png", type: "png", name: "Nobita", stickerTokenId: "st-png-nobita" },
    { id: 119, url: "/stickers/pack/shizuka.png", type: "png", name: "Shizuka", stickerTokenId: "st-png-shizuka" },
    { id: 120, url: "/stickers/pack/tom-milk.png", type: "png", name: "Tom Milk", stickerTokenId: "st-png-tom-milk" },
  ],
  "नमस्कार": [
    { id: 103, url: "/stickers/pack/okay-girl.png", type: "png", name: "Okay", stickerTokenId: "st-png-okay-girl" },
    { id: 1, url: "/stickers/namaskar/1.webp", type: "webp", name: "नमस्कार 🙏", stickerTokenId: "st-namaskar-namaskar" },
    { id: 2, url: "/stickers/namaskar/2.webp", type: "webp", name: "शुभ सकाळ ☀️", stickerTokenId: "st-namaskar-shubh-sakal" },
    { id: 3, url: "/stickers/namaskar/3.webp", type: "webp", name: "शुभ रात्री 🌙", stickerTokenId: "st-namaskar-shubh-ratri" },
    { id: 4, url: "/stickers/namaskar/4.webp", type: "webp", name: "राम राम 🚩", stickerTokenId: "st-namaskar-ram-ram" },
    { id: 5, url: "/stickers/namaskar/5.webp", type: "webp", name: "स्वागत आहे 🎉", stickerTokenId: "st-namaskar-swagat" },
    { id: 6, url: "/stickers/namaskar/6.webp", type: "webp", name: "धन्यवाद 🌸", stickerTokenId: "st-namaskar-dhanyavad" },
  ],
};

const STICKER_MAP = new Map<string, RoomStickerItem>();
ROOM_STICKER_ITEMS.forEach((item) => {
  STICKER_MAP.set(item.id, item);
  if (item.imageUrl) {
    STICKER_MAP.set(item.imageUrl, item);
  }
});
// Also register numeric aliases and path aliases from stickers dictionary
Object.values(stickers).forEach((group) => {
  group.forEach((item) => {
    if (item.stickerTokenId && STICKER_MAP.has(item.stickerTokenId)) {
      const stickerObj = STICKER_MAP.get(item.stickerTokenId)!;
      if (!STICKER_MAP.has(String(item.id))) {
        STICKER_MAP.set(String(item.id), stickerObj);
      }
      if (!STICKER_MAP.has(`stk-${item.id}`)) {
        STICKER_MAP.set(`stk-${item.id}`, stickerObj);
      }
      if (item.url) {
        STICKER_MAP.set(item.url, stickerObj);
      }
    }
  });
});

export function parseRoomStickerToken(text: string): RoomStickerItem | null {
  if (!text) return null;
  const match = text.trim().match(STICKER_TOKEN_REGEX);
  if (!match) return null;
  return STICKER_MAP.get(match[1]) || null;
}

export function resolveStickerItem(
  tokenOrUrlOrId: string | null | undefined
): RoomStickerItem | null {
  if (!tokenOrUrlOrId) return null;
  const raw = tokenOrUrlOrId.trim();

  // 1. Direct match in STICKER_MAP
  if (STICKER_MAP.has(raw)) {
    return STICKER_MAP.get(raw)!;
  }

  // 2. Token match [[sticker:...]]
  const parsed = parseRoomStickerToken(raw);
  if (parsed) return parsed;

  // 3. Match by ID directly in ROOM_STICKER_ITEMS
  const byId = ROOM_STICKER_ITEMS.find((item) => item.id === raw);
  if (byId) return byId;

  // 4. URL path match /stickers/category/N
  const pathMatch = raw.match(/\/stickers\/([a-zA-Z0-9_-]+)\/(\d+)/i);
  if (pathMatch) {
    const category = pathMatch[1].toLowerCase();
    const num = parseInt(pathMatch[2], 10);
    const catMap: Record<string, string> = {
      super: 'super',
      hasya: 'hasya',
      prem: 'prem',
      dukhi: 'dukhi',
      rag: 'raag',
      raag: 'raag',
      namaskar: 'namaskar',
    };
    const targetCat = catMap[category];
    if (targetCat) {
      const catItems = ROOM_STICKER_ITEMS.filter((i) => i.category === targetCat);
      if (catItems[num - 1]) {
        return catItems[num - 1];
      }
    }
  }

  // 5. Match if raw contains a known sticker ID
  for (const item of ROOM_STICKER_ITEMS) {
    if (raw.includes(item.id)) {
      return item;
    }
  }

  return null;
}

export const RoomStickerArt: React.FC<{
  sticker: RoomStickerItem;
  className?: string;
}> = ({ sticker, className = 'w-full h-full' }) => {
  const rawId = useId();
  const safePrefix = `stk-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (sticker.imageUrl) {
    return (
      <img
        src={sticker.imageUrl}
        alt={sticker.label}
        className={`${className} object-contain select-none pointer-events-none`}
        decoding="async"
      />
    );
  }
  return sticker.renderSvg ? <>{sticker.renderSvg(safePrefix)}</> : null;
};

export interface StickerSendPayload {
  type: 'sticker';
  stickerUrl: string;
  text: string;
}

interface RoomStickerDrawerProps {
  onSelectSticker: (
    stickerToken: string,
    item: RoomStickerItem,
    stickerData?: StickerSendPayload
  ) => void;
}

const StickerImageTile: React.FC<{
  st: StickerItem;
  fallbackItem?: RoomStickerItem;
  onClick: () => void;
}> = ({ st, fallbackItem, onClick }) => {
  const isPng = st.type === 'png' || Boolean(fallbackItem?.imageUrl);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full h-[104px] flex items-center justify-center p-1.5 rounded-xl transition-transform active:scale-95 cursor-pointer shadow-sm hover:shadow ${
        isPng
          ? 'bg-slate-100/90 hover:bg-indigo-50/90 border border-slate-200/75'
          : 'bg-slate-50 hover:bg-slate-100'
      }`}
      title={st.name || `Sticker ${st.id}`}
    >
      {fallbackItem ? (
        <div className="w-full h-full flex items-center justify-center pointer-events-none select-none">
          <RoomStickerArt sticker={fallbackItem} />
        </div>
      ) : st.url ? (
        <img
          src={st.url}
          alt={st.name || `Sticker ${st.id}`}
          className="w-full h-full object-contain active:scale-95 select-none pointer-events-none"
          loading="lazy"
        />
      ) : (
        <span className="text-sm font-bold text-blue-600">{st.name || st.id}</span>
      )}
    </button>
  );
};

export const RoomStickerDrawer: React.FC<RoomStickerDrawerProps> = ({
  onSelectSticker,
}) => {
  const [activeTab, setActiveTab] = useState<string>("स्पेशल ✨");
  const [animatingStickerId, setAnimatingStickerId] = useState<number | string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const sendSticker = (st: StickerItem) => {
    if (animatingStickerId) return;
    playSound('click');
    setAnimatingStickerId(st.id);

    timeoutRef.current = window.setTimeout(() => {
      const tokenId = st.stickerTokenId || String(st.id);
      const matchingItem =
        ROOM_STICKER_ITEMS.find((r) => r.id === st.stickerTokenId) ||
        ROOM_STICKER_ITEMS.find((r) => r.id === tokenId) ||
        ROOM_STICKER_ITEMS[0];
      const token = buildRoomStickerMessageToken(matchingItem.id);
      onSelectSticker(token, matchingItem, {
        type: 'sticker',
        stickerUrl: matchingItem.id,
        text: token,
      });
      setAnimatingStickerId(null);
    }, 150);
  };

  const currentStickers = stickers[activeTab] || [];

  return (
    <div className="bg-white h-[280px] w-full border-t border-slate-200 select-none shadow-2xl flex flex-col">
      {/* Tabs */}
      <div className="flex gap-5 overflow-x-auto border-b border-slate-200 px-4 bg-white shrink-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {Object.keys(stickers).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              playSound('click');
              setActiveTab(tab);
            }}
            className={`py-3 px-1 text-[14px] font-bold whitespace-nowrap transition-colors cursor-pointer relative ${
              activeTab === tab
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-500"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Stickers Grid */}
      <div className="grid grid-cols-3 gap-2.5 p-3 overflow-y-auto flex-1">
        {currentStickers.map((st) => {
          const matchingFallback = ROOM_STICKER_ITEMS.find(
            (item) => item.id === st.stickerTokenId
          );
          return (
            <StickerImageTile
              key={`${activeTab}-${st.stickerTokenId || st.id}`}
              st={st}
              fallbackItem={matchingFallback}
              onClick={() => sendSticker(st)}
            />
          );
        })}
      </div>
    </div>
  );
};
