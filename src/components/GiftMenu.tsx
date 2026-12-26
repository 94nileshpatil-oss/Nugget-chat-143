import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Coins, Sparkles, UserCheck, Cake } from 'lucide-react';
import { Gift, User } from '../types';
import { playSound } from '../lib/sounds';
import { auth } from '../lib/firebase';
import { isSameUserIdentity, renderUnicodeText, isUserBirthdayToday } from '../lib/userUtils';
import { DisplayName } from './DisplayName';

interface GiftMenuProps {
  isOpen: boolean;
  currentUser: User;
  targetUser?: User | null;
  recipients?: User[];
  roomAdminId?: string;
  onClose: () => void;
  onSendGift: (
    gift: Gift,
    count: number,
    receiver?: User | null
  ) => Promise<boolean> | boolean | void;
  onValidationError?: (message: string) => void;
  onOpenWallet: () => void;
}

const GIFT_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'birthday', label: 'Birthday 🎂' },
  { id: 'popular', label: 'Popular 💖' },
  { id: 'luxury', label: 'Luxury 👑' },
] as const;

type GiftCategoryId = (typeof GIFT_CATEGORIES)[number]['id'];

const GIFTS: Gift[] = [
  // Desi & Premium Featured Gifts
  {
    id: 'g-chai',
    name: 'Chai',
    cost: 99,
    icon: '☕',
    category: 'popular',
    tag: 'Desi',
    animationType: 'sparkle',
  },
  {
    id: 'g-samosa',
    name: 'Samosa',
    cost: 199,
    icon: '🥟',
    category: 'popular',
    tag: 'Desi',
    animationType: 'sparkle',
  },
  {
    id: 'g-jalebi',
    name: 'Jalebi',
    cost: 299,
    icon: '🍩',
    category: 'popular',
    tag: 'Sweet',
    animationType: 'heart',
  },
  {
    id: 'g-thali',
    name: 'Thali',
    cost: 999,
    icon: '🍱',
    category: 'popular',
    tag: 'Royal',
    animationType: 'sparkle',
  },
  {
    id: 'g-mega-rocket',
    name: 'Rocket',
    cost: 8500,
    icon: '🚀',
    category: 'luxury',
    tag: 'Big',
    animationType: 'rocket',
  },
  {
    id: 'g-castle',
    name: 'Castle',
    cost: 50000,
    icon: '🏰',
    category: 'luxury',
    tag: 'Premium',
    animationType: 'crown',
  },

  // Birthday Specials
  {
    id: 'g-bday-cake',
    name: 'Birthday Cake',
    cost: 99,
    icon: '🎂',
    category: 'birthday',
    tag: 'Birthday',
    animationType: 'sparkle',
  },
  {
    id: 'g-bday-giftbox',
    name: 'HBD Gift Box',
    cost: 199,
    icon: '🎁',
    category: 'birthday',
    tag: 'HBD Special',
    animationType: 'sparkle',
  },
  {
    id: 'g-bday-popper',
    name: 'Party Popper',
    cost: 20,
    icon: '🎉',
    category: 'birthday',
    tag: 'Party',
    animationType: 'sparkle',
  },
  {
    id: 'g-bday-balloons',
    name: 'Party Balloons',
    cost: 50,
    icon: '🎈',
    category: 'birthday',
    tag: 'Festive',
    animationType: 'heart',
  },
  {
    id: 'g-bday-cupcake',
    name: 'Bday Cupcake',
    cost: 15,
    icon: '🧁',
    category: 'birthday',
    tag: 'Sweet',
    animationType: 'heart',
  },
  {
    id: 'g-bday-fireworks',
    name: 'Fireworks',
    cost: 399,
    icon: '🎆',
    category: 'birthday',
    tag: 'Celebration',
    animationType: 'rocket',
  },
  {
    id: 'g-bday-crown',
    name: 'Birthday Crown',
    cost: 888,
    icon: '👑',
    category: 'birthday',
    tag: 'VIP Birthday',
    animationType: 'crown',
  },
  {
    id: 'g-bday-teddy',
    name: 'Party Teddy',
    cost: 120,
    icon: '🧸',
    category: 'birthday',
    tag: 'Cute',
    animationType: 'heart',
  },
  {
    id: 'g-bday-champagne',
    name: 'Party Drink',
    cost: 520,
    icon: '🍾',
    category: 'birthday',
    tag: 'Party',
    animationType: 'sparkle',
  },

  // Popular Classics
  {
    id: 'g-rose',
    name: 'Rose',
    cost: 10,
    icon: '🌹',
    category: 'popular',
    tag: 'Popular',
    animationType: 'heart',
  },
  {
    id: 'g-mending-heart',
    name: 'Heal Heart',
    cost: 25,
    icon: '❤️‍🩹',
    category: 'popular',
    tag: 'Popular',
    animationType: 'heart',
  },
  {
    id: 'g-heart',
    name: 'Love Heart',
    cost: 50,
    icon: '💖',
    category: 'popular',
    tag: 'Love',
    animationType: 'heart',
  },
  {
    id: 'g-chocolate',
    name: 'Sweet Choco',
    cost: 30,
    icon: '🍫',
    category: 'popular',
    tag: 'Sweet',
    animationType: 'heart',
  },

  // Luxury Icons
  {
    id: 'g-crown',
    name: 'Royal Crown',
    cost: 200,
    icon: '👑',
    category: 'luxury',
    tag: 'Luxury',
    animationType: 'crown',
  },
  {
    id: 'g-rocket',
    name: 'Super Rocket',
    cost: 500,
    icon: '🚀',
    category: 'luxury',
    tag: 'VIP',
    animationType: 'rocket',
  },
  {
    id: 'g-ring',
    name: 'Diamond Ring',
    cost: 2500,
    icon: '💍',
    category: 'luxury',
    tag: 'Ultra VIP',
    animationType: 'sparkle',
  },
  {
    id: 'g-dragon',
    name: 'Golden Dragon',
    cost: 5000,
    icon: '🐉',
    category: 'luxury',
    tag: 'Mythic',
    animationType: 'dragon',
  },
];

