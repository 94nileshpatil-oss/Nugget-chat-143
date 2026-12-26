import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, Upload } from 'lucide-react';
import { playSound } from '../lib/sounds';

export interface DmGifItem {
  id: string;
  label: string;
  category: 'trending' | 'love' | 'funny' | 'party' | 'greetings';
  url: string;
  keywords: string;
}

const NOTO_GIF = (codepoint: string) =>
  `https://fonts.gstatic.com/s/e/notoemoji/latest/${codepoint}/512.gif`;

export const DM_GIF_ITEMS: DmGifItem[] = [
  // Trending & Reactions
  { id: 'gif-laugh', label: 'Haha', category: 'funny', url: NOTO_GIF('1f602'), keywords: 'haha laugh lol funny joy tears' },
  { id: 'gif-love', label: 'Love', category: 'love', url: NOTO_GIF('2764_fe0f'), keywords: 'love heart red romance' },
  { id: 'gif-party', label: 'Party', category: 'party', url: NOTO_GIF('1f389'), keywords: 'party celebrate confetti congrats' },
  { id: 'gif-fire', label: 'Fire', category: 'trending', url: NOTO_GIF('1f525'), keywords: 'fire lit hot amazing awesome' },
  { id: 'gif-heart-eyes', label: 'Heart Eyes', category: 'love', url: NOTO_GIF('1f60d'), keywords: 'crush love wow adore cute' },
  { id: 'gif-wave', label: 'Hi!', category: 'greetings', url: NOTO_GIF('1f44b'), keywords: 'hi hello hey wave bye welcome' },
  { id: 'gif-clap', label: 'Clap', category: 'trending', url: NOTO_GIF('1f44f'), keywords: 'clap bravo congrats well done' },
  { id: 'gif-hug', label: 'Hug', category: 'love', url: NOTO_GIF('1f917'), keywords: 'hug warm cuddle care' },
  { id: 'gif-kiss', label: 'Kiss', category: 'love', url: NOTO_GIF('1f618'), keywords: 'kiss muah love flying' },
  { id: 'gif-bday', label: 'Happy Birthday', category: 'party', url: NOTO_GIF('1f382'), keywords: 'birthday cake hbd wish' },
  { id: 'gif-rofl', label: 'ROFL', category: 'funny', url: NOTO_GIF('1f923'), keywords: 'rofl hilarious comedy laugh' },
  { id: 'gif-cool', label: 'Cool', category: 'funny', url: NOTO_GIF('1f60e'), keywords: 'cool swag sunglasses boss' },
  { id: 'gif-partying', label: 'Celebrate', category: 'party', url: NOTO_GIF('1f973'), keywords: 'celebrate party birthday cheer' },
  { id: 'gif-sparkles', label: 'Sparkle', category: 'trending', url: NOTO_GIF('2728'), keywords: 'sparkle magic shine glow' },
  { id: 'gif-star-eyes', label: 'Starstruck', category: 'trending', url: NOTO_GIF('1f929'), keywords: 'wow amazing starstruck excited' },
  { id: 'gif-smiling-hearts', label: 'Sweet', category: 'love', url: NOTO_GIF('1f970'), keywords: 'sweet blush love cute' },
  { id: 'gif-rose', label: 'Rose', category: 'love', url: NOTO_GIF('1f339'), keywords: 'rose flower romantic' },
  { id: 'gif-sparkle-heart', label: 'Sparkle Heart', category: 'love', url: NOTO_GIF('1f496'), keywords: 'heart pink love sparkle' },
  { id: 'gif-dance', label: 'Dance', category: 'party', url: NOTO_GIF('1f483'), keywords: 'dance music vibe party' },
  { id: 'gif-cheers', label: 'Cheers', category: 'party', url: NOTO_GIF('1f942'), keywords: 'cheers toast drink celebrate' },
  { id: 'gif-giftbox', label: 'Surprise', category: 'party', url: NOTO_GIF('1f381'), keywords: 'surprise gift present box' },
  { id: 'gif-balloons', label: 'Balloons', category: 'party', url: NOTO_GIF('1f388'), keywords: 'balloon party birthday' },
  { id: 'gif-namaste', label: 'Thanks', category: 'greetings', url: NOTO_GIF('1f64f'), keywords: 'namaste please thank you sorry' },
  { id: 'gif-100', label: '100%', category: 'trending', url: NOTO_GIF('1f4af'), keywords: '100 perfect facts agree' },
  { id: 'gif-crown', label: 'King/Queen', category: 'trending', url: NOTO_GIF('1f451'), keywords: 'crown royal king queen vip' },
  { id: 'gif-trophy', label: 'Winner', category: 'trending', url: NOTO_GIF('1f3c6'), keywords: 'winner trophy champion' },
  { id: 'gif-mindblown', label: 'Mind Blown', category: 'funny', url: NOTO_GIF('1f92f'), keywords: 'mind blown shocked crazy' },
  { id: 'gif-omg', label: 'OMG', category: 'funny', url: NOTO_GIF('1f631'), keywords: 'omg shocked surprised scream' },
  { id: 'gif-cry', label: 'So Sad', category: 'funny', url: NOTO_GIF('1f62d'), keywords: 'cry sad miss tears' },
  { id: 'gif-pleading', label: 'Please', category: 'greetings', url: NOTO_GIF('1f97a'), keywords: 'please cute miss puppy eyes' },
];

