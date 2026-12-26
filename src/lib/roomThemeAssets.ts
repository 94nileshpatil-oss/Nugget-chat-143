export const roomThemes = [
  { id: 'purple', name: 'Purple Dream', gradient: 'linear-gradient(135deg, #7c3aed, #ec4899)' },
  { id: 'midnight', name: 'Midnight', gradient: 'linear-gradient(135deg, #0f172a, #4c1d95)' },
  { id: 'sunset', name: 'Sunset', gradient: 'linear-gradient(135deg, #f97316, #ef4444)' },
  { id: 'ocean', name: 'Ocean', gradient: 'linear-gradient(135deg, #0ea5e9, #06b6d4)' },
  { id: 'birthday', name: 'Birthday', gradient: 'linear-gradient(135deg, #f59e0b, #ec4899)' },
];

export function getRoomTheme(id: string) {
  return roomThemes.find((t) => t.id === id) || roomThemes[0];
}

export type RoomThemeParticlePreset =
  | 'none'
  | 'gold_candlelight'
  | 'fireworks_ember'
  | 'pastel_confetti'
  | 'diamond_champagne'
  | 'butterfly_crystal'
  | 'neon_starfall'
  | 'winter_snow'
  | 'festival_lanterns'
  | 'carnival_lights'
  | 'aurora_stars';

export type RoomThemeCategory = 'birthday' | 'festival' | 'luxury';
export type RoomThemeCategoryFilter = 'all' | RoomThemeCategory | 'animated';

export interface RoomThemeCategoryMeta {
  id: RoomThemeCategoryFilter;
  label: string;
  shortLabel: string;
  subtitle: string;
  badge: string;
}

export const ROOM_THEME_CATEGORIES: RoomThemeCategoryMeta[] = [
  {
    id: 'all',
    label: 'All Themes',
    shortLabel: 'All',
    subtitle: '24-hour gradient birthday galas, festival nights & luxury lounges',
    badge: '✨',
  },
  {
    id: 'birthday',
    label: 'Birthday',
    shortLabel: 'Birthday',
    subtitle: 'Latest birthday galas, fireworks & VIP champagne gradients (24h)',
    badge: '🎂',
  },
  {
    id: 'luxury',
    label: 'Luxury',
    shortLabel: 'Luxury',
    subtitle: 'Aurora sky terraces, obsidian lounges & classic night velvet',
    badge: '💎',
  },
  {
    id: 'animated',
    label: 'Animated',
    shortLabel: 'Animated',
    subtitle: 'Live sparkling & motion-lit 24h gradient stage backdrops',
    badge: '⚡',
  },
  {
    id: 'festival',
    label: 'Festival',
    shortLabel: 'Festival',
    subtitle: 'Sky lantern courtyards, snowlight & carnival gradients (24h)',
    badge: '🏮',
  },
];

export function countRoomThemesForFilter(
  themes: readonly RoomThemeDefinition[],
  filter: RoomThemeCategoryFilter
): number {
  if (filter === 'all') return themes.length;
  if (filter === 'animated') return themes.filter((t) => Boolean(t.isAnimated)).length;
  return themes.filter((t) => t.storeGroup === filter).length;
}

export function buildRoomThemeSections(
  themes: readonly RoomThemeDefinition[],
  filter: RoomThemeCategoryFilter
): { category: RoomThemeCategoryMeta; items: RoomThemeDefinition[] }[] {
  if (filter === 'animated') {
    const animatedMeta = ROOM_THEME_CATEGORIES.find((c) => c.id === 'animated');
    const animatedItems = themes.filter((t) => Boolean(t.isAnimated));
    return animatedMeta && animatedItems.length > 0
      ? [{ category: animatedMeta, items: animatedItems }]
      : [];
  }

  return ROOM_THEME_CATEGORIES.filter(
    (cat) =>
      cat.id !== 'all' &&
      cat.id !== 'animated' &&
      (filter === 'all' || filter === cat.id)
  )
    .map((cat) => ({
      category: cat,
      items: themes.filter((t) => t.storeGroup === cat.id),
    }))
    .filter((sec) => sec.items.length > 0);
}

export interface RoomThemeDefinition {
  id: string;
  name: string;
  cost: number;
  durationLabel: string;
  tag?: string;
  storeGroup: RoomThemeCategory;
  isBirthdaySpecial: boolean;
  isAnimated?: boolean;
  badge?: string;
  imageUrl?: string;
  fallbackGradient: string;
  accentGlow: string;
  ringAccentClass: string;
  particlePreset: RoomThemeParticlePreset;
  description: string;
}

export const STORE_THEME_DURATION_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_ROOM_THEME_ID = 'default_lounge';
export const DISABLED_THEME_ID = 'none';

