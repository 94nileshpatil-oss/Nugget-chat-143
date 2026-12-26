import React from 'react';

export type ZodiacSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export interface ZodiacSignItem {
  id: ZodiacSignId;
  name: string;
  dates: string;
}

export const ZODIAC_SIGNS: ZodiacSignItem[] = [
  { id: 'aries', name: 'Aries', dates: 'Mar 21 – Apr 19' },
  { id: 'taurus', name: 'Taurus', dates: 'Apr 20 – May 20' },
  { id: 'gemini', name: 'Gemini', dates: 'May 21 – Jun 20' },
  { id: 'cancer', name: 'Cancer', dates: 'Jun 21 – Jul 22' },
  { id: 'leo', name: 'Leo', dates: 'Jul 23 – Aug 22' },
  { id: 'virgo', name: 'Virgo', dates: 'Aug 23 – Sep 22' },
  { id: 'libra', name: 'Libra', dates: 'Sep 23 – Oct 22' },
  { id: 'scorpio', name: 'Scorpio', dates: 'Oct 23 – Nov 21' },
  { id: 'sagittarius', name: 'Sagittarius', dates: 'Nov 22 – Dec 21' },
  { id: 'capricorn', name: 'Capricorn', dates: 'Dec 22 – Jan 19' },
  { id: 'aquarius', name: 'Aquarius', dates: 'Jan 20 – Feb 18' },
  { id: 'pisces', name: 'Pisces', dates: 'Feb 19 – Mar 20' },
];

