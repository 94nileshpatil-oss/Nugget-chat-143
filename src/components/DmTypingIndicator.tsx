import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';

interface DmTypingIndicatorProps {
  partner: User;
  isTyping: boolean;
}

export const DmTypingIndicator: React.FC<DmTypingIndicatorProps> = ({
  partner,
  isTyping,
}) => {
  return (
    <AnimatePresence initial={false}>
      {isTyping && (
        <motion.div
          key={`dm-typing-${partner.uid || partner.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="flex items-end gap-2 justify-start pt-0.5"
          aria-live="polite"
        >
          <AvatarWithFrame user={partner} size="sm" className="shrink-0" />
          <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-purple-950/80 border border-purple-500/35 text-purple-100 shadow-sm flex items-center gap-2">
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-purple-300 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-bounce" />
            </span>
            <span className="text-[11px] font-medium text-purple-200/90 italic tracking-wide">
              typing...
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