const GIF_CATEGORIES = [
  { id: 'all', label: 'All GIFs' },
  { id: 'trending', label: 'Trending 🔥' },
  { id: 'love', label: 'Love ❤️' },
  { id: 'funny', label: 'Funny 😂' },
  { id: 'party', label: 'Party 🎉' },
  { id: 'greetings', label: 'Hi & Thanks 👋' },
] as const;

type GifCategoryTab = (typeof GIF_CATEGORIES)[number]['id'];

interface DmGifPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGif: (gif: DmGifItem) => void;
  onUploadGifFile?: () => void;
}

export const DmGifPicker: React.FC<DmGifPickerProps> = ({
  isOpen,
  onClose,
  onSelectGif,
  onUploadGifFile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<GifCategoryTab>('all');

  const filteredGifs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DM_GIF_ITEMS.filter((item) => {
      const matchesCat =
        activeCategory === 'all' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.18 }}
          className="border-t border-purple-500/30 bg-[#120624]/98 backdrop-blur-xl px-3 pt-2.5 pb-3 shadow-[0_-12px_32px_rgba(0,0,0,0.65)] z-30"
        >
          {/* Header & Search */}
          <div className="flex items-center gap-2 mb-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-purple-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search GIFs (love, haha, hi, party)..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-purple-950/70 border border-purple-500/30 text-white text-xs placeholder:text-purple-300/50 focus:outline-none focus:border-pink-400 select-text"
              />
            </div>

            {onUploadGifFile && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onUploadGifFile();
                }}
                className="px-2.5 py-1.5 rounded-full bg-purple-900/60 hover:bg-purple-800/70 border border-purple-400/35 text-[11px] font-bold text-purple-100 flex items-center gap-1 shrink-0 cursor-pointer"
                title="Pick .gif image from device"
              >
                <Upload className="w-3 h-3 text-pink-300" />
                <span>Device</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Close GIF picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Category Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {GIF_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveCategory(cat.id);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 transition-all cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow'
                    : 'bg-white/5 hover:bg-white/10 text-purple-200/80 border border-purple-500/20'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Animated GIF Grid */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-0.5">
            {filteredGifs.length === 0 ? (
              <div className="col-span-4 sm:col-span-5 py-6 text-center text-xs text-purple-300/60">
                No GIFs found for &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              filteredGifs.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onSelectGif(gif);
                  }}
                  className="group relative aspect-square rounded-xl bg-[#1b0c34] hover:bg-[#271349] border border-purple-500/25 hover:border-pink-400/60 p-1.5 flex flex-col items-center justify-center overflow-hidden transition-all active:scale-95 cursor-pointer"
                >
                  <img
                    src={gif.url}
                    alt={gif.label}
                    loading="lazy"
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain select-none"
                  />
                  <span className="mt-0.5 text-[9px] font-bold text-purple-100/90 truncate max-w-full leading-none">
                    {gif.label}
                  </span>
                </button>
              ))
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