const memoryLegacyThemeExpiryMap = new Map<string, number>();

export const ROOM_THEME_DEFINITIONS: Record<string, RoomThemeDefinition> = {
  festival_masala_talkies: {
    id: 'festival_masala_talkies',
    name: 'Masala Talkies',
    cost: 1000,
    durationLabel: '1d',
    tag: 'Cinema 1d',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🎬',
    fallbackGradient:
      'radial-gradient(circle at 50% 18%, rgba(251,191,36,0.38), transparent 54%), radial-gradient(circle at 20% 80%, rgba(239,68,68,0.28), transparent 50%), linear-gradient(145deg, #7f1d1d 0%, #3b0764 55%, #120621 100%)',
    accentGlow: 'rgba(251, 191, 36, 0.36)',
    ringAccentClass: 'border-amber-400/70',
    particlePreset: 'carnival_lights',
    description:
      'Retro Bollywood marquee spotlights with crimson velvet & golden cinema glow (24h).',
  },
  festival_diwali_night: {
    id: 'festival_diwali_night',
    name: 'Diwali Night',
    cost: 1000,
    durationLabel: '1d',
    tag: 'Diwali 1d',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🪔',
    fallbackGradient:
      'radial-gradient(circle at 50% 20%, rgba(251,191,36,0.36), transparent 55%), radial-gradient(circle at 80% 75%, rgba(168,85,247,0.3), transparent 50%), linear-gradient(155deg, #1e1b4b 0%, #311042 52%, #090414 100%)',
    accentGlow: 'rgba(251, 191, 36, 0.34)',
    ringAccentClass: 'border-amber-300/70',
    particlePreset: 'festival_lanterns',
    description:
      'Deep festive indigo sky lit by floating golden lanterns & warm diya bokeh (24h).',
  },
  festival_diwali_blast: {
    id: 'festival_diwali_blast',
    name: 'Diwali Blast',
    cost: 1000,
    durationLabel: '1d',
    tag: 'Fireworks 1d',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🎇',
    fallbackGradient:
      'radial-gradient(circle at 50% 22%, rgba(244,114,182,0.42), transparent 52%), radial-gradient(circle at 24% 38%, rgba(251,191,36,0.34), transparent 48%), linear-gradient(145deg, #701a75 0%, #1e1b4b 55%, #090212 100%)',
    accentGlow: 'rgba(244, 114, 182, 0.38)',
    ringAccentClass: 'border-pink-400/70',
    particlePreset: 'fireworks_ember',
    description:
      'Sparkling skyburst fireworks in magenta, gold & electric violet hues (24h).',
  },
  festival_diya: {
    id: 'festival_diya',
    name: 'Festival Diya',
    cost: 1000,
    durationLabel: '1d',
    tag: 'Diya 1d',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🕯️',
    fallbackGradient:
      'radial-gradient(circle at 50% 26%, rgba(251,146,60,0.42), transparent 55%), radial-gradient(circle at 75% 75%, rgba(245,158,11,0.28), transparent 48%), linear-gradient(150deg, #9a3412 0%, #431407 48%, #16091e 100%)',
    accentGlow: 'rgba(251, 146, 60, 0.36)',
    ringAccentClass: 'border-orange-400/70',
    particlePreset: 'gold_candlelight',
    description:
      'Warm saffron & glowing clay-lamp candlelight ambiance for festive nights (24h).',
  },
  luxury_royal_purple: {
    id: 'luxury_royal_purple',
    name: 'Royal Purple',
    cost: 1000,
    durationLabel: '1d',
    tag: 'Royal 1d',
    storeGroup: 'luxury',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '👑',
    fallbackGradient:
      'radial-gradient(circle at 50% 20%, rgba(192,132,252,0.4), transparent 54%), radial-gradient(circle at 20% 75%, rgba(251,191,36,0.22), transparent 45%), linear-gradient(150deg, #5b21b6 0%, #2e1065 52%, #130724 100%)',
    accentGlow: 'rgba(192, 132, 252, 0.38)',
    ringAccentClass: 'border-purple-400/70',
    particlePreset: 'diamond_champagne',
    description:
      'Regal imperial purple velvet lounge accented with subtle gold sparkles (24h).',
  },
  luxury_neon_party: {
    id: 'luxury_neon_party',
    name: 'Neon Party',
    cost: 1000,
    durationLabel: '1d',
    tag: 'Party 1d',
    storeGroup: 'luxury',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🎧',
    fallbackGradient:
      'radial-gradient(circle at 30% 24%, rgba(56,189,248,0.42), transparent 52%), radial-gradient(circle at 74% 68%, rgba(236,72,153,0.42), transparent 52%), linear-gradient(145deg, #0c4a6e 0%, #3b0764 52%, #120621 100%)',
    accentGlow: 'rgba(56, 189, 248, 0.38)',
    ringAccentClass: 'border-cyan-400/70',
    particlePreset: 'neon_starfall',
    description:
      'Vibrant electric cyan & hot-pink club lasers for late-night voice rooms (24h).',
  },
  bday_kawaii_neon_crown: {
    id: 'bday_kawaii_neon_crown',
    name: 'Neon Crown Birthday Bash',
    cost: 799,
    durationLabel: '24 Hours',
    tag: 'Signature 24h',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '👑',
    fallbackGradient:
      'radial-gradient(circle at 50% 24%, rgba(244,114,182,0.38), transparent 55%), linear-gradient(135deg, #4c1d95 0%, #2a0a4a 45%, #831843 100%)',
    accentGlow: 'rgba(244, 114, 182, 0.36)',
    ringAccentClass: 'border-pink-400/70',
    particlePreset: 'neon_starfall',
    description:
      'Glowing neon pink & sky-blue crown stage with pastel celebration lights (24h).',
  },
  bday_crystal_butterfly_cake: {
    id: 'bday_crystal_butterfly_cake',
    name: 'Crystal Butterfly Wishes',
    cost: 649,
    durationLabel: '24 Hours',
    tag: 'Crystal Special',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🦋',
    fallbackGradient:
      'radial-gradient(circle at 50% 22%, rgba(251,191,36,0.32), transparent 55%), linear-gradient(135deg, #3b1763 0%, #1b1230 55%, #0d0718 100%)',
    accentGlow: 'rgba(249, 168, 212, 0.34)',
    ringAccentClass: 'border-rose-300/65',
    particlePreset: 'butterfly_crystal',
    description:
      'Prism violet stage with luminous butterfly sparkles & golden glow (24h).',
  },
  bday_rose_glass_wishes: {
    id: 'bday_rose_glass_wishes',
    name: 'Rose Glass Butterfly',
    cost: 699,
    durationLabel: '24 Hours',
    tag: 'Luxury Bday 24h',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🌸',
    fallbackGradient:
      'radial-gradient(circle at 50% 22%, rgba(244,114,182,0.32), transparent 55%), linear-gradient(135deg, #4a154b 0%, #161829 58%, #05020b 100%)',
    accentGlow: 'rgba(244, 114, 182, 0.32)',
    ringAccentClass: 'border-pink-300/65',
    particlePreset: 'butterfly_crystal',
    description:
      'Smoked obsidian crystal backdrop glowing with rose-pink ambiance (24h).',
  },
  bday_fairylight_cake: {
    id: 'bday_fairylight_cake',
    name: 'Fairy-Light Butterfly Cake',
    cost: 599,
    durationLabel: '24 Hours',
    tag: 'Glow Special',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🎂',
    fallbackGradient:
      'radial-gradient(circle at 50% 22%, rgba(251,191,36,0.34), transparent 55%), linear-gradient(135deg, #7c3aed 0%, #1a1033 55%, #ec4899 100%)',
    accentGlow: 'rgba(253, 224, 71, 0.34)',
    ringAccentClass: 'border-amber-300/65',
    particlePreset: 'butterfly_crystal',
    description:
      'Warm fairy-light gradient shimmer beneath luminous celebration sparkles (24h).',
  },
  bday_starlight_gift_box: {
    id: 'bday_starlight_gift_box',
    name: 'Starlight Gift Surprise',
    cost: 549,
    durationLabel: '24 Hours',
    tag: 'Gift Special',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🎁',
    fallbackGradient:
      'radial-gradient(circle at 50% 25%, rgba(251,191,36,0.34), transparent 55%), linear-gradient(135deg, #0ea5e9 0%, #071936 55%, #04020b 100%)',
    accentGlow: 'rgba(251, 191, 36, 0.35)',
    ringAccentClass: 'border-amber-400/65',
    particlePreset: 'gold_candlelight',
    description:
      'Midnight blue bokeh gradient illuminated with golden starlight glow (24h).',
  },
  bday_cosmic_gift_box: {
    id: 'bday_cosmic_gift_box',
    name: 'Cosmic Sparkle Surprise',
    cost: 649,
    durationLabel: '24 Hours',
    tag: 'Sparkle 24h',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🪄',
    fallbackGradient:
      'radial-gradient(circle at 50% 25%, rgba(192,132,252,0.36), transparent 55%), linear-gradient(135deg, #7c3aed 0%, #1f0a3d 55%, #ec4899 100%)',
    accentGlow: 'rgba(217, 70, 239, 0.35)',
    ringAccentClass: 'border-fuchsia-400/65',
    particlePreset: 'neon_starfall',
    description:
      'Iridescent magenta-violet starlight gradient with vibrant glow orbs (24h).',
  },
  bday_neon_starfall: {
    id: 'bday_neon_starfall',
    name: 'Neon Starfall Party',
    cost: 579,
    durationLabel: '24 Hours',
    tag: 'Neon Night 24h',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🌟',
    fallbackGradient:
      'radial-gradient(circle at 50% 16%, rgba(168,85,247,0.36), transparent 55%), linear-gradient(135deg, #4c1d95 0%, #0b0518 58%, #020106 100%)',
    accentGlow: 'rgba(192, 132, 252, 0.36)',
    ringAccentClass: 'border-violet-400/65',
    particlePreset: 'neon_starfall',
    description:
      'Sleek obsidian stage lit by cascading neon shooting stars (24h).',
  },
  bday_rainbow_arcade_party: {
    id: 'bday_rainbow_arcade_party',
    name: 'Rainbow Galaxy Party',
    cost: 499,
    durationLabel: '24 Hours',
    tag: 'Fun Party 24h',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🌈',
    fallbackGradient:
      'radial-gradient(circle at 50% 20%, rgba(56,189,248,0.34), transparent 55%), linear-gradient(135deg, #0ea5e9 0%, #4c1d95 55%, #ec4899 100%)',
    accentGlow: 'rgba(56, 189, 248, 0.32)',
    ringAccentClass: 'border-cyan-400/60',
    particlePreset: 'pastel_confetti',
    description:
      'Vibrant cosmic rainbow gradient full of playful party color (24h).',
  },
  bday_royal_gold_gala: {
    id: 'bday_royal_gold_gala',
    name: 'Royal Birthday Gala',
    cost: 599,
    durationLabel: '24 Hours',
    tag: 'Latest Special',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🎂',
    fallbackGradient:
      'radial-gradient(circle at 50% 18%, rgba(251,191,36,0.34), transparent 55%), linear-gradient(135deg, #f59e0b 0%, #2d0d3d 50%, #ec4899 100%)',
    accentGlow: 'rgba(251, 191, 36, 0.32)',
    ringAccentClass: 'border-amber-400/60',
    particlePreset: 'gold_candlelight',
    description:
      'Velvet midnight curtains, golden amber bokeh & candlelight glow (24h).',
  },
  bday_midnight_fireworks: {
    id: 'bday_midnight_fireworks',
    name: 'Midnight Fireworks Bash',
    cost: 699,
    durationLabel: '24 Hours',
    tag: 'Birthday Special',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🎆',
    fallbackGradient:
      'radial-gradient(circle at 50% 20%, rgba(244,114,182,0.3), transparent 55%), linear-gradient(135deg, #0f172a 0%, #4c1d95 55%, #05020f 100%)',
    accentGlow: 'rgba(244, 114, 182, 0.34)',
    ringAccentClass: 'border-pink-400/60',
    particlePreset: 'fireworks_ember',
    description:
      'Starry midnight sky illuminated by rose-gold fireworks & floating embers (24h).',
  },
  bday_candyland_cake: {
    id: 'bday_candyland_cake',
    name: 'Dreamy Pastel Birthday',
    cost: 499,
    durationLabel: '24 Hours',
    tag: 'More Special',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '🎈',
    fallbackGradient:
      'radial-gradient(circle at 50% 22%, rgba(232,121,249,0.3), transparent 55%), linear-gradient(135deg, #7c3aed 0%, #2b1444 52%, #ec4899 100%)',
    accentGlow: 'rgba(232, 121, 249, 0.32)',
    ringAccentClass: 'border-fuchsia-400/60',
    particlePreset: 'pastel_confetti',
    description:
      'Twilight neon gradient arches & floating pastel confetti dust (24h).',
  },
  bday_vip_champagne_crown: {
    id: 'bday_vip_champagne_crown',
    name: 'VIP Champagne Crown',
    cost: 899,
    durationLabel: '24 Hours',
    tag: 'Ultra VIP 24h',
    storeGroup: 'birthday',
    isBirthdaySpecial: true,
    isAnimated: true,
    badge: '👑',
    fallbackGradient:
      'radial-gradient(circle at 50% 20%, rgba(52,211,153,0.28), transparent 55%), linear-gradient(135deg, #065f46 0%, #0a2621 55%, #05030c 100%)',
    accentGlow: 'rgba(52, 211, 153, 0.3)',
    ringAccentClass: 'border-emerald-400/60',
    particlePreset: 'diamond_champagne',
    description:
      'Emerald diamond ballroom gradient with golden champagne shimmer (24h).',
  },
  festival_diwali_lanterns: {
    id: 'festival_diwali_lanterns',
    name: 'Festival of Lights Gala',
    cost: 549,
    durationLabel: '24 Hours',
    tag: 'Festival 24h',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🏮',
    fallbackGradient:
      'radial-gradient(circle at 50% 18%, rgba(251,191,36,0.34), transparent 55%), linear-gradient(135deg, #f97316 0%, #4c1d95 55%, #07020e 100%)',
    accentGlow: 'rgba(251, 191, 36, 0.34)',
    ringAccentClass: 'border-amber-400/60',
    particlePreset: 'festival_lanterns',
    description:
      'Glowing sunset-gold sky lanterns floating above warm twilight hues (24h).',
  },
  festival_spring_carnival: {
    id: 'festival_spring_carnival',
    name: 'Spring Color Carnival',
    cost: 529,
    durationLabel: '24 Hours',
    tag: 'Carnival 24h',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🎊',
    fallbackGradient:
      'radial-gradient(circle at 50% 22%, rgba(244,114,182,0.3), transparent 55%), linear-gradient(135deg, #f97316 0%, #ef4444 45%, #4c1d95 100%)',
    accentGlow: 'rgba(244, 114, 182, 0.3)',
    ringAccentClass: 'border-fuchsia-400/60',
    particlePreset: 'carnival_lights',
    description:
      'Warm sunset-coral festival stage with luminous twilight color ribbons (24h).',
  },
  festival_winter_snowlight: {
    id: 'festival_winter_snowlight',
    name: 'Winter Snowlight Window',
    cost: 599,
    durationLabel: '24 Hours',
    tag: 'Holiday 24h',
    storeGroup: 'festival',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '❄️',
    fallbackGradient:
      'radial-gradient(circle at 50% 20%, rgba(125,211,252,0.34), transparent 55%), linear-gradient(135deg, #0ea5e9 0%, #0f172a 58%, #06b6d4 100%)',
    accentGlow: 'rgba(125, 211, 252, 0.34)',
    ringAccentClass: 'border-sky-300/65',
    particlePreset: 'winter_snow',
    description:
      'Crisp ocean-ice winter gradient glowing with drifting snowflakes (24h).',
  },
  galaxy_aurora_lounge: {
    id: 'galaxy_aurora_lounge',
    name: 'Aurora Velvet Terrace',
    cost: 449,
    durationLabel: '24 Hours',
    tag: 'Luxury 24h',
    storeGroup: 'luxury',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '🌌',
    fallbackGradient:
      'radial-gradient(circle at 50% 18%, rgba(45,212,191,0.3), transparent 55%), linear-gradient(135deg, #0ea5e9 0%, #0f172a 55%, #06b6d4 100%)',
    accentGlow: 'rgba(45, 212, 191, 0.28)',
    ringAccentClass: 'border-teal-400/60',
    particlePreset: 'aurora_stars',
    description:
      'Ocean-teal aurora ribbons & starlight dust gradient (24h).',
  },
  luxury_obsidian_penthouse: {
    id: 'luxury_obsidian_penthouse',
    name: 'Obsidian Gold Lounge',
    cost: 749,
    durationLabel: '24 Hours',
    tag: 'Executive 24h',
    storeGroup: 'luxury',
    isBirthdaySpecial: false,
    isAnimated: true,
    badge: '💎',
    fallbackGradient:
      'radial-gradient(circle at 50% 14%, rgba(251,191,36,0.28), transparent 52%), radial-gradient(circle at 82% 72%, rgba(217,119,6,0.18), transparent 48%), linear-gradient(180deg, #1b1510 0%, #0e0a12 52%, #050208 100%)',
    accentGlow: 'rgba(251, 191, 36, 0.3)',
    ringAccentClass: 'border-amber-400/60',
    particlePreset: 'gold_candlelight',
    description:
      'Architectural dark obsidian & brushed champagne brass penthouse gradient (24h).',
  },
  [DEFAULT_ROOM_THEME_ID]: {
    id: DEFAULT_ROOM_THEME_ID,
    name: 'Classic Night Velvet',
    cost: 0,
    durationLabel: 'Default',
    tag: 'Default',
    storeGroup: 'luxury',
    isBirthdaySpecial: false,
    isAnimated: false,
    badge: '🌙',
    fallbackGradient: 'linear-gradient(180deg, #0e031b 0%, #0e031b 100%)',
    accentGlow: 'rgba(168, 85, 247, 0.22)',
    ringAccentClass: 'border-purple-400/40',
    particlePreset: 'none',
    description:
      'Signature deep plum-obsidian voice room backdrop when no 24h special theme is equipped.',
  },
};

