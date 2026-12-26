import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Coins,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Crown,
} from 'lucide-react';
import { CoinPurchaseRequest } from '../types';
import { playSound } from '../lib/sounds';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
  isAppOfficial?: boolean;
  myRequests?: CoinPurchaseRequest[];
  ownerPendingRequestsCount?: number;
  onPurchasePackage: (pkg: {
    amount: number;
    priceLabel: string;
    paymentId: string;
  }) => Promise<CoinPurchaseRequest | void> | void;
  onContactOwnerRejected?: (request: CoinPurchaseRequest) => void;
  onOpenOwnerRequests?: () => void;
}

const PACKAGES = [
  { amount: 500, price: '₹49', popular: false },
  { amount: 1200, price: '₹99', popular: true },
  { amount: 3000, price: '₹249', popular: false },
  { amount: 7500, price: '₹499', popular: false },
  { amount: 18000, price: '₹999', popular: false },
];

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  onClose,
  coins,
  isAppOfficial = false,
  myRequests = [],
  ownerPendingRequestsCount = 0,
  onPurchasePackage,
  onContactOwnerRejected,
  onOpenOwnerRequests,
}) => {
  const [submittingAmount, setSubmittingAmount] = useState<number | null>(null);
  const [recentSubmitted, setRecentSubmitted] = useState<{
    coins: number;
    priceLabel: string;
    paymentId: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState('');

  if (!isOpen) return null;

  const handleSelectPackage = async (pkg: (typeof PACKAGES)[number]) => {
    if (submittingAmount !== null) return;
    playSound('win');
    setSubmitError('');
    setSubmittingAmount(pkg.amount);

    const paymentId = `pay_${Date.now().toString(36)}${Math.random()
      .toString(36)
      .slice(2, 6)}`;

    try {
      await onPurchasePackage({
        amount: pkg.amount,
        priceLabel: pkg.price,
        paymentId,
      });
      setRecentSubmitted({
        coins: pkg.amount,
        priceLabel: pkg.price,
        paymentId,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : 'Request send nahi ho paya, please dubara try karo.'
      );
    } finally {
      setSubmittingAmount(null);
    }
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 select-none"
      >
        <motion.div
          initial={{ y: 200, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 200, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-sm max-h-[88vh] rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#2a0e44] to-[#0c0217] border-t-2 sm:border-2 border-yellow-400/50 p-5 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-purple-500/20 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-yellow-400/20 flex items-center justify-center text-yellow-300">
                <Coins className="w-5 h-5 fill-yellow-300" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white">Nugget Wallet</h3>
                <span className="text-[10px] text-yellow-300 font-mono block">
                  Balance: {coins} Coins
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              aria-label="Close wallet"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-0.5">
            {/* App Official / Owner Quick Approval Access */}
            {isAppOfficial && onOpenOwnerRequests && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onClose();
                  onOpenOwnerRequests();
                }}
                className="w-full p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 to-yellow-500/15 border border-amber-400/50 flex items-center justify-between gap-2 text-left cursor-pointer hover:brightness-110 transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-amber-200 truncate">
                      Owner Coin Requests Panel
                    </div>
                    <div className="text-[10px] text-amber-100/75 truncate">
                      {ownerPendingRequestsCount > 0
                        ? `${ownerPendingRequestsCount} pending approval`
                        : 'View user coin requests'}
                    </div>
                  </div>
                </div>
                {ownerPendingRequestsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black shrink-0">
                    {ownerPendingRequestsCount} New
                  </span>
                )}
              </button>
            )}

            {/* Pending Approval Confirmation Banner */}
            {recentSubmitted && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/85 to-amber-950/60 border border-amber-400/60 shadow-lg space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-300">
                    Payment Successful ✅
                  </span>
                  <button
                    type="button"
                    onClick={() => setRecentSubmitted(null)}
                    className="text-purple-200/70 hover:text-white cursor-pointer"
                    aria-label="Dismiss payment confirmation"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs font-black text-amber-200">
                  {recentSubmitted.coins} Coins - Pending for Approval ⏳
                </div>
                <p className="text-[11px] text-purple-100/85 leading-snug">
                  Owner ke Accept karne ke baad wallet me aayenge
                </p>
                <p className="text-[10px] font-mono text-amber-200/70">
                  Payment ID: {recentSubmitted.paymentId}
                </p>
              </motion.div>
            )}

            {submitError && (
              <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-[11px] font-bold text-rose-200">
                {submitError}
              </div>
            )}

            {/* Coin Recharge Packages */}
            <div className="space-y-2.5">
              {PACKAGES.map((pkg) => {
                const isBusy = submittingAmount === pkg.amount;
                return (
                  <button
                    key={pkg.amount}
                    type="button"
                    disabled={submittingAmount !== null}
                    onClick={() => {
                      void handleSelectPackage(pkg);
                    }}
                    className={`w-full p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all active:scale-98 disabled:opacity-60 text-left ${
                      pkg.popular
                        ? 'bg-gradient-to-r from-amber-600/30 to-pink-600/30 border-yellow-400 shadow-md'
                        : 'bg-black/40 border-purple-500/30 hover:border-purple-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Coins className="w-4 h-4 text-yellow-300 fill-yellow-300 shrink-0" />
                      <div>
                        <span className="text-xs font-black text-white block">
                          {pkg.amount} Coins
                        </span>
                        {pkg.popular && (
                          <span className="text-[9px] font-bold text-yellow-300">
                            🔥 Most Popular
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs shadow inline-flex items-center gap-1">
                      {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                      <span>{pkg.price}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* User Purchase Requests Status History */}
            {myRequests.length > 0 && (
              <div className="pt-2 border-t border-purple-500/20 space-y-2">
                <div className="text-[11px] font-black text-purple-200 uppercase tracking-wider">
                  Your Coin Requests
                </div>

                {myRequests.map((req) => {
                  if (req.status === 'REJECTED') {
                    return (
                      <div
                        key={req.id}
                        className="p-3 rounded-2xl bg-rose-950/60 border border-rose-400/50 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-rose-300 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>❌ Request Rejected</span>
                          </span>
                          <span className="text-[10px] font-mono text-rose-200/70">
                            {req.paymentId}
                          </span>
                        </div>
                        <p className="text-[11px] text-white font-semibold leading-snug">
                          {req.coins} Coins - {req.priceLabel} wala request Owner ne reject kar
                          diya hai.
                        </p>
                        <div className="px-2.5 py-1.5 rounded-xl bg-black/40 border border-rose-400/25 text-[11px] text-rose-200">
                          Reason: {req.rejectionReason || 'Payment verify nahi hua'}
                        </div>
                        {onContactOwnerRejected && (
                          <button
                            type="button"
                            onClick={() => {
                              playSound('click');
                              onContactOwnerRejected(req);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 hover:brightness-110 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow cursor-pointer"
                          >
                            <Crown className="w-3.5 h-3.5 text-amber-200" />
                            <span>👑 Owner Official Se DM Karo</span>
                          </button>
                        )}
                      </div>
                    );
                  }

                  if (req.status === 'APPROVED') {
                    return (
                      <div
                        key={req.id}
                        className="p-2.5 rounded-2xl bg-emerald-950/45 border border-emerald-400/35 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white">
                            {req.coins} Coins - {req.priceLabel}
                          </div>
                          <div className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Approved ✅ · Wallet me add ho gaye</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-200/70 shrink-0">
                          {req.paymentId}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-2xl bg-amber-950/40 border border-amber-400/35 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white">
                          {req.coins} Coins - {req.priceLabel}
                        </div>
                        <div className="text-[10px] text-amber-300 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>Pending for Approval ⏳</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-amber-200/70 shrink-0">
                        {req.paymentId}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-purple-300/70 pt-2 border-t border-purple-500/20 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Owner Verified Coin Top-Up</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
