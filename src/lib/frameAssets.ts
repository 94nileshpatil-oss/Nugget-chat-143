const ADMIN_CROWN_FRAME_URL = '/assets/admin_seat_crown_frame.png';

export interface FrameItemDefinition {
  id: string;
  name: string;
  cost: number;
  durationLabel: string;
  tag?: string;
  category: 'frames' | 'animated_avatars' | 'mini_profile';
  storeGroup?: 'animated' | 'zodiac' | 'vip' | 'treasure' | 'exclusive' | 'birthday';
  isAnimated?: boolean;
  symbol?: string;
  badge?: string;
  gradient: string;
  description: string;
  scale?: string;
  top?: string;
  left?: string;
  svgDataUri?: string;
}

export const FRAME_DEFINITIONS: Record<string, FrameItemDefinition> = {
  white_border: {
    id: 'white_border',
    name: 'Classic White Border',
    cost: 0,
    durationLabel: 'Default',
    tag: 'Default',
    category: 'frames',
    storeGroup: 'vip',
    gradient: 'from-white via-slate-100 to-white',
    description: 'Default 512px white circular border ring when no 24h store frame is active.',
    svgDataUri: '/frames/white_border_frame_512.png',
  },
  // =========================================================================
  // DAILY PASS & FEATURED STORE FRAMES (1-DAY / 24 HOURS AUTO-EXPIRY)
  // =========================================================================
  fire: {
    id: 'fire',
    name: 'Fire King',
    cost: 149,
    durationLabel: '1 Day',
    tag: 'HOT',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: true,
    symbol: '🔥 HOT',
    badge: '🔥',
    gradient: 'from-orange-500 via-red-500 to-amber-300',
    description: 'Blazing animated Fire King ring that shines around your avatar for 1 day.',
  },
  evil_eye: {
    id: 'evil_eye',
    name: 'Nazar',
    cost: 5,
    durationLabel: '1 Day',
    tag: 'BEST SELLER',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: false,
    symbol: '🧿 BEST SELLER',
    badge: '🧿',
    gradient: 'from-blue-600 via-cyan-400 to-indigo-600',
    description: 'Protective Nazar blue evil-eye charm ring for 1 day.',
  },
  dragon: {
    id: 'dragon',
    name: 'Golden Dragon',
    cost: 10,
    durationLabel: '1 Day',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: true,
    badge: '🐉',
    gradient: 'from-yellow-300 via-amber-500 to-orange-600',
    description: 'Animated Golden Dragon aura ring around your profile for 1 day.',
  },
  heart: {
    id: 'heart',
    name: 'Red Heart',
    cost: 30,
    durationLabel: '1 Day',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: false,
    badge: '❤️',
    gradient: 'from-rose-500 via-red-500 to-pink-500',
    description: 'Classic crimson Red Heart romantic border frame for 1 day.',
  },
  crown: {
    id: 'crown',
    name: 'Royal Crown',
    cost: 6,
    durationLabel: '1 Day',
    tag: 'SALE',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: false,
    symbol: '👑 SALE',
    badge: '👑',
    gradient: 'from-amber-300 via-yellow-500 to-amber-600',
    description: 'Golden Royal Crown ring on special daily sale for 1 day.',
  },
  flower: {
    id: 'flower',
    name: 'White Flower',
    cost: 59,
    durationLabel: '1 Day',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: false,
    badge: '🌸',
    gradient: 'from-white via-pink-100 to-emerald-200',
    description: 'Pure White Flower blossom garland ring for 1 day.',
  },
  butterfly: {
    id: 'butterfly',
    name: 'Blue Butterfly',
    cost: 10,
    durationLabel: 'Trial 24h',
    tag: 'FREE TRIAL',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: true,
    symbol: '🦋 FREE TRIAL',
    badge: '🦋',
    gradient: 'from-sky-300 via-blue-500 to-cyan-400',
    description: 'Animated sapphire Blue Butterfly shimmer ring trial.',
  },
  star: {
    id: 'star',
    name: 'Star King',
    cost: 12,
    durationLabel: '1 Day',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: false,
    badge: '⭐',
    gradient: 'from-yellow-200 via-amber-400 to-yellow-500',
    description: 'Shining golden Star King spotlight border for 1 day.',
  },
  snow: {
    id: 'snow',
    name: 'Snow Queen',
    cost: 20,
    durationLabel: '1 Day',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: true,
    badge: '❄️',
    gradient: 'from-cyan-200 via-sky-300 to-indigo-300',
    description: 'Animated frosted Snow Queen ice-crystal aura for 1 day.',
  },
  golden_angel_hearts: {
    id: 'golden_angel_hearts',
    name: 'Golden Angel Hearts',
    cost: 299,
    durationLabel: '24 Hours',
    category: 'frames',
    storeGroup: 'vip',
    isAnimated: true,
    gradient: 'from-amber-200 via-yellow-400 to-amber-600',
    description:
      'Minimal shiny metallic gold ring with floating glossy red hearts on both sides and sculpted golden angel wings at bottom center (24h).',
  },
  // =========================================================================
  // BIRTHDAY & CELEBRATION FRAMES COLLECTION (24 HOURS ONLY - FROM STORE)
  // =========================================================================
  bday_royal_baroque_crown: {
    id: 'bday_royal_baroque_crown',
    name: 'Royal Crown & Diamond Stars',
    cost: 2480,
    durationLabel: '24 Hours',
    tag: 'Ultra VIP',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: true,
    symbol: '👑 Royal Bday',
    badge: '👑',
    gradient: 'from-amber-200 via-yellow-500 to-rose-700',
    description:
      '24K baroque filigree gold ring with tilted burgundy velvet crown, 5 diamond stars, metallic balloons & ribbon gift (24h).',
  },
  bday_ribbon_cake_wreath: {
    id: 'bday_ribbon_cake_wreath',
    name: 'Silk Ribbon & Cake Wreath',
    cost: 2180,
    durationLabel: '24 Hours',
    tag: 'Deluxe 3D',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: true,
    symbol: '🎂 Ribbon',
    badge: '🎂',
    gradient: 'from-rose-400 via-pink-300 to-indigo-400',
    description:
      'Pearl-lavender ring wrapped in spiraled crimson satin ribbons, iridescent balloons, glowing 2-tier cake & heart letter (24h).',
  },
  bday_kawaii_unicorn_arch: {
    id: 'bday_kawaii_unicorn_arch',
    name: 'Kawaii Arch & Unicorn Cake',
    cost: 1880,
    durationLabel: '24 Hours',
    tag: 'VIP Cute',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: true,
    symbol: '🦄 Party',
    badge: '🎈',
    gradient: 'from-pink-400 via-amber-300 to-sky-400',
    description:
      'Glossy pink-gold birthday arch with golden wire lanterns, 6 bow-kitties, rainbow balloons & 2-tier unicorn cake (24h).',
  },
  bday_hbd_gift: {
    id: 'bday_hbd_gift',
    name: 'Happy Birthday HBD',
    cost: 299,
    durationLabel: '24 Hours',
    tag: 'Birthday',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: true,
    symbol: '🎂 HBD',
    badge: '🎁',
    gradient: 'from-pink-500 via-purple-500 to-yellow-400',
    description: 'Vibrant HBD marquee arch with celebration bead garland and purple gift box with golden bow (24h).',
  },
  bday_cake_delight: {
    id: 'bday_cake_delight',
    name: 'Birthday Cake Delight',
    cost: 699,
    durationLabel: '24 Hours',
    tag: 'Birthday Cake',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: true,
    symbol: '🕯️ Cake',
    badge: '🎂',
    gradient: 'from-amber-200 via-orange-400 to-rose-500',
    description: 'Artisanal frosted birthday cake with flickering candles, cherries, and rainbow sprinkles ring (24h).',
  },
  bday_party_hat: {
    id: 'bday_party_hat',
    name: 'Party Hat & Bunny Ears',
    cost: 449,
    durationLabel: '24 Hours',
    tag: 'Party Hat',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: false,
    symbol: '🎉 Party',
    badge: '🥳',
    gradient: 'from-sky-400 via-blue-500 to-amber-300',
    description: 'Striped colorful birthday party cone hat with pom-pom and playful celebration ears (24h).',
  },
  bday_fireworks_2022: {
    id: 'bday_fireworks_2022',
    name: 'Festive Fireworks 2022',
    cost: 299,
    durationLabel: '24 Hours',
    tag: 'Celebration',
    category: 'frames',
    storeGroup: 'birthday',
    isAnimated: false,
    symbol: '🎆 Fireworks',
    badge: '✨',
    gradient: 'from-yellow-400 via-orange-500 to-red-600',
    description: 'Exploding golden fireworks rockets with radiant celebration ring and festive 2022 ribbon (24h).',
  },
  // =========================================================================
  // LATEST ANIMATED LUXURY FRAMES COLLECTION (24 HOURS ONLY)
  // =========================================================================
  anim_celestial_phoenix: {
    id: 'anim_celestial_phoenix',
    name: 'Celestial Fire Phoenix',
    cost: 1580,
    durationLabel: '24 Hours',
    tag: 'New Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '🔥 Animated',
    badge: '🦅',
    gradient: 'from-yellow-300 via-orange-500 to-rose-600',
    description: 'Animated blazing golden-crimson phoenix wings with rotating solar ember halo (24h).',
  },
  anim_royal_galaxy_crown: {
    id: 'anim_royal_galaxy_crown',
    name: 'Royal Galaxy Crown',
    cost: 1680,
    durationLabel: '24 Hours',
    tag: 'New Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '👑 Animated',
    badge: '👑',
    gradient: 'from-sky-400 via-purple-500 to-pink-500',
    description: 'Orbiting cosmic nebula constellation ring with levitating sapphire imperial crown (24h).',
  },
  anim_cyber_hologram: {
    id: 'anim_cyber_hologram',
    name: 'Cyber Hologram Pulse',
    cost: 1380,
    durationLabel: '24 Hours',
    tag: 'New Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '⚡ Animated',
    badge: '⚡',
    gradient: 'from-cyan-400 via-fuchsia-500 to-blue-500',
    description: 'Counter-rotating dual neon cyan and magenta HUD hologram energy rings (24h).',
  },
  anim_sakura_butterfly: {
    id: 'anim_sakura_butterfly',
    name: 'Sakura Crystal Butterfly',
    cost: 1320,
    durationLabel: '24 Hours',
    tag: 'New Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '🦋 Animated',
    badge: '🦋',
    gradient: 'from-pink-300 via-rose-400 to-amber-200',
    description: 'Fluttering crystal rose-gold butterflies around a shimmering pearl blossom ring (24h).',
  },
  anim_dragon_emperor: {
    id: 'anim_dragon_emperor',
    name: 'Golden Dragon Emperor',
    cost: 1880,
    durationLabel: '24 Hours',
    tag: 'VIP Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '🐉 Animated',
    badge: '🐉',
    gradient: 'from-emerald-400 via-yellow-400 to-teal-600',
    description: 'Rotating imperial jade-gold aura with dragon horns and levitating emerald pearl (24h).',
  },
  anim_diamond_tiara: {
    id: 'anim_diamond_tiara',
    name: 'Diamond Luxe Tiara',
    cost: 1750,
    durationLabel: '24 Hours',
    tag: 'VIP Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '💎 Animated',
    badge: '💎',
    gradient: 'from-white via-sky-200 to-pink-200',
    description: 'Sparkling platinum-diamond princess tiara with sweeping prismatic crystal sheen (24h).',
  },
  anim_thunder_zeus: {
    id: 'anim_thunder_zeus',
    name: 'Thunder Storm Bolt',
    cost: 1450,
    durationLabel: '24 Hours',
    tag: 'New Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '🌩️ Animated',
    badge: '⚡',
    gradient: 'from-sky-400 via-yellow-400 to-blue-600',
    description: 'Crackling electric cobalt-gold storm ring with flashing twin thunderbolts (24h).',
  },
  anim_aurora_seraph: {
    id: 'anim_aurora_seraph',
    name: 'Aurora Seraphim Wings',
    cost: 1620,
    durationLabel: '24 Hours',
    tag: 'New Animated',
    category: 'frames',
    storeGroup: 'animated',
    isAnimated: true,
    symbol: '✨ Animated',
    badge: '🪽',
    gradient: 'from-teal-300 via-purple-400 to-sky-400',
    description: 'Breathing iridescent aurora angel wings paired with a golden seraphim halo (24h).',
  },
  // =========================================================================
  // 12 ZODIAC & CELESTIAL COLLECTION (24 HOURS ONLY)
  // =========================================================================
  zodiac_aries: {
    id: 'zodiac_aries',
    name: 'Aries Crystal Ram',
    cost: 880,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♈ Aries',
    badge: '♈',
    gradient: 'from-sky-300 via-cyan-300 to-pink-400',
    description: 'Pastel curled ram horns with ice-blue halo and crystal wing crest (24h).',
  },
  zodiac_taurus: {
    id: 'zodiac_taurus',
    name: 'Taurus Golden Bull',
    cost: 980,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♉ Taurus',
    badge: '♉',
    gradient: 'from-yellow-200 via-amber-400 to-yellow-600',
    description: 'Gleaming gold bull horns with royal nose-ring crest and ruby base (24h).',
  },
  zodiac_gemini: {
    id: 'zodiac_gemini',
    name: 'Gemini Star & Moon',
    cost: 1080,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♊ Gemini',
    badge: '♊',
    gradient: 'from-blue-400 via-sky-400 to-pink-400',
    description: 'Golden crescent moons, sky stars, and dual pink-cyan angel wings (24h).',
  },
  zodiac_cancer: {
    id: 'zodiac_cancer',
    name: 'Cancer Flame Claws',
    cost: 880,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♋ Cancer',
    badge: '♋',
    gradient: 'from-orange-300 via-orange-500 to-rose-500',
    description: 'Warm sunset amber ring with twin coral claws and golden heart (24h).',
  },
  zodiac_leo: {
    id: 'zodiac_leo',
    name: 'Leo Royal Lion Mane',
    cost: 1280,
    durationLabel: '24 Hours',
    tag: 'Hot',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♌ Leo',
    badge: '♌',
    gradient: 'from-yellow-300 via-amber-500 to-orange-600',
    description: 'Crowned golden lion ears, flowing royal mane, and golden tail tuft (24h).',
  },
  zodiac_virgo: {
    id: 'zodiac_virgo',
    name: 'Virgo Seraphim Heart',
    cost: 1180,
    durationLabel: '24 Hours',
    tag: 'Popular',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♍ Virgo',
    badge: '♍',
    gradient: 'from-sky-200 via-purple-300 to-pink-300',
    description: 'Pure white angel wings flanking a lavender Virgo heart and rose crystal (24h).',
  },
  zodiac_libra: {
    id: 'zodiac_libra',
    name: 'Libra Celestial Scales',
    cost: 980,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♎ Libra',
    badge: '♎',
    gradient: 'from-blue-400 via-sky-300 to-amber-300',
    description: 'Starry blue ribbon with twin hanging golden scales of harmony (24h).',
  },
  zodiac_scorpio: {
    id: 'zodiac_scorpio',
    name: 'Scorpio Violet Stinger',
    cost: 1150,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♏ Scorpio',
    badge: '♏',
    gradient: 'from-fuchsia-400 via-purple-500 to-indigo-500',
    description: 'Mystic amethyst scorpion tail arch with glowing twin violet claws (24h).',
  },
  zodiac_sagittarius: {
    id: 'zodiac_sagittarius',
    name: 'Sagittarius Starlight Bow',
    cost: 1050,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♐ Sagittarius',
    badge: '♐',
    gradient: 'from-pink-400 via-indigo-400 to-sky-400',
    description: 'Cosmic periwinkle ring pierced by a crystal heart arrow and rose feathers (24h).',
  },
  zodiac_capricorn: {
    id: 'zodiac_capricorn',
    name: 'Capricorn Frost Sea-Goat',
    cost: 950,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♑ Capricorn',
    badge: '♑',
    gradient: 'from-sky-300 via-indigo-500 to-cyan-400',
    description: 'Frosted sea-goat horns paired with a swirling azure ocean wave tail (24h).',
  },
  zodiac_aquarius: {
    id: 'zodiac_aquarius',
    name: 'Aquarius Starry Amphora',
    cost: 1120,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♒ Aquarius',
    badge: '♒',
    gradient: 'from-sky-400 via-teal-400 to-emerald-400',
    description: 'Tilted sapphire water amphora pouring sparkling turquoise stardust (24h).',
  },
  zodiac_pisces: {
    id: 'zodiac_pisces',
    name: 'Pisces Twin Starlight Koi',
    cost: 1200,
    durationLabel: '24 Hours',
    tag: 'Zodiac',
    category: 'frames',
    storeGroup: 'zodiac',
    symbol: '♓ Pisces',
    badge: '♓',
    gradient: 'from-blue-500 via-sky-400 to-indigo-500',
    description: 'Deep starry sapphire ring with luminous silver-cyan twin koi fish (24h).',
  },

  // =========================================================================
  // SEAT #1 ATTACHED ADMIN CROWN + 24H VIP & TREASURE FRAMES
  // =========================================================================
  admin_golden_crown: {
    id: 'admin_golden_crown',
    name: 'Admin Royal Crystal Crown',
    cost: 0,
    durationLabel: 'Seat #1 Attached',
    tag: 'Seat #1 Attached',
    category: 'frames',
    storeGroup: 'exclusive',
    badge: '👑 Seat #1 Attached',
    gradient: 'from-purple-400 via-fuchsia-400 to-amber-300',
    scale: '161%',
    top: '-50%',
    left: '-50%',
    svgDataUri: ADMIN_CROWN_FRAME_URL,
    description: 'Permanently attached to Host Seat #1 even when Admin is away. Admin can also equip any 24h Store frame.',
  },
  ruby_heart: {
    id: 'ruby_heart',
    name: 'Ruby Heart Romantic',
    cost: 800,
    durationLabel: '24 Hours',
    tag: 'Popular',
    category: 'frames',
    storeGroup: 'vip',
    gradient: 'from-rose-500 via-pink-500 to-red-500',
    description: 'Enchanting romantic ruby frame with glowing crystal hearts (24h).',
  },
  cyber_neon: {
    id: 'cyber_neon',
    name: 'Cyberpunk Neon Wave',
    cost: 1200,
    durationLabel: '24 Hours',
    tag: 'Hot',
    category: 'frames',
    storeGroup: 'vip',
    gradient: 'from-cyan-400 via-blue-500 to-purple-600',
    description: 'Futuristic glowing neon circuit ring with pulsing audio energy (24h).',
  },
  dj_neon: {
    id: 'dj_neon',
    name: 'DJ Night Beats Ring',
    cost: 950,
    durationLabel: '24 Hours',
    tag: 'Party',
    category: 'frames',
    storeGroup: 'vip',
    gradient: 'from-fuchsia-500 via-purple-500 to-indigo-500',
    description: 'Club party turntable frame with glowing equalizer lights (24h).',
  },
  starlight_angel: {
    id: 'starlight_angel',
    name: 'Starlight Angel Halo',
    cost: 1500,
    durationLabel: '24 Hours',
    tag: 'VIP',
    category: 'frames',
    storeGroup: 'vip',
    gradient: 'from-amber-300 via-yellow-400 to-orange-400',
    description: 'Celestial golden angel wings and glittering star aura (24h).',
  },
  emerald_dragon: {
    id: 'emerald_dragon',
    name: 'Emerald Dragon Aura',
    cost: 1432,
    durationLabel: '24 Hours',
    tag: 'Treasure',
    badge: '🐉',
    category: 'frames',
    storeGroup: 'treasure',
    gradient: 'from-emerald-400 via-green-500 to-teal-600',
    description: 'Jade dragon energy ring awarded for 24 hours from the Room Treasure Box.',
  },
  royal_sapphire: {
    id: 'royal_sapphire',
    name: 'Royal Sapphire Crest',
    cost: 1432,
    durationLabel: '24 Hours',
    tag: 'Treasure',
    badge: '💎',
    category: 'frames',
    storeGroup: 'treasure',
    gradient: 'from-blue-400 via-indigo-500 to-blue-700',
    description: 'Deep ocean sapphire crystal frame (24h) from the Room Treasure Box.',
  },
  phoenix_flame: {
    id: 'phoenix_flame',
    name: 'Phoenix Fire Wing',
    cost: 1432,
    durationLabel: '24 Hours',
    tag: 'Treasure',
    badge: '🔥',
    category: 'frames',
    storeGroup: 'treasure',
    gradient: 'from-orange-400 via-red-500 to-amber-500',
    description: 'Blazing crimson phoenix aura (24h) from the Room Treasure Box.',
  },
  amethyst_lotus: {
    id: 'amethyst_lotus',
    name: 'Amethyst Mystic Lotus',
    cost: 1432,
    durationLabel: '24 Hours',
    tag: 'Treasure',
    badge: '🪷',
    category: 'frames',
    storeGroup: 'treasure',
    gradient: 'from-purple-400 via-violet-500 to-fuchsia-600',
    description: 'Glowing mystic lotus frame (24h) awarded from the Room Treasure Box.',
  },
  aurora_prism: {
    id: 'aurora_prism',
    name: 'Aurora Ice Crystal',
    cost: 1432,
    durationLabel: '24 Hours',
    tag: 'Treasure',
    badge: '❄️',
    category: 'frames',
    storeGroup: 'treasure',
    gradient: 'from-teal-300 via-cyan-400 to-sky-500',
    description: 'Shimmering polar frost prism ring (24h) from the Room Treasure Box.',
  },
  solar_eclipse: {
    id: 'solar_eclipse',
    name: 'Solar Sunburst Ring',
    cost: 1432,
    durationLabel: '24 Hours',
    tag: 'Treasure',
    badge: '☀️',
    category: 'frames',
    storeGroup: 'treasure',
    gradient: 'from-yellow-300 via-amber-500 to-orange-600',
    description: 'Radiant golden sunburst halo (24h) from the Room Treasure Box.',
  },
};