export function getRoomThemeDefinition(
  themeId?: string | null
): RoomThemeDefinition {
  const parsed = parseThemeToken(themeId);
  if (parsed && ROOM_THEME_DEFINITIONS[parsed.themeId]) {
    return ROOM_THEME_DEFINITIONS[parsed.themeId];
  }
  return ROOM_THEME_DEFINITIONS[DEFAULT_ROOM_THEME_ID];
}

export function isThemeDisabled(rawEquipped?: unknown): boolean {
  if (typeof rawEquipped !== 'string') return false;
  const trimmed = rawEquipped.trim();
  return trimmed === DISABLED_THEME_ID || trimmed === 'disabled' || trimmed === 'off';
}

export function isExpirableStoreThemeId(themeId?: string | null): boolean {
  if (!themeId) return false;
  const def = ROOM_THEME_DEFINITIONS[themeId];
  return Boolean(def && def.cost > 0 && themeId !== DEFAULT_ROOM_THEME_ID);
}

export function parseThemeToken(
  rawToken?: string | null
): { themeId: string; expiresAtMs: number | null } | null {
  if (typeof rawToken !== 'string') return null;
  const trimmed = rawToken.trim();
  if (!trimmed) return null;
  if (trimmed === DISABLED_THEME_ID || trimmed === 'disabled' || trimmed === 'off') {
    return { themeId: DISABLED_THEME_ID, expiresAtMs: null };
  }

  const sepIdx = trimmed.indexOf('__');
  if (sepIdx > 0) {
    const baseId = trimmed.slice(0, sepIdx);
    const tsPart = trimmed.slice(sepIdx + 2);
    if (!ROOM_THEME_DEFINITIONS[baseId]) return null;
    if (/^\d{10,16}$/.test(tsPart)) {
      const parsedMs = Number(tsPart);
      if (Number.isFinite(parsedMs) && parsedMs > 0) {
        return { themeId: baseId, expiresAtMs: parsedMs };
      }
    }
    return null;
  }

  if (!ROOM_THEME_DEFINITIONS[trimmed]) return null;
  return { themeId: trimmed, expiresAtMs: null };
}

