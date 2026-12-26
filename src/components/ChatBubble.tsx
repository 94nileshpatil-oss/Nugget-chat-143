import React from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { Chatroom } from '../types';
import { tokenizeMessageWithRoomLinks } from '../lib/roomLinkUtils';
import { renderUnicodeText } from '../lib/userUtils';
import { parseRoomStickerToken, resolveStickerItem, RoomStickerArt } from './RoomStickerDrawer';

interface ChatBubbleProps {
  messageKey: string;
  text: string;
  time?: string;
  readReceipt?: 'sent' | 'read';
  rooms?: Chatroom[];
  onJoinRoom?: (roomId: string) => Promise<void> | void;
  bodyClassName?: string;
  bodyStyle?: React.CSSProperties;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  messageKey,
  text,
  time,
  readReceipt,
  rooms,
  onJoinRoom,
  bodyClassName = 'whitespace-pre-line break-words leading-relaxed',
  bodyStyle,
}) => {
  const stickerItem = parseRoomStickerToken(text) || resolveStickerItem(text);
  if (stickerItem) {
    return (
      <div className="flex flex-col items-start">
        <div className="w-24 h-24 rounded-xl bg-transparent p-1 flex items-center justify-center">
          <RoomStickerArt sticker={stickerItem} />
        </div>
        {(time || readReceipt) && (
          <span className="inline-flex items-center gap-1 self-end mt-1 leading-none select-none">
            {time && (
              <span className="text-[10px] opacity-65 font-mono">{time}</span>
            )}
            {readReceipt === 'read' ? (
              <CheckCheck
                className="w-3.5 h-3.5 text-sky-400 shrink-0"
                aria-label="Read"
              />
            ) : readReceipt === 'sent' ? (
              <Check
                className="w-3 h-3 opacity-65 shrink-0"
                aria-label="Sent"
              />
            ) : null}
          </span>
        )}
      </div>
    );
  }

  const segments = tokenizeMessageWithRoomLinks(text, rooms);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    roomId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    // Close active keyboard before joining room directly inside app
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }

    if (onJoinRoom) {
      void onJoinRoom(roomId);
    }
  };

  return (
    <div className="flex flex-col">
      <div className={bodyClassName} style={bodyStyle}>
        {segments.map((seg) => {
          const stableSegmentKey = `${messageKey}-seg-${seg.offset}`;
          if (seg.isLink && seg.roomId && onJoinRoom) {
            return (
              <a
                key={stableSegmentKey}
                href={seg.text}
                onClick={(e) => handleLinkClick(e, seg.roomId!)}
                className="text-[#2D7AFF] underline decoration-[#2D7AFF] underline-offset-2 font-medium hover:opacity-90 break-all cursor-pointer"
              >
                {renderUnicodeText(seg.text)}
              </a>
            );
          }
          return (
            <React.Fragment key={stableSegmentKey}>
              {renderUnicodeText(seg.text)}
            </React.Fragment>
          );
        })}
      </div>

      {(time || readReceipt) && (
        <span className="inline-flex items-center gap-1 self-end mt-1 leading-none select-none">
          {time && (
            <span className="text-[10px] opacity-65 font-mono">{time}</span>
          )}
          {readReceipt === 'read' ? (
            <CheckCheck
              className="w-3.5 h-3.5 text-sky-400 shrink-0"
              aria-label="Read"
            />
          ) : readReceipt === 'sent' ? (
            <Check
              className="w-3 h-3 opacity-65 shrink-0"
              aria-label="Sent"
            />
          ) : null}
        </span>
      )}
    </div>
  );
};