export const TREASURE_BOX_FRAME_POOL: string[] = [
  'anim_celestial_phoenix',
  'anim_royal_galaxy_crown',
  'anim_cyber_hologram',
  'anim_sakura_butterfly',
  'zodiac_leo',
  'zodiac_virgo',
  'zodiac_gemini',
  'zodiac_pisces',
  'emerald_dragon',
  'royal_sapphire',
  'phoenix_flame',
  'amethyst_lotus',
  'aurora_prism',
  'solar_eclipse',
  'ruby_heart',
  'cyber_neon',
  'dj_neon',
  'starlight_angel',
];

// =========================================================================
// STRICT 24-HOUR STORE FRAME EXPIRY HELPERS (NO PERMANENT STORE FRAMES)
// =========================================================================
export const STORE_FRAME_DURATION_MS = 24 * 60 * 60 * 1000; // Strictly 24 Hours
export const DISABLED_FRAME_ID = 'none';

const memoryLegacyFrameExpiryMap = new Map<string, number>();

export function isFrameDisabled(rawEquipped?: unknown): boolean {
  return typeof rawEquipped === 'string' && rawEquipped.trim() === DISABLED_FRAME_ID;
}

export function isExpirableStoreFrameId(frameId?: string | null): boolean {
  if (!frameId) return false;
  if (
    frameId === 'white_border' ||
    frameId === 'admin_golden_crown' ||
    frameId === DISABLED_FRAME_ID
  ) {
    return false;
  }
  return Boolean(FRAME_DEFINITIONS[frameId]);
}