export function encodeStoreThemeToken(
  themeId: string,
  expiresAtMs: number = Date.now() + STORE_THEME_DURATION_MS
): string {
  const parsed = parseThemeToken(themeId);
  const baseId = parsed ? parsed.themeId : themeId;
  if (baseId === DISABLED_THEME_ID) {
    return DISABLED_THEME_ID;
  }
  if (!isExpirableStoreThemeId(baseId)) {
    return DEFAULT_ROOM_THEME_ID;
  }
  const safeExpiresAt = Math.min(
    Date.now() + STORE_THEME_DURATION_MS,
    Math.max(1, Math.floor(expiresAtMs))
  );
  return `${baseId}__${safeExpiresAt}`;
}

export function getOrInitLegacyThemeExpiryMs(
  scopeKey: string,
  themeId: string,
  nowMs: number = Date.now()
): number {
  const safeScope =
    (scopeKey || 'anon').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'anon';
  const storageKey = `nugget_theme_mig24h_${safeScope}_${themeId}`;

  const memVal = memoryLegacyThemeExpiryMap.get(storageKey);
  if (typeof memVal === 'number' && Number.isFinite(memVal) && memVal > 0) {
    return memVal;
  }

  if (typeof window !== 'undefined') {
    try {
      const existing = window.localStorage.getItem(storageKey);
      if (existing && /^\d{10,16}$/.test(existing)) {
        const storedMs = Number(existing);
        if (Number.isFinite(storedMs) && storedMs > 0) {
          const capped = Math.min(storedMs, nowMs + STORE_THEME_DURATION_MS);
          memoryLegacyThemeExpiryMap.set(storageKey, capped);
          return capped;
        }
      }
      const nextExp = Math.floor(nowMs + STORE_THEME_DURATION_MS);
      window.localStorage.setItem(storageKey, String(nextExp));
      memoryLegacyThemeExpiryMap.set(storageKey, nextExp);
      return nextExp;
    } catch {
      // Fallback to in-memory map
    }
  }

  const fallbackExp = Math.floor(nowMs + STORE_THEME_DURATION_MS);
  memoryLegacyThemeExpiryMap.set(storageKey, fallbackExp);
  return fallbackExp;
}

