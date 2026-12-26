import React, { useState, useRef, useEffect, useId } from 'react';
import { motion } from 'framer-motion';
import { playSound } from '../lib/sounds';
import {
  STICKER_CATEGORIES,
  StickerCategoryId,
  ROOM_STICKER_ITEMS,
  RoomStickerArt,
  buildRoomStickerMessageToken,
  RoomStickerItem,
} from './RoomStickerDrawer';

export interface AudioEmojiItem {
  id: string;
  soundKey: string;
  name: string;
  renderSvg: (prefix: string) => React.ReactNode;
}

export const AUDIO_EMOJI_ITEMS: AudioEmojiItem[] = [
  // 1. Sleepy / Snore (Yellow face, shut curved eyes, open mouth, blue snot bubble, tuft of hair)
  {
    id: 'sleepy',
    soundKey: 'sleepy',
    name: 'Sleepy Snore',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-sleepyGrad`} cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#FFF36D" />
            <stop offset="65%" stopColor="#FFCC00" />
            <stop offset="100%" stopColor="#F5A600" />
          </radialGradient>
          <radialGradient id={`${gp}-bubbleGrad`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#E0F7FF" />
            <stop offset="50%" stopColor="#80D8FF" />
            <stop offset="100%" stopColor="#00B0FF" />
          </radialGradient>
        </defs>
        {/* Tuft of Hair on Top Left */}
        <path
          d="M44 14C42 8 38 4 33 2c3 7 8 10 11 12z"
          fill="#F5A600"
        />
        <path
          d="M48 15C48 9 44 4 38 1c4 8 8 12 10 14z"
          fill="#FFCC00"
        />
        {/* Main Yellow Head */}
        <circle cx="50" cy="52" r="42" fill={`url(#${gp}-sleepyGrad)`} />
        {/* Closed Sleeping Eyes */}
        <path
          d="M26 49c3 4 8 4 12 0"
          fill="none"
          stroke="#3E2723"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M62 49c3 4 8 4 12 0"
          fill="none"
          stroke="#3E2723"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Sleeping Eyebrows */}
        <path
          d="M27 41c3-2 7-2 10 0"
          fill="none"
          stroke="#4E342E"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M63 41c3-2 7-2 10 0"
          fill="none"
          stroke="#4E342E"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Dark Open Snoring Mouth */}
        <ellipse cx="50" cy="68" rx="8.5" ry="9" fill="#212121" />
        {/* Translucent Snot / Drool Bubble Dripping from Mouth */}
        <path
          d="M49 68c0 0-4 12-3 18 1 5 7 5 8 0 1-6-3-18-3-18"
          fill={`url(#${gp}-bubbleGrad)`}
          opacity="0.9"
        />
        {/* Bubble Specular Highlight */}
        <ellipse cx="52" cy="80" rx="1.6" ry="3.2" fill="#FFFFFF" opacity="0.85" />
      </svg>
    ),
  },

  // 2. Laughing / Grin (Yellow face, tuft of hair, open wide laughing mouth with teeth & tongue, joyful side glance)
  {
    id: 'laugh',
    soundKey: 'laugh',
    name: 'Hearty Laugh',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-laughGrad`} cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#FFF36D" />
            <stop offset="65%" stopColor="#FFCC00" />
            <stop offset="100%" stopColor="#F5A600" />
          </radialGradient>
        </defs>
        {/* Tuft of Hair on Top */}
        <path
          d="M44 14C42 8 38 4 33 2c3 7 8 10 11 12z"
          fill="#F5A600"
        />
        <path
          d="M49 15C49 9 45 4 39 1c4 8 8 12 10 14z"
          fill="#FFCC00"
        />
        {/* Main Yellow Head */}
        <circle cx="50" cy="52" r="42" fill={`url(#${gp}-laughGrad)`} />
        {/* Raised Arched Eyebrows */}
        <path
          d="M26 36c4-4 10-3 14 1"
          fill="none"
          stroke="#3E2723"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M60 36c4-4 10-3 14 1"
          fill="none"
          stroke="#3E2723"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Eyes glancing joyfully sideways/up */}
        <ellipse cx="36" cy="45" rx="5" ry="3" fill="#212121" transform="rotate(-15 36 45)" />
        <ellipse cx="64" cy="45" rx="5" ry="3" fill="#212121" transform="rotate(-15 64 45)" />
        {/* Huge Wide Open Laughing Mouth */}
        <path
          d="M22 55c0 0 7 24 28 24s28-24 28-24H22z"
          fill="#212121"
        />
        {/* Upper White Teeth Strip */}
        <path
          d="M26 55h48c0 3-4 6-10 6H36c-6 0-10-3-10-6z"
          fill="#FFFFFF"
        />
        {/* Red Tongue at Bottom */}
        <path
          d="M36 71c4-4 10-4 14 0 5 5 10 5 14 0-3 6-9 8-14 8s-11-2-14-8z"
          fill="#E53935"
        />
      </svg>
    ),
  },

  // 3. Kiss / Muah (3D warm face, rosy blush, winking eye, glossy coral puckered kiss lips, 3D floating love heart)
  {
    id: 'kiss',
    soundKey: 'kiss',
    name: 'Sweet Kiss',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-kissGrad`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFF78A" />
            <stop offset="60%" stopColor="#FFCA18" />
            <stop offset="100%" stopColor="#EE9400" />
          </radialGradient>
          <radialGradient id={`${gp}-blushGrad`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF5A79" stopOpacity="0.68" />
            <stop offset="70%" stopColor="#FF758F" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FF758F" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${gp}-lipsGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF477E" />
            <stop offset="50%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#9F1239" />
          </linearGradient>
          <radialGradient id={`${gp}-kissHeartGrad`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FF758F" />
            <stop offset="55%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#9F1239" />
          </radialGradient>
        </defs>
        {/* Tuft of Hair on Top Right */}
        <path
          d="M58 13c2-6 7-10 12-11-3 7-8 10-12 11z"
          fill="#EE9400"
        />
        <path
          d="M54 14c1-6 5-11 11-13-4 8-8 12-11 13z"
          fill="#FFCA18"
        />
        {/* Main 3D Golden Head */}
        <circle cx="50" cy="52" r="42" fill={`url(#${gp}-kissGrad)`} />
        {/* Soft Specular Brow Highlight */}
        <ellipse cx="40" cy="24" rx="18" ry="7" fill="#FFFFFF" opacity="0.22" transform="rotate(-12 40 24)" />
        {/* Warm Rosy Blush Cheeks */}
        <ellipse cx="27" cy="58" rx="9" ry="6" fill={`url(#${gp}-blushGrad)`} />
        <ellipse cx="70" cy="58" rx="9" ry="6" fill={`url(#${gp}-blushGrad)`} />
        {/* Expressive Eyebrows */}
        <path
          d="M26 37c4-3.5 9-3 12 0.5"
          fill="none"
          stroke="#4E342E"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <path
          d="M59 35c4-3.5 10-2 13 2"
          fill="none"
          stroke="#4E342E"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        {/* Playful Winking Left Eye with Eyelash Flick */}
        <path
          d="M26 47c3.5-3.5 8.5-3.5 12 0"
          fill="none"
          stroke="#261815"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M25 46l-2.8-2.2"
          fill="none"
          stroke="#261815"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Glossy Open Right Eye with Catchlight */}
        <ellipse cx="64" cy="46" rx="7" ry="8.5" fill="#FFFFFF" />
        <ellipse cx="63" cy="46.5" rx="4.6" ry="6.2" fill="#2A1B12" />
        <circle cx="64.8" cy="43.8" r="2" fill="#FFFFFF" />
        <circle cx="61.5" cy="49.2" r="1" fill="#FFFFFF" opacity="0.7" />
        {/* Sculpted 3D Glossy Kissing Lips */}
        <path
          d="M55 57.5c2.2-2.2 5.4-1.5 6.4 0.8 1.2 2.4-0.8 4.4-2.8 4.9 2.4 0.7 4 3 2.5 5.4-1.4 2.2-4.8 2.4-6.8 0.4-1.3-1.2-1.2-3.4 0.3-4.6-1.5-1.4-1.6-4.8 0.4-6.9z"
          fill={`url(#${gp}-lipsGrad)`}
          stroke="#881337"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Lip Specular Shine */}
        <ellipse cx="58.6" cy="59.4" rx="1.5" ry="0.9" fill="#FFE4E6" opacity="0.85" />
        <ellipse cx="58.4" cy="66.2" rx="1.6" ry="0.9" fill="#FFE4E6" opacity="0.75" />
        {/* Floating 3D Glossy Kiss Heart */}
        <path
          d="M66 57.5c0-3.6 3.1-6 6.1-6 2.1 0 3.8 1.3 4.2 3 0.4-1.7 2.1-3 4.2-3 3 0 6.1 2.4 6.1 6 0 5.8-8.9 10.6-10.3 11.8-1.4-1.2-10.3-6-10.3-11.8z"
          fill={`url(#${gp}-kissHeartGrad)`}
        />
        {/* Heart Gloss Highlight */}
        <ellipse cx="70.8" cy="55.6" rx="2" ry="1.1" fill="#FFE4E6" opacity="0.75" transform="rotate(-25 70.8 55.6)" />
      </svg>
    ),
  },

  // 4. Broken Heart (Red 3D shaded heart with sharp white lightning crack dividing it)
  {
    id: 'broken-heart',
    soundKey: 'broken-heart',
    name: 'Broken Heart',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-brokenGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF4B4B" />
            <stop offset="45%" stopColor="#E52B38" />
            <stop offset="100%" stopColor="#A81525" />
          </linearGradient>
        </defs>
        {/* Solid Red Heart Base with 3D Depth */}
        <path
          d="M50 86S16 66 16 38c0-14 10-24 23-24 7 0 13 4 17 10 4-6 10-10 17-10 13 0 23 10 23 24 0 28-34 48-46 48z"
          fill={`url(#${gp}-brokenGrad)`}
        />
        {/* Curved Highlight along Left Shoulder */}
        <path
          d="M37 20c-8 0-15 7-15 16 0 10 8 20 18 29"
          fill="none"
          stroke="#FFA4A4"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.65"
        />
        {/* Jagged Sharp White Lightning Crack */}
        <polygon
          points="49,18 52,32 44,45 56,58 45,72 50,86 46,86 41,72 52,58 40,45 48,32 45,18"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },

  // 5. Beating Heart (3D red heart with smooth gradient shading and highlights)
  {
    id: 'heart',
    soundKey: 'heart',
    name: 'Beating Heart',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-heartGrad`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FF5252" />
            <stop offset="60%" stopColor="#E53935" />
            <stop offset="100%" stopColor="#B71C1C" />
          </radialGradient>
        </defs>
        {/* 3D Volumetric Heart */}
        <path
          d="M50 88S15 67 15 38c0-14 11-24 24-24 7 0 14 4 18 11 4-7 11-11 18-11 13 0 24 10 24 24 0 29-35 50-49 50z"
          fill={`url(#${gp}-heartGrad)`}
        />
        {/* Specular Glow Reflection on Top Left */}
        <ellipse cx="36" cy="30" rx="9" ry="5" fill="#FFA4A4" opacity="0.45" transform="rotate(-30 36 30)" />
      </svg>
    ),
  },

  // 6. Devil / Vampire (Dark crimson/red round demon face, black horns, white eyes, vampire fangs)
  {
    id: 'devil',
    soundKey: 'devil',
    name: 'Devil Cackle',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-devilGrad`} cx="48%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#E53935" />
            <stop offset="65%" stopColor="#B71C1C" />
            <stop offset="100%" stopColor="#640D14" />
          </radialGradient>
        </defs>
        {/* Left Devil Horn */}
        <polygon points="26,42 16,14 36,28" fill="#1A1A1A" stroke="#000000" strokeWidth="1.5" strokeLinejoin="round" />
        {/* Right Devil Horn */}
        <polygon points="74,42 84,14 64,28" fill="#1A1A1A" stroke="#000000" strokeWidth="1.5" strokeLinejoin="round" />
        {/* Red Face */}
        <circle cx="50" cy="54" r="40" fill={`url(#${gp}-devilGrad)`} />
        {/* Angled Sinister Eyebrows */}
        <path d="M25 40l16 8M75 40l-16 8" stroke="#1A1A1A" strokeWidth="4.2" strokeLinecap="round" />
        {/* White Sinister Eyes */}
        <ellipse cx="34" cy="50" rx="9" ry="6" fill="#FFFFFF" transform="rotate(18 34 50)" />
        <ellipse cx="66" cy="50" rx="9" ry="6" fill="#FFFFFF" transform="rotate(-18 66 50)" />
        {/* Black Pupils */}
        <circle cx="35" cy="50" r="3.6" fill="#1A1A1A" />
        <circle cx="65" cy="50" r="3.6" fill="#1A1A1A" />
        {/* Wide Grinning Mouth with Vampire Fangs */}
        <path
          d="M30 66c0 0 7 14 20 14s20-14 20-14H30z"
          fill="#1A1A1A"
        />
        {/* Left White Vampire Fang */}
        <polygon points="38,66 42,66 40,74" fill="#FFFFFF" />
        {/* Right White Vampire Fang */}
        <polygon points="58,66 62,66 60,74" fill="#FFFFFF" />
      </svg>
    ),
  },

  // 7. Crying / Weeping (Yellow face, tuft of hair, open sobbing mouth, streaming blue tear waterfalls)
  {
    id: 'crying',
    soundKey: 'crying',
    name: 'Crying Sob',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-cryGrad`} cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#FFF36D" />
            <stop offset="65%" stopColor="#FFCC00" />
            <stop offset="100%" stopColor="#F5A600" />
          </radialGradient>
          <linearGradient id={`${gp}-tearGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#40C4FF" />
            <stop offset="100%" stopColor="#0091EA" />
          </linearGradient>
        </defs>
        {/* Tuft of Hair on Top */}
        <path
          d="M45 13C43 7 39 3 34 1c3 7 8 10 11 12z"
          fill="#F5A600"
        />
        <path
          d="M50 14C50 8 46 3 40 0c4 8 8 12 10 14z"
          fill="#FFCC00"
        />
        {/* Main Yellow Head */}
        <circle cx="50" cy="52" r="42" fill={`url(#${gp}-cryGrad)`} />
        {/* Squinted Crying Eyes Angled Down */}
        <path
          d="M26 44c4-4 10-2 12 2"
          fill="none"
          stroke="#4E342E"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M62 46c2-4 8-6 12-2"
          fill="none"
          stroke="#4E342E"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {/* Left Streaming Waterfall Tear Stream */}
        <rect x="29" y="47" width="8" height="42" rx="4" fill={`url(#${gp}-tearGrad)`} />
        <rect x="31" y="49" width="3" height="36" rx="1.5" fill="#B3E5FC" opacity="0.75" />
        {/* Right Streaming Waterfall Tear Stream */}
        <rect x="63" y="47" width="8" height="42" rx="4" fill={`url(#${gp}-tearGrad)`} />
        <rect x="65" y="49" width="3" height="36" rx="1.5" fill="#B3E5FC" opacity="0.75" />
        {/* Big Open Sobbing Mouth */}
        <ellipse cx="50" cy="68" rx="8" ry="14" fill="#3E2723" />
        <ellipse cx="50" cy="74" rx="5.5" ry="5.5" fill="#D32F2F" />
      </svg>
    ),
  },

  // 8. Angry / Furious (Red-to-yellow gradient angry face, angry brows, white eyes, gritted teeth / open grimace)
  {
    id: 'angry',
    soundKey: 'angry',
    name: 'Angry Roar',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-angryGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D50000" />
            <stop offset="55%" stopColor="#FF6D00" />
            <stop offset="100%" stopColor="#FFD600" />
          </linearGradient>
        </defs>
        {/* Fiery Gradient Face */}
        <circle cx="50" cy="52" r="42" fill={`url(#${gp}-angryGrad)`} />
        {/* Furious Eyebrows */}
        <path
          d="M24 38l18 8M76 38l-18 8"
          stroke="#212121"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* White Furious Eyes */}
        <ellipse cx="35" cy="49" rx="7.5" ry="6" fill="#FFFFFF" transform="rotate(-15 35 49)" />
        <ellipse cx="65" cy="49" rx="7.5" ry="6" fill="#FFFFFF" transform="rotate(15 65 49)" />
        {/* Black Pupils */}
        <circle cx="37" cy="49" r="3.2" fill="#212121" />
        <circle cx="63" cy="49" r="3.2" fill="#212121" />
        {/* Gritted Grimacing / Roaring Mouth with Teeth */}
        <path
          d="M30 64c0 0 8-3 20-3s20 3 20 3c0 0-4 13-20 13s-20-13-20-13z"
          fill="#212121"
        />
        {/* Teeth Bars */}
        <path
          d="M35 64h30c-2 4-6 6-15 6s-13-2-15-6z"
          fill="#FFFFFF"
        />
        <line x1="50" y1="64" x2="50" y2="70" stroke="#757575" strokeWidth="1.2" />
      </svg>
    ),
  },

  // 9. Clapping Hands (Glossy golden-amber applauding hands with dynamic impact burst rays)
  {
    id: 'clap',
    soundKey: 'clap',
    name: 'Clapping Hands',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-clapFrontGrad`} x1="20%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stopColor="#FFE066" />
            <stop offset="55%" stopColor="#FFB703" />
            <stop offset="100%" stopColor="#E07A00" />
          </linearGradient>
          <linearGradient id={`${gp}-clapBackGrad`} x1="15%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor="#FFD166" />
            <stop offset="60%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {/* Crisp Applause Impact Rays */}
        <path
          d="M20 26L12 18M34 17L30 7M80 26L88 18M66 17L70 7M16 44L6 42"
          stroke="#FBBF24"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Back Hand (slightly offset for 3D clap depth) */}
        <g transform="translate(6, -3) rotate(10 52 54)">
          <path
            d="M36 27c2.8-2.8 7-1.8 9.2 1.2l11.5 15.2c1.2-4.8 4.4-8.8 7.5-7.4 3.2 1.4 3 6.8 1.4 12.6L59 71.5c-4.5 9.8-15.6 13-24.2 8.2-7.8-4.4-11.2-13.8-7.4-22.2l5.2-11.8c-1.8-3.8-2-8.2 3.4-18.7z"
            fill={`url(#${gp}-clapBackGrad)`}
            stroke="#92400E"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
        {/* Front Hand */}
        <g transform="translate(-4, 4) rotate(-8 48 56)">
          <path
            d="M35 28c2.6-3.2 7.2-2.8 9.8.6l11.8 15.6c2.6-2.4 6.2-1.8 7.8 1.1 1.6 2.8.8 6.8-1.4 10.6l-6.4 11.4c-5.4 9.6-16.8 12.8-25.4 7.6-8.4-5-11.4-15.6-6.2-24.8l10-22.1z"
            fill={`url(#${gp}-clapFrontGrad)`}
            stroke="#78350F"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Finger Creases */}
          <path
            d="M33 41l12 12M29 49l11 11M26 57l9 9"
            stroke="#B45309"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Specular Palm Highlight */}
          <ellipse cx="41" cy="64" rx="7" ry="4" fill="#FFFBEB" opacity="0.4" transform="rotate(-25 41 64)" />
        </g>
      </svg>
    ),
  },

  // 10. Hype Fire (Vibrant multi-layered glowing flame)
  {
    id: 'fire',
    soundKey: 'fire',
    name: 'Hype Fire',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-fireOuter`} x1="50%" y1="5%" x2="50%" y2="95%">
            <stop offset="0%" stopColor="#FF9E00" />
            <stop offset="55%" stopColor="#FF4D00" />
            <stop offset="100%" stopColor="#C1121F" />
          </linearGradient>
          <linearGradient id={`${gp}-fireInner`} x1="50%" y1="15%" x2="50%" y2="95%">
            <stop offset="0%" stopColor="#FFF3B0" />
            <stop offset="55%" stopColor="#FFD166" />
            <stop offset="100%" stopColor="#FF8800" />
          </linearGradient>
        </defs>
        {/* Outer Roaring Flame */}
        <path
          d="M52 8C54 22 42 29 39 40c-3-5-4-11-3-16C24 34 18 48 19 62c1 17 14 29 31 29 18 0 32-13 32-31 0-17-10-33-30-52z"
          fill={`url(#${gp}-fireOuter)`}
        />
        {/* Mid Bright Flame */}
        <path
          d="M50 31c2 10-6 15-7 23-2-3-3-7-2-10-8 7-11 16-10 26 1 11 9 18 19 18 11 0 19-8 19-19 0-12-7-24-19-38z"
          fill={`url(#${gp}-fireInner)`}
        />
        {/* White-Gold Core */}
        <path
          d="M50 54c1 6-3 10-3 15 0 6 3 10 8 10s8-4 8-10c0-6-4-11-13-15z"
          fill="#FFFBEB"
          opacity="0.92"
        />
      </svg>
    ),
  },

  // 11. Party Pop (Festive party popper cone bursting with colorful confetti & ribbons)
  {
    id: 'party',
    soundKey: 'party',
    name: 'Party Pop',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={`${gp}-coneGrad`} x1="15%" y1="85%" x2="70%" y2="30%">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
        </defs>
        {/* Confetti Ribbons & Sparks */}
        <path d="M46 28c6-10 14-14 22-12" fill="none" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
        <path d="M58 42c10-6 18-4 24 2" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
        <path d="M52 54c12-1 20 3 26 10" fill="none" stroke="#A855F7" strokeWidth="3.8" strokeLinecap="round" />
        <circle cx="42" cy="17" r="4" fill="#34D399" />
        <circle cx="77" cy="27" r="4.2" fill="#FBBF24" />
        <circle cx="85" cy="54" r="3.5" fill="#F472B6" />
        <polygon points="62,14 66,22 57,21" fill="#38BDF8" />
        <polygon points="81,38 87,44 79,46" fill="#F43F5E" />
        {/* Party Popper Cone */}
        <path
          d="M14 86L34 38l28 28-48 20z"
          fill={`url(#${gp}-coneGrad)`}
          stroke="#B45309"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Decorative Stripes */}
        <path d="M25 60l15 15M31 46l23 23" stroke="#EC4899" strokeWidth="4.5" strokeLinecap="round" />
        {/* Cone Rim */}
        <ellipse cx="48" cy="52" rx="19" ry="7" transform="rotate(45 48 52)" fill="#7C3AED" stroke="#DDD6FE" strokeWidth="1.5" />
      </svg>
    ),
  },

  // 12. Super Like / Thumbs Up (3D glossy golden thumbs up)
  {
    id: 'thumbs-up',
    soundKey: 'thumbs-up',
    name: 'Super Like',
    renderSvg: (gp) => (
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id={`${gp}-thumbGrad`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF176" />
            <stop offset="55%" stopColor="#FFC107" />
            <stop offset="100%" stopColor="#E65100" />
          </radialGradient>
          <linearGradient id={`${gp}-cuffGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        {/* Sparkle Accents */}
        <path d="M24 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FDE047" />
        <path d="M77 19l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#93C5FD" />
        {/* Sleeve Cuff */}
        <rect x="13" y="47" width="18" height="36" rx="5" fill={`url(#${gp}-cuffGrad)`} stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="22" cy="74" r="2.5" fill="#DBEAFE" />
        {/* Glossy Thumb + Fingers */}
        <path
          d="M33 48l14-27c2.4-4.6 8.2-5 10.6-1.2 1.6 2.6 1 6.4-.8 10.6L53 39h24c4.8 0 8.5 3.4 8.5 7.8 0 2.3-1 4.4-2.6 5.8 1.5 1.4 2.4 3.4 2.4 5.6 0 2.5-1.2 4.7-3 6 1 1.4 1.6 3.1 1.6 5 0 4.6-3.8 8.2-8.6 8.2H42c-5 0-9-3.6-9-8.8V48z"
          fill={`url(#${gp}-thumbGrad)`}
          stroke="#B45309"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Finger Fold Lines */}
        <path d="M67 52h14M66 64h14" stroke="#B45309" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        {/* Specular Highlight */}
        <ellipse cx="48" cy="30" rx="3" ry="7" transform="rotate(24 48 30)" fill="#FFFFFF" opacity="0.5" />
      </svg>
    ),
  },
];

const AUDIO_EMOJI_MAP = new Map<string, AudioEmojiItem>(
  AUDIO_EMOJI_ITEMS.map((item) => [item.id, item])
);

const AUDIO_EMOJI_TOKEN_REGEX = /^\[\[audio_emoji:([a-z0-9_-]+)\]\]$/i;

export function buildAudioEmojiMessageToken(emojiId: string): string {
  return `[[audio_emoji:${emojiId}]]`;
}

export function parseAudioEmojiToken(text: string): AudioEmojiItem | null {
  if (!text) return null;
  const match = text.trim().match(AUDIO_EMOJI_TOKEN_REGEX);
  if (!match) return null;
  return AUDIO_EMOJI_MAP.get(match[1]) || null;
}

export const AudioEmojiArt: React.FC<{
  emoji: AudioEmojiItem;
  className?: string;
}> = ({ emoji, className = 'w-full h-full' }) => {
  const rawId = useId();
  const safePrefix = `ae-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return <div className={className}>{emoji.renderSvg(safePrefix)}</div>;
};

export interface StickerItem {
  id: number;
  url: string;
  type?: 'webp' | 'gif' | string;
  name?: string;
  emojiId?: string;
  soundKey?: string;
  renderSvg?: (prefix: string) => React.ReactNode;
}

// User-specified sticker data structure with Hindi category keys
export const stickers: Record<string, StickerItem[]> = {
  "सुपर": [
    { id: 1, url: "/stickers/super/1.webp", type: "webp", name: "Sleepy Snore", emojiId: "sleepy", soundKey: "sleepy" },
    { id: 2, url: "/stickers/super/2.webp", type: "webp", name: "Hearty Laugh", emojiId: "laugh", soundKey: "laugh" },
    { id: 3, url: "/stickers/super/3.gif", type: "gif", name: "Sweet Kiss", emojiId: "kiss", soundKey: "kiss" },
    { id: 4, url: "/stickers/super/4.webp", type: "webp", name: "Broken Heart", emojiId: "broken-heart", soundKey: "broken-heart" },
    { id: 5, url: "/stickers/super/5.webp", type: "webp", name: "Beating Heart", emojiId: "heart", soundKey: "heart" },
    { id: 6, url: "/stickers/super/6.webp", type: "webp", name: "Devil Cackle", emojiId: "devil", soundKey: "devil" },
    { id: 7, url: "/stickers/super/7.webp", type: "webp", name: "Crying Sob", emojiId: "crying", soundKey: "crying" },
    { id: 8, url: "/stickers/super/8.webp", type: "webp", name: "Angry Roar", emojiId: "angry", soundKey: "angry" },
    { id: 9, url: "/stickers/super/9.webp", type: "webp", name: "Clapping Hands", emojiId: "clap", soundKey: "clap" },
    { id: 10, url: "/stickers/super/10.webp", type: "webp", name: "Hype Fire", emojiId: "fire", soundKey: "fire" },
    { id: 11, url: "/stickers/super/11.webp", type: "webp", name: "Party Pop", emojiId: "party", soundKey: "party" },
    { id: 12, url: "/stickers/super/12.webp", type: "webp", name: "Super Like", emojiId: "thumbs-up", soundKey: "thumbs-up" },
  ],
  "हास्य": [
    { id: 1, url: "/stickers/hasya/1.webp", type: "webp", name: "हाहाहा", emojiId: "laugh", soundKey: "laugh" },
  ],
  "प्रेम": [
    { id: 1, url: "/stickers/prem/1.webp", type: "webp", name: "खूप प्रेम", emojiId: "heart", soundKey: "heart" },
  ],
  "दुखी": [
    { id: 1, url: "/stickers/dukhi/1.webp", type: "webp", name: "अरे यार", emojiId: "crying", soundKey: "crying" },
  ],
  "राग": [
    { id: 1, url: "/stickers/rag/1.webp", type: "webp", name: "गप्प बस!", emojiId: "angry", soundKey: "angry" },
  ],
};

// Resilient media renderer: displays high fidelity vector artwork or webp/gif image
export const StickerMedia: React.FC<{
  item: StickerItem;
  className?: string;
  fallbackNode?: React.ReactNode;
}> = ({ item, className = 'w-full h-full', fallbackNode }) => {
  const [imgError, setImgError] = useState(false);

  // Directly render fallback vector art if available and (item has emojiId or failed to load)
  if (fallbackNode && (imgError || !item.url || Boolean(item.emojiId))) {
    return <div className={className}>{fallbackNode}</div>;
  }

  if (item.url && !imgError) {
    return (
      <img
        src={item.url}
        alt={item.name || `Sticker ${item.id}`}
        onError={() => setImgError(true)}
        className={`${className} object-contain pointer-events-none select-none`}
        loading="lazy"
      />
    );
  }

  if (fallbackNode) {
    return <div className={className}>{fallbackNode}</div>;
  }

  return (
    <div className={`${className} flex items-center justify-center font-bold text-sm text-[#5C7CFA]`}>
      {item.name || item.id}
    </div>
  );
};

export interface AudioEmojiDrawerProps {
  onTriggerReaction: (emojiId: string, item: AudioEmojiItem) => void;
  onSelectEmoji?: (token: string, item: AudioEmojiItem) => void;
  onSelectSticker?: (token: string, item: RoomStickerItem) => void;
}

export const AudioEmojiDrawer: React.FC<AudioEmojiDrawerProps> = ({
  onTriggerReaction,
  onSelectEmoji,
  onSelectSticker,
}) => {
  const categoryKeys = Object.keys(stickers);
  const [activeTab, setActiveTab] = useState<string>("सुपर");
  const [animatingId, setAnimatingId] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleSelectAudioEmoji = (emoji: AudioEmojiItem) => {
    if (animatingId) return;
    setAnimatingId(emoji.id);

    timeoutRef.current = window.setTimeout(() => {
      // Trigger live animation on profile circle (silent, NOT in chat comments stream)
      if (onTriggerReaction) {
        onTriggerReaction(emoji.id, emoji);
      } else if (onSelectEmoji) {
        onSelectEmoji(buildAudioEmojiMessageToken(emoji.id), emoji);
      }
      setAnimatingId(null);
    }, 220);
  };

  const handleSelectStickerItem = (item: StickerItem) => {
    if (animatingId) return;
    setAnimatingId(String(item.id));

    timeoutRef.current = window.setTimeout(() => {
      // Play live reaction on user seat circle (NO comment in chat)
      if (onTriggerReaction && item.emojiId) {
        const matchingEmoji = AUDIO_EMOJI_ITEMS.find((e) => e.id === item.emojiId) || AUDIO_EMOJI_ITEMS[0];
        onTriggerReaction(item.emojiId, matchingEmoji);
      } else if (onSelectSticker) {
        const fakeRoomItem: RoomStickerItem = {
          id: `stk-${activeTab}-${item.id}`,
          category: 'super',
          label: item.name || `Sticker ${item.id}`,
          renderSvg: () => <StickerMedia item={item} />,
        };
        onSelectSticker(`[[sticker:${item.id}]]`, fakeRoomItem);
      }
      setAnimatingId(null);
    }, 240);
  };

  const currentStickers = stickers[activeTab] || [];

  return (
    <div className="w-full bg-white text-[#1f2937] border-t border-slate-200 select-none shadow-2xl">
      {/* Top Horizontal Category Tabs Matching Screenshot */}
      <div className="flex items-center border-b border-slate-200 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-white px-2">
        {categoryKeys.map((catKey) => {
          const isActive = activeTab === catKey;
          return (
            <button
              key={catKey}
              type="button"
              disabled={Boolean(animatingId)}
              onClick={() => {
                playSound('click');
                setActiveTab(catKey);
              }}
              className={`relative px-4 py-3 text-[15px] leading-none whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'font-bold text-[#5C7CFA]'
                  : 'font-semibold text-[#2B303C] hover:text-[#5C7CFA]'
              }`}
            >
              <span>{catKey}</span>
              {isActive && (
                <span className="absolute left-0 right-0 bottom-0 h-[3px] bg-[#5C7CFA] rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Drawer Body */}
      {activeTab === 'सुपर' ? (
        <div className="px-3 pt-2.5 pb-4 bg-white">
          <div className="text-center font-bold text-[#1f2937] text-[18px] sm:text-[19px] mb-3 tracking-tight">
            Live Reactions
          </div>

          {/* 4-Column x 2-Row Grid of the 8 Audio Emojis */}
          <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 max-w-[420px] mx-auto px-1">
            {AUDIO_EMOJI_ITEMS.map((item, index) => {
              const isAnimating = animatingId === item.id;
              const matchingSticker = stickers["सुपर"]?.[index] || {
                id: index + 1,
                url: `/stickers/super/${index + 1}.webp`,
                type: 'webp',
              };

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  disabled={Boolean(animatingId)}
                  onClick={() => handleSelectAudioEmoji(item)}
                  animate={
                    isAnimating
                      ? {
                          scale: [1, 1.32, 1.2],
                          boxShadow: '0 12px 28px -4px rgba(92, 124, 250, 0.45)',
                          transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
                        }
                      : { scale: 1, boxShadow: '0 0 0 0 rgba(0, 0, 0, 0)' }
                  }
                  whileHover={animatingId ? {} : { scale: 1.08 }}
                  whileTap={animatingId ? {} : { scale: 0.92 }}
                  className={`relative group aspect-square w-full max-w-[82px] mx-auto rounded-2xl p-1.5 flex items-center justify-center bg-white transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C7CFA] ${
                    isAnimating
                      ? 'z-20 ring-4 ring-[#5C7CFA]/60 bg-blue-50/70'
                      : 'hover:bg-slate-50'
                  }`}
                  title={`${item.name} (Tap to React)`}
                  aria-label={`${item.name} reaction`}
                >
                  <motion.div
                    animate={
                      isAnimating
                        ? { scale: [1, 1.25, 1.15] }
                        : item.id === 'heart'
                          ? { scale: [1, 1.12, 1.01, 1.13, 1], transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } }
                          : item.id === 'clap'
                            ? { scaleX: [1, 0.9, 1.08, 0.92, 1], rotate: [-4, 5, -4, 5, 0], transition: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' } }
                            : item.id === 'fire'
                              ? { scale: [1, 1.08, 0.97, 1.09, 1], y: [0, -2, 0], transition: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' } }
                              : item.id === 'party'
                                ? { rotate: [-6, 6, -4, 4, 0], y: [0, -2.5, 0], transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } }
                                : item.id === 'thumbs-up'
                                  ? { rotate: [-4, 6, 0], scale: [1, 1.07, 1], transition: { duration: 1.7, repeat: Infinity, ease: 'easeInOut' } }
                                  : item.id === 'laugh'
                                    ? { rotate: [-3, 3, -2, 2, 0], y: [0, -2, 0], transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } }
                                    : item.id === 'kiss'
                                      ? { scale: [1, 1.06, 1], rotate: [-2, 2, 0], transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } }
                                      : item.id === 'devil'
                                        ? { rotate: [-3, 3, 0], y: [0, -1, 0], transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } }
                                        : item.id === 'crying'
                                          ? { y: [0, 2, 0], transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' } }
                                          : item.id === 'angry'
                                            ? { x: [-1.2, 1.2, -1.2, 1.2, 0], transition: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' } }
                                            : { y: [0, 1.5, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } }
                    }
                    className="w-full h-full flex items-center justify-center pointer-events-none select-none"
                  >
                    <AudioEmojiArt emoji={item} />
                  </motion.div>
                </motion.button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Category-specific Stickers Grid ("हास्य" | "प्रेम" | "दुखी" | "राग") */
        <div className="h-[268px] sm:h-[285px] overflow-y-auto px-3 py-3 bg-white">
          <div className="grid grid-cols-3 gap-x-3 gap-y-3">
            {currentStickers.map((sticker) => {
              const isAnimating = animatingId === String(sticker.id);
              // Provide an appropriate matching SVG fallback if image is not loaded
              const fallbackEmoji = AUDIO_EMOJI_ITEMS.find((e) => e.id === sticker.emojiId) || AUDIO_EMOJI_ITEMS[0];

              return (
                <motion.button
                  key={sticker.id}
                  type="button"
                  disabled={Boolean(animatingId)}
                  onClick={() => handleSelectStickerItem(sticker)}
                  animate={
                    isAnimating
                      ? {
                          scale: [1, 1.25, 1.18],
                          boxShadow: '0 10px 25px -5px rgba(92, 124, 250, 0.45)',
                          transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
                        }
                      : { scale: 1, boxShadow: '0 0 0 0 rgba(0, 0, 0, 0)' }
                  }
                  whileHover={animatingId ? {} : { scale: 1.04 }}
                  whileTap={animatingId ? {} : { scale: 0.95 }}
                  className={`relative group aspect-square w-full max-w-[126px] mx-auto rounded-2xl p-2 flex items-center justify-center bg-white transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C7CFA] ${
                    isAnimating
                      ? 'z-20 ring-4 ring-[#5C7CFA]/50 bg-blue-50/60'
                      : 'hover:bg-slate-50'
                  }`}
                  title={sticker.name || `Sticker ${sticker.id}`}
                  aria-label={sticker.name || `Sticker ${sticker.id}`}
                >
                  <div className="w-full h-full flex items-center justify-center pointer-events-none">
                    <StickerMedia
                      item={sticker}
                      fallbackNode={<AudioEmojiArt emoji={fallbackEmoji} />}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