export function parseFrameToken(
  raw?: string | null
): { frameId: string; expiresAtMs: number | null } | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed === DISABLED_FRAME_ID) {
    return { frameId: DISABLED_FRAME_ID, expiresAtMs: null };
  }

  const sepIdx = trimmed.indexOf('__');
  if (sepIdx > 0) {
    const baseId = trimmed.slice(0, sepIdx);
    const tsPart = trimmed.slice(sepIdx + 2);
    if (!FRAME_DEFINITIONS[baseId]) return null;
    if (/^\d{10,16}$/.test(tsPart)) {
      const parsedMs = Number(tsPart);
      if (Number.isFinite(parsedMs) && parsedMs > 0) {
        return { frameId: baseId, expiresAtMs: parsedMs };
      }
    }
    return null;
  }

  const atIdx = trimmed.indexOf('@');
  if (atIdx > 0) {
    const baseId = trimmed.slice(0, atIdx);
    const tsPart = trimmed.slice(atIdx + 1);
    if (!FRAME_DEFINITIONS[baseId]) return null;
    if (/^\d{10,16}$/.test(tsPart)) {
      const parsedMs = Number(tsPart);
      if (Number.isFinite(parsedMs) && parsedMs > 0) {
        return { frameId: baseId, expiresAtMs: parsedMs };
      }
    }
    return null;
  }

  if (!FRAME_DEFINITIONS[trimmed]) return null;
  return { frameId: trimmed, expiresAtMs: null };
}