export function getOwnedThemeExpiresAtMs(
  ownedThemes: readonly string[] | undefined,
  targetThemeId: string,
  nowMs: number = Date.now(),
  userScopeKey: string = 'self'
): number | null {
  const parsedTarget = parseThemeToken(targetThemeId);
  const baseTarget = parsedTarget ? parsedTarget.themeId : targetThemeId;
  if (!isExpirableStoreThemeId(baseTarget)) return null;
  if (!Array.isArray(ownedThemes) || ownedThemes.length === 0) return null;

  let maxValidExpiresAt = 0;
  for (const raw of ownedThemes) {
    const parsed = parseThemeToken(raw);
    if (!parsed || parsed.themeId !== baseTarget) continue;
    const rawExp =
      parsed.expiresAtMs !== null
        ? Math.min(parsed.expiresAtMs, nowMs + STORE_THEME_DURATION_MS + 60_000)
        : getOrInitLegacyThemeExpiryMs(userScopeKey, baseTarget, nowMs);
    if (rawExp > nowMs && rawExp > maxValidExpiresAt) {
      maxValidExpiresAt = rawExp;
    }
  }

  return maxValidExpiresAt > nowMs ? maxValidExpiresAt : null;
}

export function getOwnedThemeRemainingMs(
  ownedThemes: readonly string[] | undefined,
  targetThemeId: string,
  nowMs: number = Date.now(),
  userScopeKey: string = 'self'
): number {
  const exp = getOwnedThemeExpiresAtMs(ownedThemes, targetThemeId, nowMs, userScopeKey);
  if (!exp || exp <= nowMs) return 0;
  return Math.max(0, exp - nowMs);
}

