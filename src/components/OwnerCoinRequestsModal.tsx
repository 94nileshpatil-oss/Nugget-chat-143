import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  Coins,
  ShieldCheck,
  Clock,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { CoinPurchaseRequest, User } from '../types';
import { isAppOfficialUser, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface OwnerCoinRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null | undefined;
  requests: CoinPurchaseRequest[];
  processingRequestId?: string | null;
  onApprove: (request: CoinPurchaseRequest) => Promise<void> | void;
  onReject: (request: CoinPurchaseRequest, reason: string) => Promise<void> | void;
}

const REJECT_PRESETS = [
  'Payment nahi aaya',
  'Screenshot galat hai',
] as const;

const CUSTOM_REASON_KEY = '__custom__';

export const OwnerCoinRequestsModal: React.FC<OwnerCoinRequestsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  requests,
  processingRequestId = null,
  onApprove,
  onReject,
}) => {
  const [rejectingRequest, setRejectingRequest] =
    useState<CoinPurchaseRequest | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string>(REJECT_PRESETS[0]);
  const [customReason, setCustomReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  if (!isOpen || !isAppOfficialUser(currentUser)) return null;

  const openRejectDialog = (req: CoinPurchaseRequest) => {
    playSound('click');
    setRejectingRequest(req);
    setSelectedPreset(REJECT_PRESETS[0]);
    setCustomReason('');
    setReasonError('');
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRequest) return;
    const finalReason =
      selectedPreset === CUSTOM_REASON_KEY
        ? customReason.trim()
        : selectedPreset;

    if (!finalReason) {
      setReasonError('Please rejection reason likho.');
      return;
    }

    playSound('click');
    const target = rejectingRequest;
    await onReject(target, finalReason);
    setRejectingRequest(null);
    setCustomReason('');
    setReasonError('');
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 select-none"
      >
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md max-h-[86vh] rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#250b3f] to-[#0b0216] border-t-2 sm:border-2 border-amber-400/55 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-amber-400/20 flex items-center justify-between gap-2 bg-black/25">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white truncate">
                  Coin Purchase Requests
                </h3>
                <p className="text-[11px] text-amber-200/80 font-medium truncate">
                  App Official Approval Panel ({requests.length} Pending)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
              aria-label="Close coin requests"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Pending Requests List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {requests.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-300">
                  <Coins className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-white">
                  Koi Pending Request Nahi Hai
                </p>
                <p className="text-xs text-purple-200/70">
                  Jab koi user coin purchase karega, request yahan aayega.
                </p>
              </div>
            ) : (
              requests.map((req) => {
                const isBusy = processingRequestId === req.id;
                const timeText = new Date(req.createdAtMs).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-[#160829] border border-amber-400/35 p-3.5 shadow-lg space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-amber-300">
                        <Clock className="w-3.5 h-3.5" />
                        <span>New Coin Request</span>
                      </span>
                      <span className="text-[10px] font-mono text-purple-200/70">
                        {timeText}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <img
                        src={req.userAvatar || '/default-avatar.png'}
                        alt={req.userName}
                        className="w-11 h-11 rounded-full object-cover border border-amber-300/50 bg-black/40 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs font-black text-white truncate">
                          ID: {req.numericId} - {renderUnicodeText(req.userName)}
                        </div>
                        <div className="text-xs font-bold text-yellow-300">
                          Package: {req.coins} Coins - {req.priceLabel}
                        </div>
                        <div className="text-[11px] font-mono text-purple-200/80 truncate">
                          Payment ID: {req.paymentId}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={Boolean(processingRequestId)}
                        onClick={() => {
                          playSound('click');
                          void onApprove(req);
                        }}
                        className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow cursor-pointer active:scale-98 transition-all"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>✅ Accept</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(processingRequestId)}
                        onClick={() => openRejectDialog(req)}
                        className="py-2.5 px-3 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-400/50 disabled:opacity-50 text-rose-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 transition-all"
                      >
                        <X className="w-3.5 h-3.5 text-rose-400" />
                        <span>❌ Reject</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Reject Reason Modal Overlay */}
          <AnimatePresence>
            {rejectingRequest && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setRejectingRequest(null)}
                className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <motion.form
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.94, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleConfirmReject}
                  className="w-full max-w-sm rounded-3xl bg-[#18082b] border-2 border-rose-400/50 p-5 shadow-2xl space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                      <div>
                        <h4 className="text-sm font-black text-white">
                          Reject kyu kar rahe ho?
                        </h4>
                        <p className="text-[11px] text-purple-200/75">
                          {rejectingRequest.coins} Coins ({rejectingRequest.priceLabel}) · ID:{' '}
                          {rejectingRequest.numericId}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRejectingRequest(null)}
                      className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {REJECT_PRESETS.map((preset) => (
                      <label
                        key={preset}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                          selectedPreset === preset
                            ? 'bg-rose-500/20 border-rose-400 text-white'
                            : 'bg-black/35 border-purple-500/25 text-purple-100 hover:border-purple-400/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="rejectReasonPreset"
                          checked={selectedPreset === preset}
                          onChange={() => {
                            setSelectedPreset(preset);
                            setReasonError('');
                          }}
                          className="accent-rose-500"
                        />
                        <span className="text-xs font-bold">{preset}</span>
                      </label>
                    ))}

                    <label
                      className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                        selectedPreset === CUSTOM_REASON_KEY
                          ? 'bg-rose-500/20 border-rose-400 text-white'
                          : 'bg-black/35 border-purple-500/25 text-purple-100 hover:border-purple-400/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="rejectReasonPreset"
                        checked={selectedPreset === CUSTOM_REASON_KEY}
                        onChange={() => {
                          setSelectedPreset(CUSTOM_REASON_KEY);
                          setReasonError('');
                        }}
                        className="accent-rose-500"
                      />
                      <span className="text-xs font-bold">Kuch aur - likho...</span>
                    </label>

                    {selectedPreset === CUSTOM_REASON_KEY && (
                      <textarea
                        rows={2}
                        value={customReason}
                        maxLength={280}
                        onChange={(e) => {
                          setCustomReason(e.target.value);
                          setReasonError('');
                        }}
                        placeholder="Rejection ka reason likho..."
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-rose-400/40 text-xs text-white placeholder:text-purple-300/50 focus:outline-none focus:border-rose-400 select-text"
                      />
                    )}

                    {reasonError && (
                      <p className="text-[11px] font-bold text-rose-300">{reasonError}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setRejectingRequest(null)}
                      className="flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-purple-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={Boolean(processingRequestId)}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-xs font-black text-white shadow cursor-pointer disabled:opacity-50"
                    >
                      Confirm Reject
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