export function encodeStoreFrameToken(
  frameId: string,
  expiresAtMs: number = Date.now() + STORE_FRAME_DURATION_MS
): string {
  const parsed = parseFrameToken(frameId);
  const baseId = parsed ? parsed.frameId : frameId;
  if (baseId === DISABLED_FRAME_ID) {
    return DISABLED_FRAME_ID;
  }
  if (!isExpirableStoreFrameId(baseId)) {
    return 'white_border';
  }
  const safeExpiresAt = Math.min(
    Date.now() + STORE_FRAME_DURATION_MS,
    Math.max(1, Math.floor(expiresAtMs))
  );
  return `${baseId}__${safeExpiresAt}`;
}

export function getOrInitLegacyFrameExpiryMs(
  scopeKey: string,
  frameId: string,
  nowMs: number = Date.now()
): number {
  const safeScope = (scopeKey || 'anon').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'anon';
  const storageKey = `nugget_frame_mig24h_${safeScope}_${frameId}`;

  const memVal = memoryLegacyFrameExpiryMap.get(storageKey);
  if (typeof memVal === 'number' && Number.isFinite(memVal) && memVal > 0) {
    return memVal;
  }

  if (typeof window !== 'undefined') {
    try {
      const existing = window.localStorage.getItem(storageKey);
      if (existing && /^\d{10,16}$/.test(existing)) {
        const storedMs = Number(existing);
        if (Number.isFinite(storedMs) && storedMs > 0) {
          const capped = Math.min(storedMs, nowMs + STORE_FRAME_DURATION_MS);
          memoryLegacyFrameExpiryMap.set(storageKey, capped);
          return capped;
        }
      }
      const nextExp = Math.floor(nowMs + STORE_FRAME_DURATION_MS);
      window.localStorage.setItem(storageKey, String(nextExp));
      memoryLegacyFrameExpiryMap.set(storageKey, nextExp);
      return nextExp;
    } catch {
      // Fallback to in-memory map if storage is unavailable
    }
  }

  const fallbackExp = Math.floor(nowMs + STORE_FRAME_DURATION_MS);
  memoryLegacyFrameExpiryMap.set(storageKey, fallbackExp);
  return fallbackExp;
}