export const GiftMenu: React.FC<GiftMenuProps> = ({
  isOpen,
  currentUser,
  targetUser,
  recipients = [],
  roomAdminId,
  onClose,
  onSendGift,
  onValidationError,
  onOpenWallet,
}) => {
  const [selectedGift, setSelectedGift] = useState<Gift>(GIFTS[0]);
  const [selectedCategory, setSelectedCategory] = useState<GiftCategoryId>('all');
  const [count, setCount] = useState<number>(1);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const isSendingGiftRef = React.useRef<boolean>(false);

  const liveAuthUid = auth.currentUser?.uid || currentUser.uid || currentUser.id;

  const eligibleRecipients = useMemo(() => {
    const map = new Map<string, User>();
    const addCandidate = (u?: User | null) => {
      if (!u) return;
      if (isSameUserIdentity(u, currentUser, liveAuthUid)) return;
      const key = (u.uid || u.id || '').trim();
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, u);
      }
    };
    const isSeatedTargetUser = Boolean(
      targetUser &&
        recipients.some((r) =>
          isSameUserIdentity(r, targetUser, targetUser.uid || targetUser.id)
        )
    );
    if (targetUser && isSeatedTargetUser) {
      addCandidate(targetUser);
    }
    for (const r of recipients) {
      addCandidate(r);
    }
    return Array.from(map.values());
  }, [targetUser, recipients, currentUser, liveAuthUid]);

  const activeRecipient =
    eligibleRecipients.find((u) => (u.uid || u.id) === selectedRecipientId) ||
    eligibleRecipients[0] ||
    null;

  const isRecipientBirthday = Boolean(
    activeRecipient && isUserBirthdayToday(activeRecipient)
  );

  const eligibleRecipientsKey = eligibleRecipients
    .map((u) => u.uid || u.id)
    .join('|');
  const validTargetRecipient =
    targetUser &&
    !isSameUserIdentity(targetUser, currentUser, liveAuthUid) &&
    recipients.some((r) =>
      isSameUserIdentity(r, targetUser, targetUser.uid || targetUser.id)
    )
      ? targetUser
      : null;
  const targetUserIdKey = validTargetRecipient
    ? validTargetRecipient.uid || validTargetRecipient.id
    : '';

  useEffect(() => {
    if (!isOpen) {
      isSendingGiftRef.current = false;
      setIsSending(false);
      return;
    }
    isSendingGiftRef.current = false;
    setIsSending(false);
    if (targetUserIdKey && validTargetRecipient) {
      setSelectedRecipientId((prev) =>
        prev === targetUserIdKey ? prev : targetUserIdKey
      );
      if (isUserBirthdayToday(validTargetRecipient)) {
        setSelectedCategory('birthday');
        setSelectedGift(GIFTS.find((g) => g.id === 'g-bday-cake') || GIFTS[0]);
      }
      return;
    }

    const first = eligibleRecipients[0] || null;
    const firstId = first ? first.uid || first.id : null;
    setSelectedRecipientId((prev) => {
      if (prev && eligibleRecipients.some((u) => (u.uid || u.id) === prev)) {
        return prev;
      }
      return firstId;
    });
    if (first && isUserBirthdayToday(first)) {
      setSelectedCategory('birthday');
      setSelectedGift(GIFTS.find((g) => g.id === 'g-bday-cake') || GIFTS[0]);
    }
  }, [isOpen, targetUserIdKey, eligibleRecipientsKey]);

  const filteredGifts = useMemo(() => {
    if (selectedCategory === 'all') return GIFTS;
    return GIFTS.filter((g) => g.category === selectedCategory);
  }, [selectedCategory]);

  if (!isOpen) return null;

  const totalCost = selectedGift.cost * count;
  const hasValidRecipient = Boolean(
    activeRecipient && !isSameUserIdentity(activeRecipient, currentUser, liveAuthUid)
  );

  const handleSend = async () => {
    console.log('SEND DABA - SELECTED:', selectedGift?.name || selectedGift);
    console.log('SELECTED TYPE:', typeof selectedGift, selectedGift);
    if (isSendingGiftRef.current) {
      return;
    }
    if (!selectedGift) {
      onValidationError?.('Please select a gift first');
      return;
    }
    if (!hasValidRecipient || !activeRecipient) {
      onValidationError?.('Sirf audio seat par baithe user ko hi gift send hoga!');
      return;
    }
    isSendingGiftRef.current = true;
    setIsSending(true);
    try {
      const result = await onSendGift(selectedGift, count, activeRecipient);
      if (result !== false) {
        onClose();
      }
    } finally {
      isSendingGiftRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        onClick={() => {
          if (!isSending) onClose();
        }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center select-none"
      >
        <motion.div
          initial={{ y: 200, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 200, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-t-3xl bg-gradient-to-b from-[#1d0b32] via-[#120420] to-[#0c0217] border-t border-purple-500/40 p-4 shadow-2xl flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-purple-500/20">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white flex items-center gap-1.5">
                <span>Gift Shop</span>
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              </span>
              <div
                onClick={onOpenWallet}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/40 cursor-pointer"
              >
                <Coins className="w-3 h-3 text-yellow-300 fill-yellow-300" />
                <span className="text-xs font-mono font-bold text-yellow-300">
                  {currentUser.coins}
                </span>
                <span className="text-[10px] text-pink-300 font-bold ml-1">+</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Recipient Selector Strip (Strictly excludes current user) */}
          <div className="pt-2.5 pb-1">
            {eligibleRecipients.length > 0 ? (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                <span className="text-[11px] font-bold text-purple-300 shrink-0 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-pink-400" />
                  To:
                </span>
                {eligibleRecipients.map((rec) => {
                  const recKey = rec.uid || rec.id;
                  const isSelected = Boolean(
                    activeRecipient && (activeRecipient.uid || activeRecipient.id) === recKey
                  );
                  const isHost = Boolean(
                    roomAdminId && (rec.uid === roomAdminId || rec.id === roomAdminId)
                  );
                  const hasBirthday = isUserBirthdayToday(rec);
                  return (
                    <button
                      key={`gift-recipient-${recKey}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setSelectedRecipientId(recKey);
                        if (hasBirthday) {
                          setSelectedCategory('birthday');
                        }
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-pink-600/50 to-purple-600/50 border-pink-400 text-white shadow-[0_0_12px_rgba(236,72,153,0.4)]'
                          : 'bg-black/40 border-purple-500/30 text-purple-200 hover:border-purple-400/50'
                      }`}
                    >
                      <img
                        src={rec.frontDP || rec.avatar || '/default-avatar.png'}
                        alt={rec.displayName}
                        className="w-5 h-5 rounded-full object-cover border border-white/30 shrink-0"
                      />
                      <span className="max-w-[96px] truncate"><DisplayName name={rec.displayName} /></span>
                      {hasBirthday && (
                        <span className="text-xs" title="Birthday Today! 🎂">
                          🎂
                        </span>
                      )}
                      {isHost && (
                        <span className="px-1 py-0.2 rounded text-[9px] font-extrabold bg-amber-400/25 text-amber-300 border border-amber-400/40">
                          Host
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] font-semibold text-amber-200 text-center">
                Sirf audio seat par baithe user ko hi gift send hoga. Kisi user ke seat par baithne ka wait karo.
              </div>
            )}
          </div>

          {/* Birthday Celebrant Callout Banner */}
          {isRecipientBirthday && activeRecipient && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1 mb-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-600/30 via-purple-600/30 to-amber-500/30 border border-pink-400/40 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Cake className="w-4 h-4 text-pink-300 shrink-0 animate-bounce" />
                <span className="text-[11px] font-bold text-pink-200 truncate">
                  Today is <DisplayName name={activeRecipient.displayName} />&apos;s Birthday! 🎉
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategory('birthday')}
                className="shrink-0 px-2 py-0.5 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-[10px] font-extrabold transition-colors cursor-pointer shadow"
              >
                Birthday Gifts 🎂
              </button>
            </motion.div>
          )}

          {/* Gift Category Tabs Strip */}
          <div className="flex items-center gap-1.5 py-1.5 border-b border-purple-500/20 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {GIFT_CATEGORIES.map((cat) => (
              <button
                key={`cat-${cat.id}`}
                type="button"
                onClick={() => {
                  playSound('click');
                  setSelectedCategory(cat.id);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow'
                    : 'bg-white/5 hover:bg-white/10 text-purple-200/80'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* 3-Column Gifts Grid */}
          <div className="grid grid-cols-3 gap-2 my-2.5 overflow-y-auto max-h-[240px] sm:max-h-[270px] pr-0.5">
            {filteredGifts.map((gift) => {
              const isSelected = selectedGift.id === gift.id;
              const isBirthday = gift.category === 'birthday';
              return (
                <div
                  key={gift.id}
                  onClick={() => {
                    playSound('click');
                    setSelectedGift(gift);
                  }}
                  className={`relative p-2.5 rounded-2xl border flex flex-col items-center cursor-pointer transition-all active:scale-95 ${
                    isSelected
                      ? 'bg-gradient-to-br from-pink-600/35 to-purple-600/35 border-pink-400 shadow-[0_0_16px_rgba(236,72,153,0.45)] scale-[1.02]'
                      : isBirthday
                        ? 'bg-gradient-to-b from-pink-500/10 to-black/40 border-pink-500/25 hover:border-pink-400/50'
                        : 'bg-black/40 border-purple-500/20 hover:border-purple-400/40'
                  }`}
                >
                  {gift.tag && (
                    <span
                      className={`absolute top-1.5 right-1.5 text-[8px] font-extrabold px-1.5 py-0.2 rounded-full ${
                        isBirthday
                          ? 'bg-pink-500/30 text-pink-200 border border-pink-400/40'
                          : 'bg-purple-500/25 text-purple-200'
                      }`}
                    >
                      {gift.tag}
                    </span>
                  )}
                  <span className="text-3xl mt-2 mb-1 select-none filter drop-shadow">
                    {gift.icon}
                  </span>
                  <span className="text-[11px] font-bold text-white truncate max-w-full">
                    {gift.name}
                  </span>
                  <span className="text-[10px] text-yellow-300 font-mono font-bold flex items-center gap-0.5 mt-0.5">
                    <Coins className="w-2.5 h-2.5 text-yellow-400" />
                    {gift.cost}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Quantity selector and Send button */}
          <div className="flex items-center gap-2 pt-2 border-t border-purple-500/20">
            <div className="flex items-center gap-1">
              {[1, 5, 10, 25].map((cnt) => (
                <button
                  key={`gift-count-${cnt}`}
                  onClick={() => {
                    playSound('click');
                    setCount(cnt);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    count === cnt
                      ? 'bg-pink-500 border-pink-400 text-white'
                      : 'bg-black/40 border-purple-500/30 text-purple-200'
                  }`}
                >
                  x{cnt}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                void handleSend();
              }}
              className={`flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all ${
                isSending
                  ? 'bg-purple-700/70 text-white/80 cursor-wait'
                  : !hasValidRecipient
                    ? 'bg-white/10 text-purple-200/80 border border-white/15 cursor-pointer active:scale-95'
                    : 'bg-gradient-to-r from-pink-500 to-purple-600 text-white active:scale-95 cursor-pointer'
              }`}
            >
              {isSending ? (
                <span>Sending...</span>
              ) : !hasValidRecipient ? (
                <span>Audio Seat Empty</span>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Send ({totalCost})</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
