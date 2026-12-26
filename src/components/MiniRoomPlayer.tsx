import React from 'react';
import { Maximize2, X, Music } from 'lucide-react';
import { Chatroom } from '../types';
import { formatCleanRoomName, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface MiniRoomPlayerProps {
  room: Chatroom;
  onMaximize: () => void;
  onClose: () => void;
}

export const MiniRoomPlayer: React.FC<MiniRoomPlayerProps> = ({
  room,
  onMaximize,
  onClose,
}) => {
  return (
    <div
      onClick={() => {
        playSound('click');
        onMaximize();
      }}
      className="fixed bottom-16 right-3 z-40 p-2 rounded-2xl bg-gradient-to-r from-purple-950/90 via-pink-950/90 to-purple-950/90 border border-pink-500/50 shadow-2xl flex items-center gap-2.5 backdrop-blur-md cursor-pointer hover:scale-105 active:scale-95 transition-all select-none"
    >
      <div className="w-8 h-8 rounded-full bg-purple-600 border border-white/40 flex items-center justify-center text-white relative overflow-hidden">
        <Music className="w-4 h-4 animate-bounce text-pink-300" />
      </div>

      <div className="room-name max-w-[100px] min-w-0">
        <span className="text-[11px] font-bold text-white block truncate">
          {renderUnicodeText(formatCleanRoomName(room.name, 'Live Room'))}
        </span>
        <span className="text-[9px] text-pink-300 font-mono block">
          Playing Live • {room.activeUsersCount || 31}
        </span>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          playSound('click');
          onClose();
        }}
        className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
        title="Close Room"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};