export function formatThemeRemainingTime(remainingMs: number): string {
  if (remainingMs <= 0) return 'Expired';
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${mins}m`;
}

export function getBestEnableThemeToken(
  ownedThemes: readonly string[] | undefined,
  userScopeKey: string = 'self',
  nowMs: number = Date.now()
): string {
  if (Array.isArray(ownedThemes) && ownedThemes.length > 0) {
    let bestThemeId: string | null = null;
    let bestExp = 0;
    for (const raw of ownedThemes) {
      const parsed = parseThemeToken(raw);
      if (!parsed || !isExpirableStoreThemeId(parsed.themeId)) continue;
      const exp = getOwnedThemeExpiresAtMs(
        ownedThemes,
        parsed.themeId,
        nowMs,
        userScopeKey
      );
      if (exp && exp > nowMs && exp > bestExp) {
        bestExp = exp;
        bestThemeId = parsed.themeId;
      }
    }
    if (bestThemeId && bestExp > nowMs) {
      return `${bestThemeId}__${Math.floor(bestExp)}`;
    }
  }
  return DEFAULT_ROOM_THEME_ID;
}

export function resolveActiveEquippedThemeId(
  rawEquipped?: string | null,
  ownedTokens?: readonly string[],
  nowMs: number = Date.now(),
  userScopeKey: string = 'viewer'
): string | undefined {
  if (isThemeDisabled(rawEquipped)) {
    return DISABLED_THEME_ID;
  }
  const parsed = parseThemeToken(rawEquipped);
  if (!parsed) return undefined;
  if (parsed.themeId === DISABLED_THEME_ID) {
    return DISABLED_THEME_ID;
  }
  if (parsed.themeId === DEFAULT_ROOM_THEME_ID) {
    return DEFAULT_ROOM_THEME_ID;
  }

  if (parsed.expiresAtMs !== null) {
    const cappedExp = Math.min(
      parsed.expiresAtMs,
      nowMs + STORE_THEME_DURATION_MS + 60_000
    );
    return cappedExp > nowMs ? parsed.themeId : undefined;
  }

  const ownedExp = getOwnedThemeExpiresAtMs(
    ownedTokens,
    parsed.themeId,
    nowMs,
    userScopeKey
  );
  if (ownedExp !== null) {
    return ownedExp > nowMs ? parsed.themeId : undefined;
  }

  const migratedExp = getOrInitLegacyThemeExpiryMs(userScopeKey, parsed.themeId, nowMs);
  return migratedExp > nowMs ? parsed.themeId : undefined;
}

export function resolveActiveRoomThemeToken(
  roomThemeToken?: string | null,
  nowMs: number = Date.now()
): { themeId: string; expiresAtMs: number; remainingMs: number } | null {
  if (typeof roomThemeToken !== 'string' || !roomThemeToken.trim()) return null;
  const parsed = parseThemeToken(roomThemeToken);
  if (!parsed || !isExpirableStoreThemeId(parsed.themeId) || parsed.expiresAtMs === null) {
    return null;
  }
  const cappedExp = Math.min(
    parsed.expiresAtMs,
    nowMs + STORE_THEME_DURATION_MS + 60_000
  );
  if (cappedExp <= nowMs) return null;
  return {
    themeId: parsed.themeId,
    expiresAtMs: cappedExp,
    remainingMs: Math.max(0, cappedExp - nowMs),
  };
}

export function mergeAndPruneOwnedThemes24h(
  existingThemes: readonly unknown[],
  incomingThemes: readonly unknown[],
  uid: string,
  nowMs: number = Date.now()
): string[] {
  const maxExpByTheme = new Map<string, number>();
  const combined = [...existingThemes, ...incomingThemes];

  for (const item of combined) {
    if (typeof item !== 'string') continue;
    const parsed = parseThemeToken(item);
    if (!parsed || !isExpirableStoreThemeId(parsed.themeId)) continue;

    const candidateExp =
      parsed.expiresAtMs !== null
        ? Math.min(parsed.expiresAtMs, nowMs + STORE_THEME_DURATION_MS + 60_000)
        : getOrInitLegacyThemeExpiryMs(uid, parsed.themeId, nowMs);

    if (candidateExp > nowMs) {
      const prev = maxExpByTheme.get(parsed.themeId) || 0;
      if (candidateExp > prev) {
        maxExpByTheme.set(parsed.themeId, Math.floor(candidateExp));
      }
    }
  }

  const out: string[] = [];
  for (const [themeId, expMs] of maxExpByTheme.entries()) {
    out.push(`${themeId}__${expMs}`);
    if (out.length >= 60) break;
  }
  return out;
}

export function resolveNormalizedEquippedThemeToken(
  rawEquipped: unknown,
  activeOwnedTokens: readonly string[],
  uid: string,
  nowMs: number = Date.now()
): string {
  if (isThemeDisabled(rawEquipped)) {
    return DISABLED_THEME_ID;
  }
  if (typeof rawEquipped !== 'string' || !rawEquipped.trim()) {
    return DEFAULT_ROOM_THEME_ID;
  }
  const parsed = parseThemeToken(rawEquipped);
  if (!parsed || parsed.themeId === DEFAULT_ROOM_THEME_ID) {
    return DEFAULT_ROOM_THEME_ID;
  }
  if (parsed.themeId === DISABLED_THEME_ID) {
    return DISABLED_THEME_ID;
  }
  if (!isExpirableStoreThemeId(parsed.themeId)) {
    return DEFAULT_ROOM_THEME_ID;
  }

  const ownedExp = getOwnedThemeExpiresAtMs(
    activeOwnedTokens,
    parsed.themeId,
    nowMs,
    uid
  );
  if (ownedExp && ownedExp > nowMs) {
    return `${parsed.themeId}__${Math.floor(ownedExp)}`;
  }

  if (parsed.expiresAtMs !== null) {
    const cappedExp = Math.min(
      parsed.expiresAtMs,
      nowMs + STORE_THEME_DURATION_MS + 60_000
    );
    if (cappedExp > nowMs) {
      return `${parsed.themeId}__${Math.floor(cappedExp)}`;
    }
    return DEFAULT_ROOM_THEME_ID;
  }

  const migratedExp = getOrInitLegacyThemeExpiryMs(uid, parsed.themeId, nowMs);
  if (migratedExp > nowMs) {
    return `${parsed.themeId}__${Math.floor(migratedExp)}`;
  }
  return DEFAULT_ROOM_THEME_ID;
}

export function normalizeUserThemes24h(params: {
  uid: string;
  ownedThemes?: readonly unknown[];
  equippedTheme?: unknown;
  nowMs?: number;
}): {
  ownedThemes: string[];
  equippedTheme: string;
  changed: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  const rawOwned = Array.isArray(params.ownedThemes) ? params.ownedThemes : [];
  const nextOwned = mergeAndPruneOwnedThemes24h([], rawOwned, params.uid, nowMs);
  const nextEquipped = resolveNormalizedEquippedThemeToken(
    params.equippedTheme,
    nextOwned,
    params.uid,
    nowMs
  );

  const parsedEq = parseThemeToken(nextEquipped);
  if (
    parsedEq &&
    isExpirableStoreThemeId(parsedEq.themeId) &&
    parsedEq.expiresAtMs &&
    parsedEq.expiresAtMs > nowMs &&
    !nextOwned.some((tok) => tok.startsWith(`${parsedEq.themeId}__`))
  ) {
    nextOwned.push(nextEquipped);
  }

  const prevOwnedStrings = rawOwned.filter((x): x is string => typeof x === 'string');
  const prevEqString =
    typeof params.equippedTheme === 'string' ? params.equippedTheme : '';
  const ownedSame =
    prevOwnedStrings.length === nextOwned.length &&
    prevOwnedStrings.every((val, idx) => val === nextOwned[idx]);
  const eqSame = prevEqString === nextEquipped;

  return {
    ownedThemes: nextOwned,
    equippedTheme: nextEquipped,
    changed: !ownedSame || !eqSame,
  };
}
