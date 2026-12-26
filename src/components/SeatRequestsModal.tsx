import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Armchair, Ban, Check, Mic, MicOff, X } from 'lucide-react';
import { SeatRequest } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import { renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

interface SeatRequestQuickBannerProps {
  requests: SeatRequest[];
  processingUid: string | null;
  onAccept: (req: SeatRequest) => void | Promise<void>;
  onDecline: (req: SeatRequest) => void | Promise<void>;
  onOpenAll: () => void;
}

export const SeatRequestQuickBanner: React.FC<SeatRequestQuickBannerProps> = ({
  requests,
  processingUid,
  onAccept,
  onDecline,
  onOpenAll,
}) => {
  if (requests.length === 0) return null;
  const topReq = requests[0];
  const isBusy = processingUid === topReq.requesterUid;

  return (
    <div className="mx-3 mb-1.5 px-2.5 py-2 rounded-2xl bg-gradient-to-r from-[#281048]/95 via-[#1e0b38]/95 to-[#2b0f3e]/95 border border-pink-500/45 shadow-lg flex items-center justify-between gap-2 select-none">
      <div
        onClick={() => {
          playSound('click');
          onOpenAll();
        }}
        className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer"
      >
        <div className="relative shrink-0">
          <AvatarWithFrame user={topReq.user} size="sm" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-white truncate leading-tight">
            <DisplayName name={topReq.user.displayName} />
          </div>
          <div className="text-[10px] font-semibold text-pink-200/90 truncate">
            Requesting Seat #{topReq.seatNumber}
            {requests.length > 1 ? ` • +${requests.length - 1} more` : ''}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            playSound('click');
            void onAccept(topReq);
          }}
          className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white text-[11px] font-extrabold flex items-center gap-1 shadow active:scale-95 transition-all cursor-pointer"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.8]" />
          <span>Accept</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            playSound('click');
            void onDecline(topReq);
          }}
          className="p-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 disabled:opacity-50 border border-rose-400/40 text-rose-200 active:scale-95 transition-all cursor-pointer"
          title="Decline request"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {requests.length > 1 && (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenAll();
            }}
            className="px-2 py-1.5 rounded-xl bg-purple-500/25 hover:bg-purple-500/40 border border-purple-400/40 text-purple-100 text-[10px] font-bold active:scale-95 transition-all cursor-pointer"
          >
            All ({requests.length})
          </button>
        )}
      </div>
    </div>
  );
};

interface SeatRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: SeatRequest[];
  processingUid: string | null;
  onAccept: (req: SeatRequest) => void | Promise<void>;
  onDecline: (req: SeatRequest) => void | Promise<void>;
  onBlock?: (req: SeatRequest) => void | Promise<void>;
}

export const SeatRequestsModal: React.FC<SeatRequestsModalProps> = ({
  isOpen,
  onClose,
  requests,
  processingUid,
  onAccept,
  onDecline,
  onBlock,
}) => {
  const [filterSeat, setFilterSeat] = useState<number | null>(null);

  const visibleRequests = filterSeat
    ? requests.filter((r) => r.seatNumber === filterSeat)
    : requests;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 select-none"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 50, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 50, opacity: 0, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#210c3b] via-[#150527] to-[#0a0114] border border-purple-500/40 p-4 shadow-2xl flex flex-col max-h-[78vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-purple-500/25">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-pink-500/20 border border-pink-400/40 flex items-center justify-center text-pink-300">
                  <Armchair className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <span>Seat Requests</span>
                    <span className="px-2 py-0.5 rounded-md bg-pink-500/25 border border-pink-400/40 text-[11px] font-bold text-pink-200">
                      {requests.length}
                    </span>
                  </h3>
                  <p className="text-[11px] text-purple-300/80">
                    Approve users to join audio seats (2–8)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onClose();
                }}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {filterSeat !== null && (
              <div className="mt-2.5 flex items-center justify-between px-3 py-1.5 rounded-xl bg-purple-950/50 border border-purple-500/30 text-xs text-purple-200">
                <span>Showing Seat #{filterSeat} requests</span>
                <button
                  type="button"
                  onClick={() => setFilterSeat(null)}
                  className="text-pink-300 font-bold hover:underline cursor-pointer"
                >
                  Show All
                </button>
              </div>
            )}

            {/* Requests List */}
            <div className="mt-3 flex-1 overflow-y-auto space-y-2.5 pr-0.5">
              {visibleRequests.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center justify-center gap-2 text-purple-300/70">
                  <Armchair className="w-8 h-8 text-purple-400/50" />
                  <p className="text-xs font-semibold">
                    No pending seat requests right now
                  </p>
                  <p className="text-[11px] text-purple-400/60 max-w-[230px]">
                    When a user taps the Request button on the stage, their request will appear here for your approval.
                  </p>
                </div>
              ) : (
                visibleRequests.map((req) => {
                  const isBusy = processingUid === req.requesterUid;
                  return (
                    <div
                      key={req.id}
                      className="p-3 rounded-2xl bg-white/5 border border-purple-500/25 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <AvatarWithFrame user={req.user} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">
                            <DisplayName name={req.user.displayName} />
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-purple-300/80">
                            <span className="font-bold text-amber-300">
                              Seat #{req.seatNumber}
                            </span>
                            <span>•</span>
                            {req.micReady ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-300 font-semibold">
                                <Mic className="w-2.5 h-2.5" /> Mic On
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-slate-300 font-semibold">
                                <MicOff className="w-2.5 h-2.5" /> Muted
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            playSound('click');
                            void onAccept(req);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1 shadow-md active:scale-95 transition-all cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                          <span>Accept</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            playSound('click');
                            void onDecline(req);
                          }}
                          className="p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-50 border border-rose-500/35 text-rose-300 active:scale-95 transition-all cursor-pointer"
                          title="Decline"
                        >
                          <X className="w-4 h-4" />
                        </button>

                        {onBlock && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              playSound('click');
                              void onBlock(req);
                            }}
                            className="p-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 disabled:opacity-50 border border-rose-500/40 text-rose-500 active:scale-95 transition-all cursor-pointer"
                            title="Block user"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