export function getOwnedFrameExpiresAtMs(
  ownedFrames: readonly string[] | undefined,
  targetFrameId: string,
  nowMs: number = Date.now(),
  userScopeKey: string = 'self'
): number | null {
  const parsedTarget = parseFrameToken(targetFrameId);
  const baseTarget = parsedTarget ? parsedTarget.frameId : targetFrameId;
  if (!isExpirableStoreFrameId(baseTarget)) return null;
  if (!Array.isArray(ownedFrames) || ownedFrames.length === 0) return null;

  let maxValidExpiresAt = 0;
  for (const raw of ownedFrames) {
    const parsed = parseFrameToken(raw);
    if (!parsed || parsed.frameId !== baseTarget) continue;
    const rawExp =
      parsed.expiresAtMs !== null
        ? Math.min(parsed.expiresAtMs, nowMs + STORE_FRAME_DURATION_MS + 60_000)
        : getOrInitLegacyFrameExpiryMs(userScopeKey, baseTarget, nowMs);
    if (rawExp > nowMs && rawExp > maxValidExpiresAt) {
      maxValidExpiresAt = rawExp;
    }
  }

  return maxValidExpiresAt > nowMs ? maxValidExpiresAt : null;
}

export function getOwnedFrameRemainingMs(
  ownedFrames: readonly string[] | undefined,
  targetFrameId: string,
  nowMs: number = Date.now(),
  userScopeKey: string = 'self'
): number {
  const exp = getOwnedFrameExpiresAtMs(ownedFrames, targetFrameId, nowMs, userScopeKey);
  if (!exp || exp <= nowMs) return 0;
  return Math.max(0, exp - nowMs);
}

