const fs = require('fs');
const path = require('path');

const publicDir = path.resolve(__dirname, '../public');

const svgs = {
  sleepy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="slpGrad" cx="42%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#FFF36D" />
      <stop offset="65%" stop-color="#FFCC00" />
      <stop offset="100%" stop-color="#F5A600" />
    </radialGradient>
    <radialGradient id="bblGrad" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#E0F7FF" />
      <stop offset="50%" stop-color="#80D8FF" />
      <stop offset="100%" stop-color="#00B0FF" />
    </radialGradient>
  </defs>
  <path d="M44 14C42 8 38 4 33 2c3 7 8 10 11 12z" fill="#F5A600" />
  <path d="M48 15C48 9 44 4 38 1c4 8 8 12 10 14z" fill="#FFCC00" />
  <circle cx="50" cy="52" r="42" fill="url(#slpGrad)" />
  <path d="M26 49c3 4 8 4 12 0" fill="none" stroke="#3E2723" stroke-width="3.6" stroke-linecap="round" />
  <path d="M62 49c3 4 8 4 12 0" fill="none" stroke="#3E2723" stroke-width="3.6" stroke-linecap="round" />
  <path d="M27 41c3-2 7-2 10 0" fill="none" stroke="#4E342E" stroke-width="2.4" stroke-linecap="round" />
  <path d="M63 41c3-2 7-2 10 0" fill="none" stroke="#4E342E" stroke-width="2.4" stroke-linecap="round" />
  <ellipse cx="50" cy="68" rx="8.5" ry="9" fill="#212121" />
  <path d="M49 68c0 0-4 12-3 18 1 5 7 5 8 0 1-6-3-18-3-18" fill="url(#bblGrad)" opacity="0.9" />
  <ellipse cx="52" cy="80" rx="1.6" ry="3.2" fill="#FFFFFF" opacity="0.85" />
</svg>`,

  laugh: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="lfGrad" cx="42%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#FFF36D" />
      <stop offset="65%" stop-color="#FFCC00" />
      <stop offset="100%" stop-color="#F5A600" />
    </radialGradient>
  </defs>
  <path d="M44 14C42 8 38 4 33 2c3 7 8 10 11 12z" fill="#F5A600" />
  <path d="M49 15C49 9 45 4 39 1c4 8 8 12 10 14z" fill="#FFCC00" />
  <circle cx="50" cy="52" r="42" fill="url(#lfGrad)" />
  <path d="M26 36c4-4 10-3 14 1" fill="none" stroke="#3E2723" stroke-width="3.2" stroke-linecap="round" />
  <path d="M60 36c4-4 10-3 14 1" fill="none" stroke="#3E2723" stroke-width="3.2" stroke-linecap="round" />
  <ellipse cx="36" cy="45" rx="5" ry="3" fill="#212121" transform="rotate(-15 36 45)" />
  <ellipse cx="64" cy="45" rx="5" ry="3" fill="#212121" transform="rotate(-15 64 45)" />
  <path d="M22 55c0 0 7 24 28 24s28-24 28-24H22z" fill="#212121" />
  <path d="M26 55h48c0 3-4 6-10 6H36c-6 0-10-3-10-6z" fill="#FFFFFF" />
  <path d="M36 71c4-4 10-4 14 0 5 5 10 5 14 0-3 6-9 8-14 8s-11-2-14-8z" fill="#E53935" />
</svg>`,

  kiss: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="ksGrad" cx="42%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#FFF36D" />
      <stop offset="65%" stop-color="#FFCC00" />
      <stop offset="100%" stop-color="#F5A600" />
    </radialGradient>
  </defs>
  <path d="M58 13c2-6 7-10 12-11-3 7-8 10-12 11z" fill="#F5A600" />
  <path d="M54 14c1-6 5-11 11-13-4 8-8 12-11 13z" fill="#FFCC00" />
  <circle cx="50" cy="52" r="42" fill="url(#ksGrad)" />
  <path d="M28 38c3-3 8-3 11 0" fill="none" stroke="#4E342E" stroke-width="3.2" stroke-linecap="round" />
  <path d="M61 36c4-3 9-2 12 2" fill="none" stroke="#4E342E" stroke-width="3.2" stroke-linecap="round" />
  <path d="M28 47c3 3 8 3 11 0" fill="none" stroke="#212121" stroke-width="3.6" stroke-linecap="round" />
  <ellipse cx="68" cy="46" rx="6.5" ry="8" fill="#FFFFFF" />
  <ellipse cx="66" cy="46" rx="4.5" ry="6" fill="#1A237E" />
  <circle cx="68" cy="44" r="1.8" fill="#FFFFFF" />
  <path d="M64 57c2 2 3 5 0 7-2 1-4-1-4-3 0 2-2 4-4 3-3-2-2-5 0-7" fill="#3E2723" />
  <path d="M74 57c0-3 3-5 5.5-5 2 0 3.5 1.5 3.5 3 0-1.5 1.5-3 3.5-3 2.5 0 5.5 2 5.5 5 0 5-8 9-9 10-1-1-9-5-9-10z" fill="#E53935" />
</svg>`,

  brokenHeart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <linearGradient id="brkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF4B4B" />
      <stop offset="45%" stop-color="#E52B38" />
      <stop offset="100%" stop-color="#A81525" />
    </linearGradient>
  </defs>
  <path d="M50 86S16 66 16 38c0-14 10-24 23-24 7 0 13 4 17 10 4-6 10-10 17-10 13 0 23 10 23 24 0 28-34 48-46 48z" fill="url(#brkGrad)" />
  <path d="M37 20c-8 0-15 7-15 16 0 10 8 20 18 29" fill="none" stroke="#FFA4A4" stroke-width="3.5" stroke-linecap="round" opacity="0.65" />
  <polygon points="49,18 52,32 44,45 56,58 45,72 50,86 46,86 41,72 52,58 40,45 48,32 45,18" fill="#FFFFFF" />
</svg>`,

  heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="htGrad" cx="38%" cy="32%" r="65%">
      <stop offset="0%" stop-color="#FF5252" />
      <stop offset="60%" stop-color="#E53935" />
      <stop offset="100%" stop-color="#B71C1C" />
    </radialGradient>
  </defs>
  <path d="M50 88S15 67 15 38c0-14 11-24 24-24 7 0 14 4 18 11 4-7 11-11 18-11 13 0 24 10 24 24 0 29-35 50-49 50z" fill="url(#htGrad)" />
  <ellipse cx="36" cy="30" rx="9" ry="5" fill="#FFA4A4" opacity="0.45" transform="rotate(-30 36 30)" />
</svg>`,

  devil: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="dvGrad" cx="48%" cy="40%" r="58%">
      <stop offset="0%" stop-color="#E53935" />
      <stop offset="65%" stop-color="#B71C1C" />
      <stop offset="100%" stop-color="#640D14" />
    </radialGradient>
  </defs>
  <polygon points="26,42 16,14 36,28" fill="#1A1A1A" stroke="#000000" stroke-width="1.5" stroke-linejoin="round" />
  <polygon points="74,42 84,14 64,28" fill="#1A1A1A" stroke="#000000" stroke-width="1.5" stroke-linejoin="round" />
  <circle cx="50" cy="54" r="40" fill="url(#dvGrad)" />
  <path d="M25 40l16 8M75 40l-16 8" stroke="#1A1A1A" stroke-width="4.2" stroke-linecap="round" />
  <ellipse cx="34" cy="50" rx="9" ry="6" fill="#FFFFFF" transform="rotate(18 34 50)" />
  <ellipse cx="66" cy="50" rx="9" ry="6" fill="#FFFFFF" transform="rotate(-18 66 50)" />
  <circle cx="35" cy="50" r="3.6" fill="#1A1A1A" />
  <circle cx="65" cy="50" r="3.6" fill="#1A1A1A" />
  <path d="M30 66c0 0 7 14 20 14s20-14 20-14H30z" fill="#1A1A1A" />
  <polygon points="38,66 42,66 40,74" fill="#FFFFFF" />
  <polygon points="58,66 62,66 60,74" fill="#FFFFFF" />
</svg>`,

  crying: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="crGrad" cx="42%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#FFF36D" />
      <stop offset="65%" stop-color="#FFCC00" />
      <stop offset="100%" stop-color="#F5A600" />
    </radialGradient>
    <linearGradient id="trGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#40C4FF" />
      <stop offset="100%" stop-color="#0091EA" />
    </linearGradient>
  </defs>
  <path d="M45 13C43 7 39 3 34 1c3 7 8 10 11 12z" fill="#F5A600" />
  <path d="M50 14C50 8 46 3 40 0c4 8 8 12 10 14z" fill="#FFCC00" />
  <circle cx="50" cy="52" r="42" fill="url(#crGrad)" />
  <path d="M26 44c4-4 10-2 12 2" fill="none" stroke="#4E342E" stroke-width="3.4" stroke-linecap="round" />
  <path d="M62 46c2-4 8-6 12-2" fill="none" stroke="#4E342E" stroke-width="3.4" stroke-linecap="round" />
  <rect x="29" y="47" width="8" height="42" rx="4" fill="url(#trGrad)" />
  <rect x="31" y="49" width="3" height="36" rx="1.5" fill="#B3E5FC" opacity="0.75" />
  <rect x="63" y="47" width="8" height="42" rx="4" fill="url(#trGrad)" />
  <rect x="65" y="49" width="3" height="36" rx="1.5" fill="#B3E5FC" opacity="0.75" />
  <ellipse cx="50" cy="68" rx="8" ry="14" fill="#3E2723" />
  <ellipse cx="50" cy="74" rx="5.5" ry="5.5" fill="#D32F2F" />
</svg>`,

  angry: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <linearGradient id="angGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#D50000" />
      <stop offset="55%" stop-color="#FF6D00" />
      <stop offset="100%" stop-color="#FFD600" />
    </linearGradient>
  </defs>
  <circle cx="50" cy="52" r="42" fill="url(#angGrad)" />
  <path d="M24 38l18 8M76 38l-18 8" stroke="#212121" stroke-width="4.5" stroke-linecap="round" />
  <ellipse cx="35" cy="49" rx="7.5" ry="6" fill="#FFFFFF" transform="rotate(-15 35 49)" />
  <ellipse cx="65" cy="49" rx="7.5" ry="6" fill="#FFFFFF" transform="rotate(15 65 49)" />
  <circle cx="37" cy="49" r="3.2" fill="#212121" />
  <circle cx="63" cy="49" r="3.2" fill="#212121" />
  <path d="M30 64c0 0 8-3 20-3s20 3 20 3c0 0-4 13-20 13s-20-13-20-13z" fill="#212121" />
  <path d="M35 64h30c-2 4-6 6-15 6s-13-2-15-6z" fill="#FFFFFF" />
  <line x1="50" y1="64" x2="50" y2="70" stroke="#757575" stroke-width="1.2" />
</svg>`
};

