import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Radio, Heart, Sparkles, Lock } from 'lucide-react';
import { getSpecialUnicodeClass } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (name: string, category: string, isPrivate?: boolean) => void;
  hasExistingPublicRoom?: boolean;
}

const ROOM_MODE_OPTIONS = [
  {
    id: 'mode-public',
    isPrivate: false,
    label: 'Public Room',
    sublabel: 'Gifts, PK & Treasure',
  },
  {
    id: 'mode-private',
    isPrivate: true,
    label: 'Private Room',
    sublabel: 'Couple Talk Only',
  },
] as const;

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  onClose,
  onCreateRoom,
  hasExistingPublicRoom = false,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Lounge');
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    if (isOpen && hasExistingPublicRoom) {
      setIsPrivate(true);
      setCategory((prev) => (prev === 'Lounge' ? 'Dating' : prev));
    }
  }, [isOpen, hasExistingPublicRoom]);

  if (!isOpen) return null;

  const effectiveIsPrivate = Boolean(hasExistingPublicRoom) || isPrivate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    playSound('win');
    onCreateRoom(name, category, effectiveIsPrivate);
    setName('');
    onClose();
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-[#250d3d] to-[#0c0217] border-2 border-purple-500/50 p-5 shadow-2xl"
        >
          <div className="flex items-center justify-between pb-3 border-b border-purple-500/20">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              {effectiveIsPrivate ? (
                <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
              ) : (
                <Radio className="w-4 h-4 text-pink-400" />
              )}
              <span>{effectiveIsPrivate ? 'Create Private Room' : 'Create Live Room'}</span>
            </h3>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 pt-3">
            <div>
              <label className="block text-[10px] font-bold text-purple-300 uppercase mb-1">
                Room Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_MODE_OPTIONS.map((opt) => {
                  const isPublicLocked = !opt.isPrivate && Boolean(hasExistingPublicRoom);
                  const selected = effectiveIsPrivate === opt.isPrivate;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isPublicLocked}
                      onClick={() => {
                        if (isPublicLocked) return;
                        playSound('click');
                        setIsPrivate(opt.isPrivate);
                        if (opt.isPrivate && category === 'Lounge') {
                          setCategory('Dating');
                        }
                      }}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        isPublicLocked
                          ? 'bg-black/30 text-purple-300/40 border-purple-500/15 cursor-not-allowed opacity-65'
                          : selected
                            ? opt.isPrivate
                              ? 'bg-gradient-to-r from-rose-600/80 to-pink-600/80 text-white border-rose-400 shadow-md shadow-rose-500/20 cursor-pointer'
                              : 'bg-gradient-to-r from-pink-600/80 to-purple-600/80 text-white border-pink-400 shadow-md shadow-pink-500/20 cursor-pointer'
                            : 'bg-black/40 text-purple-300/75 border-purple-500/20 hover:border-purple-400/40 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-1 text-xs font-bold">
                        {opt.isPrivate ? (
                          <Heart className="w-3.5 h-3.5 text-rose-200 shrink-0" />
                        ) : isPublicLocked ? (
                          <Lock className="w-3.5 h-3.5 text-amber-300/70 shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </div>
                      <span className="block text-[9px] text-white/75 mt-0.5 truncate">
                        {isPublicLocked ? 'Limit: 1/1 Created' : opt.sublabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              {hasExistingPublicRoom && (
                <p className="text-[10px] text-amber-200/95 bg-amber-500/15 border border-amber-400/30 rounded-xl px-2.5 py-1.5 mt-2 leading-snug">
                  🔒 Public Room limit (1/1) पूरी हो चुकी है — अब नया room अपने आप Private Room बनेगा।
                </p>
              )}
              {effectiveIsPrivate && (
                <p className="text-[10px] text-rose-200/90 bg-rose-500/15 border border-rose-400/30 rounded-xl px-2.5 py-1.5 mt-2 leading-snug">
                  💑 Couple Private Room: Only for voice &amp; chat — Treasure Box, PK Battle &amp; Gifting are turned off.
                </p>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-purple-300 uppercase mb-1">
                Room Name
              </label>
              <input
                type="text"
                required
                maxLength={450}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  effectiveIsPrivate
                    ? 'e.g. Our Private Space 💕'
                    : 'e.g. Midnight Chill Lounge 🎧'
                }
                className={`room-name ${getSpecialUnicodeClass(
                  name
                )} w-full px-3 py-2 rounded-xl bg-black/50 border border-purple-500/30 text-white text-xs leading-[1.5] focus:outline-none focus:border-pink-500`}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-purple-300 uppercase mb-1">
                Category
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {['Lounge', 'Music', 'Gaming', 'Dating', 'Party', 'VIP'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setCategory(cat);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      category === cat
                        ? 'bg-pink-600 text-white border-pink-400 shadow'
                        : 'bg-black/40 text-purple-300/70 border-purple-500/20'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className={`w-full py-2.5 rounded-xl text-white font-bold text-xs shadow-md active:scale-95 transition-all mt-3 ${
                effectiveIsPrivate
                  ? 'bg-gradient-to-r from-rose-600 to-pink-600 shadow-rose-500/30'
                  : 'bg-gradient-to-r from-pink-600 to-purple-600 shadow-pink-500/30'
              }`}
            >
              {effectiveIsPrivate ? 'Start Private Room 💕' : 'Start Live Room 🚀'}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