export function formatFrameRemainingTime(remainingMs: number): string {
  if (remainingMs <= 0) return 'Expired';
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${mins}m`;
}

export function getBestEnableFrameToken(
  ownedFrames: readonly string[] | undefined,
  userScopeKey: string = 'self',
  nowMs: number = Date.now()
): string {
  if (Array.isArray(ownedFrames) && ownedFrames.length > 0) {
    let bestFrameId: string | null = null;
    let bestExp = 0;
    for (const raw of ownedFrames) {
      const parsed = parseFrameToken(raw);
      if (!parsed || !isExpirableStoreFrameId(parsed.frameId)) continue;
      const exp = getOwnedFrameExpiresAtMs(ownedFrames, parsed.frameId, nowMs, userScopeKey);
      if (exp && exp > nowMs && exp > bestExp) {
        bestExp = exp;
        bestFrameId = parsed.frameId;
      }
    }
    if (bestFrameId && bestExp > nowMs) {
      return `${bestFrameId}__${Math.floor(bestExp)}`;
    }
  }
  return 'white_border';
}

export function resolveActiveEquippedFrameId(
  rawEquipped?: string | null,
  ownedTokens?: readonly string[],
  nowMs: number = Date.now(),
  userScopeKey: string = 'viewer'
): string | undefined {
  if (isFrameDisabled(rawEquipped)) {
    return DISABLED_FRAME_ID;
  }
  const parsed = parseFrameToken(rawEquipped);
  if (!parsed) return undefined;
  if (parsed.frameId === DISABLED_FRAME_ID) {
    return DISABLED_FRAME_ID;
  }

  // Admin Golden Crown is strictly attached to Seat #1, never a personal avatar frame
  if (parsed.frameId === 'admin_golden_crown') {
    return 'white_border';
  }
  if (parsed.frameId === 'white_border') {
    return 'white_border';
  }

  if (parsed.expiresAtMs !== null) {
    const cappedExp = Math.min(parsed.expiresAtMs, nowMs + STORE_FRAME_DURATION_MS + 60_000);
    return cappedExp > nowMs ? parsed.frameId : undefined;
  }

  // Legacy bare store frame ID without embedded timestamp: check ownedTokens first, else cap via 24h migration window
  const ownedExp = getOwnedFrameExpiresAtMs(ownedTokens, parsed.frameId, nowMs, userScopeKey);
  if (ownedExp !== null) {
    return ownedExp > nowMs ? parsed.frameId : undefined;
  }

  const migratedExp = getOrInitLegacyFrameExpiryMs(userScopeKey, parsed.frameId, nowMs);
  return migratedExp > nowMs ? parsed.frameId : undefined;
}

export function mergeAndPruneOwnedFrames24h(
  existingFrames: readonly unknown[],
  incomingFrames: readonly unknown[],
  uid: string,
  nowMs: number = Date.now()
): string[] {
  const maxExpByFrame = new Map<string, number>();
  const combined = [...existingFrames, ...incomingFrames];

  for (const item of combined) {
    if (typeof item !== 'string') continue;
    const parsed = parseFrameToken(item);
    if (!parsed || !isExpirableStoreFrameId(parsed.frameId)) continue;

    const candidateExp =
      parsed.expiresAtMs !== null
        ? Math.min(parsed.expiresAtMs, nowMs + STORE_FRAME_DURATION_MS + 60_000)
        : getOrInitLegacyFrameExpiryMs(uid, parsed.frameId, nowMs);

    if (candidateExp > nowMs) {
      const prev = maxExpByFrame.get(parsed.frameId) || 0;
      if (candidateExp > prev) {
        maxExpByFrame.set(parsed.frameId, Math.floor(candidateExp));
      }
    }
  }

  const out: string[] = [];
  for (const [frameId, expMs] of maxExpByFrame.entries()) {
    out.push(`${frameId}__${expMs}`);
    if (out.length >= 60) break;
  }
  return out;
}

export function resolveNormalizedEquippedFrameToken(
  rawEquipped: unknown,
  activeOwnedTokens: readonly string[],
  uid: string,
  nowMs: number = Date.now()
): string {
  if (isFrameDisabled(rawEquipped)) {
    return DISABLED_FRAME_ID;
  }
  if (typeof rawEquipped !== 'string' || !rawEquipped.trim()) {
    return 'white_border';
  }
  const parsed = parseFrameToken(rawEquipped);
  if (!parsed || parsed.frameId === 'white_border' || parsed.frameId === 'admin_golden_crown') {
    return 'white_border';
  }
  if (parsed.frameId === DISABLED_FRAME_ID) {
    return DISABLED_FRAME_ID;
  }
  if (!isExpirableStoreFrameId(parsed.frameId)) {
    return 'white_border';
  }

  const ownedExp = getOwnedFrameExpiresAtMs(activeOwnedTokens, parsed.frameId, nowMs, uid);
  if (ownedExp && ownedExp > nowMs) {
    return `${parsed.frameId}__${Math.floor(ownedExp)}`;
  }

  if (parsed.expiresAtMs !== null) {
    const cappedExp = Math.min(parsed.expiresAtMs, nowMs + STORE_FRAME_DURATION_MS + 60_000);
    if (cappedExp > nowMs) {
      return `${parsed.frameId}__${Math.floor(cappedExp)}`;
    }
    return 'white_border';
  }

  const migratedExp = getOrInitLegacyFrameExpiryMs(uid, parsed.frameId, nowMs);
  if (migratedExp > nowMs) {
    return `${parsed.frameId}__${Math.floor(migratedExp)}`;
  }
  return 'white_border';
}

export function normalizeUserFrames24h(params: {
  uid: string;
  ownedFrames?: readonly unknown[];
  equippedFrame?: unknown;
  nowMs?: number;
}): {
  ownedFrames: string[];
  equippedFrame: string;
  changed: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  const rawOwned = Array.isArray(params.ownedFrames) ? params.ownedFrames : [];
  const nextOwned = mergeAndPruneOwnedFrames24h([], rawOwned, params.uid, nowMs);
  const nextEquipped = resolveNormalizedEquippedFrameToken(
    params.equippedFrame,
    nextOwned,
    params.uid,
    nowMs
  );

  // If equippedFrame is an active 24h frame not yet in nextOwned, include it so ownedFrames & equippedFrame stay consistent
  const parsedEq = parseFrameToken(nextEquipped);
  if (
    parsedEq &&
    isExpirableStoreFrameId(parsedEq.frameId) &&
    parsedEq.expiresAtMs &&
    parsedEq.expiresAtMs > nowMs &&
    !nextOwned.some((tok) => tok.startsWith(`${parsedEq.frameId}__`))
  ) {
    nextOwned.push(nextEquipped);
  }

  const prevOwnedStrings = rawOwned.filter((x): x is string => typeof x === 'string');
  const prevEqString = typeof params.equippedFrame === 'string' ? params.equippedFrame : '';
  const ownedSame =
    prevOwnedStrings.length === nextOwned.length &&
    prevOwnedStrings.every((val, idx) => val === nextOwned[idx]);
  const eqSame = prevEqString === nextEquipped;

  return {
    ownedFrames: nextOwned,
    equippedFrame: nextEquipped,
    changed: !ownedSame || !eqSame,
  };
}