export const GenderAvatarIllustration: React.FC<{
  variant: 'mister' | 'miss';
  selected: boolean;
}> = ({ variant, selected }) => {
  if (variant === 'mister') {
    return (
      <div
        className={`w-[72px] h-[72px] rounded-full overflow-hidden border-2 transition-all ${
          selected
            ? 'border-[#3b82f6] shadow-[0_0_16px_rgba(59,130,246,0.45)]'
            : 'border-white/15 opacity-80'
        }`}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full">
          <defs>
            <linearGradient id="misterBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#misterBg)" />
          {/* Soft ambient glow */}
          <circle cx="40" cy="36" r="26" fill="#60a5fa" fillOpacity="0.14" />
          {/* Hoodie shoulders */}
          <path d="M16 80 C16 62, 64 62, 64 80 Z" fill="#2563eb" />
          <path d="M29 64 Q40 73 51 64 L48 80 L32 80 Z" fill="#1d4ed8" />
          {/* Neck */}
          <rect x="35" y="51" width="10" height="12" rx="4" fill="#f3c6a5" />
          {/* Head */}
          <circle cx="40" cy="38" r="15" fill="#fbd7bd" />
          {/* Ears */}
          <circle cx="25" cy="39" r="3.2" fill="#f3c6a5" />
          <circle cx="55" cy="39" r="3.2" fill="#f3c6a5" />
          {/* Headphones */}
          <path
            d="M23 36 C23 19, 57 19, 57 36"
            fill="none"
            stroke="#93c5fd"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="20" y="33" width="5.5" height="11" rx="2.7" fill="#60a5fa" />
          <rect x="54.5" y="33" width="5.5" height="11" rx="2.7" fill="#60a5fa" />
          {/* Hair */}
          <path
            d="M24 35 C23 22, 34 18, 42 19 C50 18, 57 24, 56 35 C52 28, 46 26, 40 27 C34 26, 28 29, 24 35 Z"
            fill="#1e1b4b"
          />
          {/* Eyes & Smile */}
          <circle cx="34.5" cy="38.5" r="1.8" fill="#1e1b4b" />
          <circle cx="45.5" cy="38.5" r="1.8" fill="#1e1b4b" />
          <path
            d="M35.5 45.5 Q40 49 44.5 45.5"
            fill="none"
            stroke="#b45309"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`w-[72px] h-[72px] rounded-full overflow-hidden border-2 transition-all ${
        selected
          ? 'border-[#ff5da2] shadow-[0_0_16px_rgba(255,93,162,0.45)]'
          : 'border-white/15 opacity-80'
      }`}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id="missBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#581c87" />
            <stop offset="100%" stopColor="#831843" />
          </linearGradient>
        </defs>
        <rect width="80" height="80" fill="url(#missBg)" />
        <circle cx="40" cy="36" r="26" fill="#f472b6" fillOpacity="0.16" />
        {/* Back Hair */}
        <path
          d="M21 38 C20 20, 60 20, 59 38 L61 62 C52 66, 28 66, 19 62 Z"
          fill="#2e1065"
        />
        {/* Shoulders / Top */}
        <path d="M17 80 C18 63, 62 63, 63 80 Z" fill="#ec4899" />
        <path d="M31 64 Q40 72 49 64 L47 80 L33 80 Z" fill="#db2777" />
        {/* Neck */}
        <rect x="35.5" y="51" width="9" height="12" rx="4" fill="#f7cbb2" />
        {/* Head */}
        <circle cx="40" cy="38.5" r="14.5" fill="#fde0cf" />
        {/* Bangs / Front Hair */}
        <path
          d="M25 36 C25 22, 55 22, 55 36 C49 28, 43 27, 40 31 C37 27, 30 29, 25 36 Z"
          fill="#2e1065"
        />
        {/* Cute Star Hairpin */}
        <circle cx="51" cy="29" r="3" fill="#fbbf24" />
        {/* Soft Blush */}
        <ellipse cx="31.5" cy="42.5" rx="2.6" ry="1.4" fill="#f472b6" fillOpacity="0.45" />
        <ellipse cx="48.5" cy="42.5" rx="2.6" ry="1.4" fill="#f472b6" fillOpacity="0.45" />
        {/* Eyes & Smile */}
        <circle cx="34.8" cy="39" r="1.8" fill="#1e1b4b" />
        <circle cx="45.2" cy="39" r="1.8" fill="#1e1b4b" />
        <path
          d="M36 45.5 Q40 49 44 45.5"
          fill="none"
          stroke="#be185d"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

export const ZodiacGlyphIcon: React.FC<{ signId: ZodiacSignId; className?: string }> = ({
  signId,
  className = 'w-8 h-8 text-white',
}) => {
  const uid = React.useId();
  const maskId = `${signId}-${uid}`;

  switch (signId) {
    case 'aries':
      // Ram head (mendha) with curled horns
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              {/* Horn curl grooves */}
              <path
                d="M20 22 C13 17, 7 23, 10 31 C12 36, 17 37, 19 33"
                fill="none"
                stroke="black"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M44 22 C51 17, 57 23, 54 31 C52 36, 47 37, 45 33"
                fill="none"
                stroke="black"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Face & horn separation + eyes + nostrils */}
              <path d="M23 27 L25 46 M41 27 L39 46" stroke="black" strokeWidth="1.8" strokeLinecap="round" />
              <ellipse cx="26.8" cy="31.5" rx="2.1" ry="1.3" fill="black" transform="rotate(14 26.8 31.5)" />
              <ellipse cx="37.2" cy="31.5" rx="2.1" ry="1.3" fill="black" transform="rotate(-14 37.2 31.5)" />
              <path d="M29.5 45 L32 47.5 L34.5 45" fill="none" stroke="black" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Curled left & right horns */}
            <path d="M26 21 C20 11, 6 13, 5 26 C4.5 36, 13 42, 20 37 C23 35, 23 29, 19 28 C16 27, 14 30, 15.5 32.5 C13 33, 11 29, 12 24 C13.5 19, 20 19, 24 24 Z" />
            <path d="M38 21 C44 11, 58 13, 59 26 C59.5 36, 51 42, 44 37 C41 35, 41 29, 45 28 C48 27, 50 30, 48.5 32.5 C51 33, 53 29, 52 24 C50.5 19, 44 19, 40 24 Z" />
            {/* Ears */}
            <path d="M22 28 L15 31 L21 34 Z" />
            <path d="M42 28 L49 31 L43 34 Z" />
            {/* Ram head & muzzle */}
            <path d="M24 21 C28 18, 36 18, 40 21 L42 30 L37.5 47 C36 51, 28 51, 26.5 47 L22 30 Z" />
          </g>
        </svg>
      );

    case 'taurus':
      // Bull head (bail) with upturned horns
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              <ellipse cx="25.5" cy="31.5" rx="2.3" ry="1.4" fill="black" transform="rotate(14 25.5 31.5)" />
              <ellipse cx="38.5" cy="31.5" rx="2.3" ry="1.4" fill="black" transform="rotate(-14 38.5 31.5)" />
              <path d="M27.5 46 C29 44.5, 30.5 45.5, 30 47.5 M36.5 46 C35 44.5, 33.5 45.5, 34 47.5" stroke="black" strokeWidth="1.9" strokeLinecap="round" fill="none" />
              <path d="M23 39 Q32 42 41 39" fill="none" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Crescent bull horns */}
            <path d="M23 23 C14 20, 10 13, 14 7 C13 13, 18 16.5, 26 17.5 Z" />
            <path d="M41 23 C50 20, 54 13, 50 7 C51 13, 46 16.5, 38 17.5 Z" />
            {/* Side ears */}
            <path d="M21 25 L11 26.5 C12 30.5, 16 32, 21 30 Z" />
            <path d="M43 25 L53 26.5 C52 30.5, 48 32, 43 30 Z" />
            {/* Bull skull & broad muzzle */}
            <path d="M22 19 C28 16.5, 36 16.5, 42 19 L43 32 L39.5 48.5 C38.5 52.5, 25.5 52.5, 24.5 48.5 L21 32 Z" />
          </g>
        </svg>
      );

    case 'gemini':
      // Twin profile faces facing each other (2 chehre)
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              <path d="M18 22 C13 26, 12 33, 15 38" fill="none" stroke="black" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M46 22 C51 26, 52 33, 49 38" fill="none" stroke="black" strokeWidth="1.7" strokeLinecap="round" />
              <circle cx="25.5" cy="30" r="1.4" fill="black" />
              <circle cx="38.5" cy="30" r="1.4" fill="black" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Left profile facing right */}
            <path d="M11 32 C10 22, 16 16, 24 17 C28 17.5, 30 21, 29.5 25 L32 29.5 L29.8 31.5 L30.8 33.5 L29.4 35.2 L30.3 37 C29.5 40.5, 26.5 42.5, 23 43 L22 48 L13 48 L14 41 C11.5 39, 11 35.5, 11 32 Z" />
            {/* Left wavy hair curls */}
            <circle cx="13" cy="24" r="3.4" />
            <circle cx="11" cy="30" r="3.2" />
            <circle cx="12.5" cy="36" r="3.1" />
            {/* Right profile facing left */}
            <path d="M53 32 C54 22, 48 16, 40 17 C36 17.5, 34 21, 34.5 25 L32 29.5 L34.2 31.5 L33.2 33.5 L34.6 35.2 L33.7 37 C34.5 40.5, 37.5 42.5, 41 43 L42 48 L51 48 L50 41 C52.5 39, 53 35.5, 53 32 Z" />
            {/* Right wavy hair curls */}
            <circle cx="51" cy="24" r="3.4" />
            <circle cx="53" cy="30" r="3.2" />
            <circle cx="51.5" cy="36" r="3.1" />
          </g>
        </svg>
      );

    case 'cancer':
      // Crab (kekda) with curved pincer claws and legs
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              <circle cx="27.5" cy="24" r="1.4" fill="black" />
              <circle cx="36.5" cy="24" r="1.4" fill="black" />
              <path d="M24 33 Q32 37 40 33" fill="none" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Carapace body */}
            <ellipse cx="32" cy="34" rx="12.5" ry="10.5" />
            {/* Eye stalks */}
            <rect x="26.3" y="22.5" width="2.5" height="4" rx="1" />
            <rect x="35.2" y="22.5" width="2.5" height="4" rx="1" />
            {/* Left & Right Claws */}
            <path d="M23 28 C14 25, 11 16, 17 10 C19 13, 18.5 16.5, 22 17 C20 13, 21 9.5, 24.5 9.5 C25 16, 22 22, 26 26 Z" />
            <path d="M41 28 C50 25, 53 16, 47 10 C45 13, 45.5 16.5, 42 17 C44 13, 43 9.5, 39.5 9.5 C39 16, 42 22, 38 26 Z" />
            {/* Left legs */}
            <path d="M20 31 L11 28 L8 32" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19.5 35 L10 35.5 L7.5 40.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20.5 39 L12 42.5 L10.5 48" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M23 42.5 L17 48 L17 53" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Right legs */}
            <path d="M44 31 L53 28 L56 32" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M44.5 35 L54 35.5 L56.5 40.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M43.5 39 L52 42.5 L53.5 48" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M41 42.5 L47 48 L47 53" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'leo':
      // Lion head (sher) with radiating mane
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              {/* Inner mane separation ring */}
              <path
                d="M20 27 C20 19, 44 19, 44 27 C45 36, 40 46, 32 46 C24 46, 19 36, 20 27 Z"
                fill="none"
                stroke="black"
                strokeWidth="2"
              />
              {/* Eyes, brows, nose, mouth */}
              <ellipse cx="26.5" cy="29.5" rx="2.1" ry="1.4" fill="black" transform="rotate(12 26.5 29.5)" />
              <ellipse cx="37.5" cy="29.5" rx="2.1" ry="1.4" fill="black" transform="rotate(-12 37.5 29.5)" />
              <path d="M29.2 35 L34.8 35 L32 38.5 Z" fill="black" />
              <path d="M32 38.5 V41.5 M28.5 42.5 Q32 40 35.5 42.5" fill="none" stroke="black" strokeWidth="1.7" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Radiating mane silhouette */}
            <path d="M32 8 L36.5 13.5 L43 10.5 L45 17 L52 17.5 L50.5 24 L56 28.5 L51.5 34 L55 40.5 L48.5 43.5 L49.5 50.5 L42.5 50 L39.5 56 L32 52.5 L24.5 56 L21.5 50 L14.5 50.5 L15.5 43.5 L9 40.5 L12.5 34 L8 28.5 L13.5 24 L12 17.5 L19 17 L21 10.5 L27.5 13.5 Z" />
          </g>
        </svg>
      );

    case 'virgo':
      // Girl/Maiden face (ladki) with long flowing wavy hair
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              {/* Face silhouette boundary */}
              <path
                d="M23 27 C23 36, 27 43.5, 32 44.5 C37 43.5, 41 36, 41 27 C41 22, 37 19, 32 21.5 C27 19, 23 22, 23 27 Z"
                fill="none"
                stroke="black"
                strokeWidth="2"
              />
              {/* Hair waves */}
              <path d="M18 24 C15 32, 18 40, 15 49" fill="none" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M46 24 C49 32, 46 40, 49 49" fill="none" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
              {/* Eyes & delicate smile */}
              <ellipse cx="27.5" cy="29.5" rx="1.8" ry="1.2" fill="black" />
              <ellipse cx="36.5" cy="29.5" rx="1.8" ry="1.2" fill="black" />
              <path d="M29.5 37 Q32 39.2 34.5 37" fill="none" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Long flowing parted hair & shoulders + face */}
            <path d="M32 10 C22 10, 15 17, 14 27 C13.5 34, 10 42, 12 52 C17 54, 21 52, 24 49 C26 53, 38 53, 40 49 C43 52, 47 54, 52 52 C54 42, 50.5 34, 50 27 C49 17, 42 10, 32 10 Z" />
          </g>
        </svg>
      );

    case 'libra':
      // Balanced weighing scale (tarazu)
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          {/* Top finial & central pillar */}
          <circle cx="32" cy="11" r="2.6" />
          <rect x="30.4" y="13.5" width="3.2" height="35" rx="1.4" />
          {/* Base */}
          <path d="M20 51.5 C22 47.5, 42 47.5, 44 51.5 Z" />
          <rect x="17" y="51.5" width="30" height="3" rx="1.5" />
          {/* Crossbar */}
          <path
            d="M14 20 C21 22, 27 17, 32 17 C37 17, 43 22, 50 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="14" cy="20" r="2.2" />
          <circle cx="50" cy="20" r="2.2" />
          {/* Left pan strings & dish */}
          <path d="M14 21 L8 37 M14 21 L20 37" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6.5 37 H21.5 C20.5 42.5, 7.5 42.5, 6.5 37 Z" />
          {/* Right pan strings & dish */}
          <path d="M50 21 L44 37 M50 21 L56 37" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M42.5 37 H57.5 C56.5 42.5, 43.5 42.5, 42.5 37 Z" />
        </svg>
      );

    case 'scorpio':
      // Scorpion (bichhu) with front pincers, legs, and curved stinger tail
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              <path d="M27 29 H37 M26.5 34 H37.5 M27 39 H37" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Segmented body */}
            <ellipse cx="32" cy="33" rx="6.5" ry="11" />
            {/* Front pincer arms & claws */}
            <path d="M27 24 C20 22, 18 15, 22.5 11 C24 14, 23 17, 25.5 17.5 C25 14, 26 11, 28.5 11.5 C28 16, 26 20, 29 23 Z" />
            <path d="M37 24 C44 22, 46 15, 41.5 11 C40 14, 41 17, 38.5 17.5 C39 14, 38 11, 35.5 11.5 C36 16, 38 20, 35 23 Z" />
            {/* Legs */}
            <path d="M26 29 L17 27 L14 31" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M25.5 33.5 L16 34.5 L13.5 39" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M26 38 L18 42 L16.5 47" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M38 29 L47 27 L50 31" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M38.5 33.5 L48 34.5 L50.5 39" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M38 38 L46 42 L47.5 47" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            {/* Curved stinger tail */}
            <path
              d="M32 43 C32 52, 42 56, 47 50 C50.5 46, 48 39, 43.5 39.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path d="M44 37 L40 40.5 L45.5 42.5 Z" />
          </g>
        </svg>
      );

    case 'sagittarius':
      // Bow and Arrow (dhanush)
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          {/* Bow arc */}
          <path
            d="M27 11 C38 16, 42 24, 41 32 C42 40, 38 48, 27 53"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          {/* Bow tips */}
          <circle cx="27" cy="11" r="2.2" />
          <circle cx="27" cy="53" r="2.2" />
          {/* Bowstring */}
          <line x1="27" y1="11" x2="27" y2="53" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          {/* Arrow shaft */}
          <line x1="12" y1="32" x2="51" y2="32" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          {/* Arrowhead */}
          <path d="M55 32 L45 25.5 L47.5 32 L45 38.5 Z" />
          {/* Fletching tail feathers */}
          <path d="M12 32 L18 26.5 H22.5 L17 32 L22.5 37.5 H18 Z" />
        </svg>
      );

    case 'capricorn':
      // Goat head (bakri) with tall sweeping horns & beard
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              {/* Horn ridges */}
              <path d="M21 15 L25 17 M17 11 L21 13 M43 15 L39 17 M47 11 L43 13" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
              {/* Eyes & nostrils */}
              <ellipse cx="26.5" cy="30" rx="2" ry="1.3" fill="black" transform="rotate(14 26.5 30)" />
              <ellipse cx="37.5" cy="30" rx="2" ry="1.3" fill="black" transform="rotate(-14 37.5 30)" />
              <path d="M29.5 41.5 L32 43.5 L34.5 41.5" fill="none" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Tall sweeping goat horns */}
            <path d="M27 22 C24 14, 17 9, 10 9 C15 13, 19 18, 22 25 Z" />
            <path d="M37 22 C40 14, 47 9, 54 9 C49 13, 45 18, 42 25 Z" />
            {/* Pointed ears */}
            <path d="M23 26 L13 28.5 C15 32.5, 19 32.5, 23 30 Z" />
            <path d="M41 26 L51 28.5 C49 32.5, 45 32.5, 41 30 Z" />
            {/* Tapered goat face & chin beard */}
            <path d="M23.5 22 C28 19.5, 36 19.5, 40.5 22 L41 31 L36.5 44 L34.5 52 L32 55.5 L29.5 52 L27.5 44 L23 31 Z" />
          </g>
        </svg>
      );

    case 'aquarius':
      // Water pot / pitcher (ghada) with splashes from top
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          {/* Splashing water streams & droplets from top */}
          <path
            d="M32 23 V12 M28 23 C25 16, 21 13, 17 15 M36 23 C39 16, 43 13, 47 15 M25 23 C20 19, 15 19, 13 22 M39 23 C44 19, 49 19, 51 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="9" r="1.8" />
          <circle cx="15" cy="15.5" r="1.7" />
          <circle cx="49" cy="15.5" r="1.7" />
          {/* Rim */}
          <rect x="23" y="23.5" width="18" height="3.8" rx="1.9" />
          {/* Neck */}
          <rect x="25.5" y="27" width="13" height="3.5" />
          {/* Side handles */}
          <path d="M24 31 C17 31, 17 39, 22 40" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M40 31 C47 31, 47 39, 42 40" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          {/* Pot belly & flat base */}
          <path d="M25.5 30 C18 33, 18 46, 24.5 50.5 L24 53.5 H40 L39.5 50.5 C46 46, 46 33, 38.5 30 Z" />
        </svg>
      );

    case 'pisces':
      // Two fish swimming in a circle (2 machli)
      return (
        <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="64" height="64" fill="white" />
              <circle cx="42" cy="20" r="1.6" fill="black" />
              <circle cx="22" cy="44" r="1.6" fill="black" />
              <path d="M36 16 C35 20, 35 22, 37 25" fill="none" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M28 48 C29 44, 29 42, 27 39" fill="none" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {/* Top fish curving right */}
            <path d="M16 33 C17 20, 29 12, 42 15 C46 16, 49 19, 49 22 C46 25, 39 26, 33 24 C27 22, 23 25, 21 31 L14 38 L15 32 L10 30 Z" />
            {/* Dorsal fin top fish */}
            <path d="M25 14 L32 10 L35 15 Z" />
            {/* Bottom fish curving left */}
            <path d="M48 31 C47 44, 35 52, 22 49 C18 48, 15 45, 15 42 C18 39, 25 38, 31 40 C37 42, 41 39, 43 33 L50 26 L49 32 L54 34 Z" />
            {/* Dorsal fin bottom fish */}
            <path d="M39 50 L32 54 L29 49 Z" />
          </g>
        </svg>
      );
  }
};
