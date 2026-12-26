import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minimize2, LogOut, X } from 'lucide-react';
import { formatCleanRoomName, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface RoomExitModalProps {
  isOpen: boolean;
  roomName: string;
  onMinimize: () => void;
  onExitRoom: () => void;
  onCancel: () => void;
}

export const RoomExitModal: React.FC<RoomExitModalProps> = ({
  isOpen,
  roomName,
  onMinimize,
  onExitRoom,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        onClick={onCancel}
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 select-none"
      >
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#220d3b] to-[#0c0217] border-2 border-purple-500/40 p-5 shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="room-name text-sm font-bold text-white">
              Leave {renderUnicodeText(formatCleanRoomName(roomName, 'Chatroom'))}?
            </h3>
            <button
              onClick={onCancel}
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-gray-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 pt-2">
            {/* Minimize */}
            <button
              onClick={() => {
                playSound('click');
                onMinimize();
              }}
              className="w-full py-3 rounded-2xl bg-purple-900/60 hover:bg-purple-900/80 border border-purple-400/40 text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md"
            >
              <Minimize2 className="w-4 h-4 text-purple-300" />
              <span>Minimize & Keep Listening</span>
            </button>

            {/* Exit Completely */}
            <button
              onClick={() => {
                playSound('click');
                onExitRoom();
              }}
              className="w-full py-3 rounded-2xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/40 text-rose-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <LogOut className="w-4 h-4 text-rose-400" />
              <span>Exit Room Completely</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
