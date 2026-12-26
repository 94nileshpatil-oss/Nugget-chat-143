import React from 'react';
import { Download, Mic, Smartphone, ArrowRight, X } from 'lucide-react';
import { Chatroom } from '../types';
import {
  buildApkRoomDeepLink,
  findMatchingRoomInList,
  formatFallbackRoomTitle,
} from '../lib/roomLinkUtils';
import { formatCleanRoomName, renderUnicodeText } from '../lib/userUtils';

interface ApkRoomDownloadModalProps {
  roomId: string;
  rooms?: Chatroom[];
  onContinueOnWeb: () => void;
  onClose: () => void;
}

export const ApkRoomDownloadModal: React.FC<ApkRoomDownloadModalProps> = ({
  roomId,
  rooms,
  onContinueOnWeb,
  onClose,
}) => {
  const matchedRoom = findMatchingRoomInList(roomId, rooms);
  const roomTitle =
    matchedRoom?.name || matchedRoom?.roomName || formatFallbackRoomTitle(roomId);
  const deepLinkHref = buildApkRoomDeepLink(roomId);
  const apkDownloadHref =
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_APK_DOWNLOAD_URL || '/nugget-party.apk';

  return (
    <div className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="relative w-full max-w-sm rounded-3xl bg-[#130724] border border-purple-500/40 p-6 shadow-2xl text-center space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white/80 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Room Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2D7AFF] via-indigo-600 to-purple-700 flex items-center justify-center shadow-lg border border-white/15">
          <Mic className="w-8 h-8 text-white" />
        </div>

        {/* Invite Details */}
        <div className="space-y-1">
          <p className="text-xs font-medium text-purple-300">
            You have been invited to join chatroom
          </p>
          <h2 className="room-name text-lg font-bold text-white truncate px-2">
            {renderUnicodeText(formatCleanRoomName(roomTitle, 'Chatroom'))}
          </h2>
        </div>

        {/* Primary CTA: Download APK to Join */}
        <div className="space-y-2.5 pt-1">
          <a
            href={apkDownloadHref}
            download
            className="w-full py-3 px-4 rounded-xl bg-[#2D7AFF] hover:bg-[#2365d8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download APK to Join</span>
          </a>

          {/* Secondary CTA: Already Installed -> Open via APK Deep Link */}
          <a
            href={deepLinkHref}
            className="w-full py-2.5 px-4 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 border border-purple-400/40 text-purple-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-[#2D7AFF] shrink-0" />
            <span>Already Installed? Open App</span>
          </a>

          {/* Tertiary CTA: Continue in Web App */}
          <button
            type="button"
            onClick={onContinueOnWeb}
            className="w-full py-2 px-4 text-xs font-medium text-purple-300 hover:text-white flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <span>Or join directly on Web</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