const superList = [
  svgs.sleepy,
  svgs.laugh,
  svgs.kiss,
  svgs.brokenHeart,
  svgs.heart,
  svgs.devil,
  svgs.crying,
  svgs.angry,
];

// Ensure directories
['super', 'hasya', 'prem', 'dukhi', 'rag'].forEach((cat) => {
  const dir = path.join(publicDir, 'stickers', cat);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Write super stickers
superList.forEach((svgContent, idx) => {
  const id = idx + 1;
  const basePath = path.join(publicDir, 'stickers', 'super', `${id}`);
  fs.writeFileSync(`${basePath}.svg`, svgContent, 'utf8');
  fs.writeFileSync(`${basePath}.webp`, svgContent, 'utf8');
  if (id === 3) {
    fs.writeFileSync(`${basePath}.gif`, svgContent, 'utf8');
  }
});

// Write hasya
const hasyaDir = path.join(publicDir, 'stickers', 'hasya');
fs.writeFileSync(path.join(hasyaDir, '1.svg'), svgs.laugh, 'utf8');
fs.writeFileSync(path.join(hasyaDir, '1.webp'), svgs.laugh, 'utf8');
fs.writeFileSync(path.join(hasyaDir, '2.svg'), svgs.laugh, 'utf8');
fs.writeFileSync(path.join(hasyaDir, '2.webp'), svgs.laugh, 'utf8');

// Write prem
const premDir = path.join(publicDir, 'stickers', 'prem');
fs.writeFileSync(path.join(premDir, '1.svg'), svgs.heart, 'utf8');
fs.writeFileSync(path.join(premDir, '1.webp'), svgs.heart, 'utf8');
fs.writeFileSync(path.join(premDir, '2.svg'), svgs.kiss, 'utf8');
fs.writeFileSync(path.join(premDir, '2.webp'), svgs.kiss, 'utf8');

// Write dukhi
const dukhiDir = path.join(publicDir, 'stickers', 'dukhi');
fs.writeFileSync(path.join(dukhiDir, '1.svg'), svgs.crying, 'utf8');
fs.writeFileSync(path.join(dukhiDir, '1.webp'), svgs.crying, 'utf8');
fs.writeFileSync(path.join(dukhiDir, '2.svg'), svgs.brokenHeart, 'utf8');
fs.writeFileSync(path.join(dukhiDir, '2.webp'), svgs.brokenHeart, 'utf8');

// Write rag
const ragDir = path.join(publicDir, 'stickers', 'rag');
fs.writeFileSync(path.join(ragDir, '1.svg'), svgs.angry, 'utf8');
fs.writeFileSync(path.join(ragDir, '1.webp'), svgs.angry, 'utf8');
fs.writeFileSync(path.join(ragDir, '2.svg'), svgs.devil, 'utf8');
fs.writeFileSync(path.join(ragDir, '2.webp'), svgs.devil, 'utf8');

console.log('Successfully generated all sticker static assets in public/stickers/');
