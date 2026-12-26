import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Send,
  Shield,
  Eye,
  Check,
  RefreshCw,
  X,
  MessageCircle,
} from 'lucide-react';
import { ShakeMessage, ShakeSession, User } from '../types';
import {
  auth,
  buildAnonymousShakeAlias,
  endShakeSessionInFirestore,
  leaveShakeQueueInFirestore,
  refreshMyShakeQueueHeartbeatInFirestore,
  revealIdentityInShakeSessionFirestore,
  sendShakeMessageInFirestore,
  startOrJoinShakeMatchInFirestore,
  subscribeToMyShakeQueueInFirestore,
  subscribeToShakeMessagesInFirestore,
  subscribeToShakeSessionInFirestore,
} from '../lib/firebase';
import { AvatarWithFrame } from './AvatarWithFrame';
import { getUnicodeFontClass, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

export const ShakePhoneIcon: React.FC<{
  className?: string;
  animated?: boolean;
}> = ({ className = 'w-10 h-10', animated = false }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} ${animated ? 'animate-bounce' : ''}`}
    aria-hidden="true"
  >
    {/* Left vibration motion arcs */}
    <path
      d="M9.5 14C7.2 18.2 7.2 29.8 9.5 34"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeDasharray="3 3"
      className="opacity-80"
    />
    <path
      d="M5.5 17.5C3.8 20.8 3.8 27.2 5.5 30.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeDasharray="2.5 3"
      className="opacity-55"
    />
    {/* Right vibration motion arcs */}
    <path
      d="M38.5 14C40.8 18.2 40.8 29.8 38.5 34"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeDasharray="3 3"
      className="opacity-80"
    />
    <path
      d="M42.5 17.5C44.2 20.8 44.2 27.2 42.5 30.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeDasharray="2.5 3"
      className="opacity-55"
    />
    {/* Slightly tilted smartphone body */}
    <g transform="rotate(-6 24 24)">
      <rect
        x="14.5"
        y="7.5"
        width="19"
        height="33"
        rx="3.5"
        fill="#273248"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <rect x="16.8" y="11.5" width="14.4" height="23" rx="1.2" fill="#F8FAFC" />
      <line
        x1="21.5"
        y1="9.6"
        x2="26.5"
        y2="9.6"
        stroke="#CBD5E1"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="37.4" r="1.5" fill="#F8FAFC" />
    </g>
  </svg>
);

interface ShakeAndChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onOpenRealDM: (partnerUser: User) => void;
}

const ICEBREAKER_PROMPTS = [
  { id: 'ice-hi', text: 'Hi! 👋 Kaise ho?' },
  { id: 'ice-place', text: 'Kahan se ho aap?' },
  { id: 'ice-vibe', text: 'Music pasand hai ya late-night chat? 🎧' },
  { id: 'ice-up', text: 'Kya chal raha hai aajkal?' },
];

type DeviceMotionEventWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

export const ShakeAndChatModal: React.FC<ShakeAndChatModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onOpenRealDM,
}) => {
  const myUid = auth.currentUser?.uid || currentUser.uid || currentUser.id;
  const myDefaultAlias = buildAnonymousShakeAlias(myUid || 'anon');

  const [phase, setPhase] = useState<'idle' | 'searching' | 'chatting'>('idle');
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [session, setSession] = useState<ShakeSession | null>(null);
  const [messages, setMessages] = useState<ShakeMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [searchElapsedSec, setSearchElapsedSec] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [isShakeAnimating, setIsShakeAnimating] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const activeSessionIdRef = useRef(activeSessionId);
  activeSessionIdRef.current = activeSessionId;
  const lastShakeMsRef = useRef<number>(0);
  const isStartingMatchRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const triggerShakeMatch = useCallback(async () => {
    if (isStartingMatchRef.current) return;
    if (!auth.currentUser) {
      setErrorBanner('Shake and Chat use karne ke liye Google login karein.');
      return;
    }

    // Request iOS motion permission if needed on user tap
    try {
      const dmClass =
        typeof DeviceMotionEvent !== 'undefined'
          ? (DeviceMotionEvent as DeviceMotionEventWithPermission)
          : null;
      if (dmClass && typeof dmClass.requestPermission === 'function') {
        await dmClass.requestPermission().catch(() => 'denied');
      }
    } catch {
      // Non-fatal on browsers without permission gate
    }

    isStartingMatchRef.current = true;
    setErrorBanner(null);
    setIsShakeAnimating(true);
    playSound('click');

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([70, 40, 90]);
      } catch {
        // Ignore if vibration blocked
      }
    }

    // End previous active session cleanly if shaking again from chat
    const prevSessionId = activeSessionIdRef.current;
    if (prevSessionId) {
      setActiveSessionId('');
      setSession(null);
      setMessages([]);
      void endShakeSessionInFirestore(prevSessionId).catch(() => {});
    }

    setSearchElapsedSec(0);
    setPhase('searching');

    try {
      const result = await startOrJoinShakeMatchInFirestore({
        currentUser,
        authUid: auth.currentUser.uid,
      });

      if (result.mode === 'matched') {
        playSound('join');
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([120, 60, 120]);
          } catch {
            // Ignore
          }
        }
        setActiveSessionId(result.sessionId);
        setPhase('chatting');
      } else {
        setPhase('searching');
      }
    } catch (err) {
      setPhase('idle');
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Unable to start Shake and Chat right now. Try again.'
      );
    } finally {
      isStartingMatchRef.current = false;
      setTimeout(() => setIsShakeAnimating(false), 600);
    }
  }, [currentUser]);

  // Listen for physical phone shake when modal is open in idle state
  useEffect(() => {
    if (!isOpen) return;

    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      if (phaseRef.current !== 'idle') return;
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const ax = acc.x ?? 0;
      const ay = acc.y ?? 0;
      const az = acc.z ?? 0;
      const totalMagnitude = Math.sqrt(ax * ax + ay * ay + az * az);
      // Gravity is ~9.8 m/s^2; strong shake exceeds ~21 m/s^2
      if (totalMagnitude > 21.5) {
        const now = Date.now();
        if (now - lastShakeMsRef.current > 2200) {
          lastShakeMsRef.current = now;
          void triggerShakeMatch();
        }
      }
    };

    window.addEventListener('devicemotion', handleDeviceMotion);
    return () => {
      window.removeEventListener('devicemotion', handleDeviceMotion);
    };
  }, [isOpen, triggerShakeMatch]);

  // While searching: listen to own queue doc for instant match + refresh heartbeat + re-scan peers
  useEffect(() => {
    if (!isOpen || phase !== 'searching' || !myUid) return;

    let cancelled = false;
    const unsubQueue = subscribeToMyShakeQueueInFirestore(
      myUid,
      (matchedSessionId) => {
        if (cancelled) return;
        playSound('join');
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([120, 60, 120]);
          } catch {
            // Ignore
          }
        }
        setActiveSessionId(matchedSessionId);
        setPhase('chatting');
        void leaveShakeQueueInFirestore(myUid).catch(() => {});
      }
    );

    const tickTimer = setInterval(() => {
      setSearchElapsedSec((prev) => prev + 1);
    }, 1000);

    const recheckTimer = setInterval(() => {
      if (cancelled || phaseRef.current !== 'searching' || !auth.currentUser) {
        return;
      }
      void startOrJoinShakeMatchInFirestore({
        currentUser,
        authUid: auth.currentUser.uid,
      })
        .then((res) => {
          if (cancelled || phaseRef.current !== 'searching') return;
          if (res.mode === 'matched') {
            playSound('join');
            setActiveSessionId(res.sessionId);
            setPhase('chatting');
          }
        })
        .catch(() => {});
    }, 6000);

    const heartbeatTimer = setInterval(() => {
      if (!cancelled && phaseRef.current === 'searching') {
        void refreshMyShakeQueueHeartbeatInFirestore(myUid).catch(() => {});
      }
    }, 20000);

    return () => {
      cancelled = true;
      unsubQueue();
      clearInterval(tickTimer);
      clearInterval(recheckTimer);
      clearInterval(heartbeatTimer);
    };
  }, [isOpen, phase, myUid, currentUser]);

  // Subscribe to matched ShakeSession & real-time messages
  useEffect(() => {
    if (!isOpen || phase !== 'chatting' || !activeSessionId || !myUid) return;

    const unsubSession = subscribeToShakeSessionInFirestore(
      activeSessionId,
      (liveSession) => {
        setSession(liveSession);
      }
    );

    const unsubMessages = subscribeToShakeMessagesInFirestore(
      activeSessionId,
      myUid,
      (liveMsgs) => {
        setMessages(liveMsgs);
      }
    );

    return () => {
      unsubSession();
      unsubMessages();
    };
  }, [isOpen, phase, activeSessionId, myUid]);

  // Scroll to newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, session?.status, session?.revealA, session?.revealB]);

  // Clean up queue entry if modal closes while searching
  useEffect(() => {
    if (!isOpen) {
      if (phaseRef.current === 'searching' && myUid) {
        void leaveShakeQueueInFirestore(myUid).catch(() => {});
      }
    }
  }, [isOpen, myUid]);

  useEffect(() => {
    return () => {
      if (phaseRef.current === 'searching' && myUid) {
        void leaveShakeQueueInFirestore(myUid).catch(() => {});
      }
    };
  }, [myUid]);

  if (!isOpen) return null;

  const isUserA = session ? myUid === session.userAId : false;
  const mySessionAlias = session
    ? isUserA
      ? session.aliasA
      : session.aliasB
    : myDefaultAlias;
  const partnerAlias = session
    ? isUserA
      ? session.aliasB
      : session.aliasA
    : 'Mystery Stranger';

  const iHaveRevealed = session
    ? isUserA
      ? session.revealA
      : session.revealB
    : false;
  const partnerHasRevealed = session
    ? isUserA
      ? session.revealB
      : session.revealA
    : false;
  const bothRevealed = Boolean(session && session.revealA && session.revealB);
  const partnerRevealedUser: User | null =
    bothRevealed && session
      ? isUserA
        ? session.revealedUserB || null
        : session.revealedUserA || null
      : null;

  const handleCancelSearch = async () => {
    playSound('click');
    setPhase('idle');
    if (myUid) {
      await leaveShakeQueueInFirestore(myUid).catch(() => {});
    }
  };

  const handleCloseModal = async () => {
    playSound('click');
    if (phase === 'searching' && myUid) {
      await leaveShakeQueueInFirestore(myUid).catch(() => {});
      setPhase('idle');
    }
    onClose();
  };

  const handleEndChat = async () => {
    playSound('click');
    const sid = activeSessionId;
    setActiveSessionId('');
    setSession(null);
    setMessages([]);
    setPhase('idle');
    if (sid) {
      await endShakeSessionInFirestore(sid).catch(() => {});
    }
  };

  const handleSendText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || !session || session.status !== 'active' || isSending) return;

    setIsSending(true);
    setInputText('');
    playSound('message');

    try {
      await sendShakeMessageInFirestore({
        sessionId: session.id,
        participants: session.participants,
        senderUid: myUid,
        senderAlias: mySessionAlias,
        text: trimmed,
      });
    } catch (err) {
      setInputText(trimmed);
      setErrorBanner(
        err instanceof Error ? err.message : 'Message send nahi ho paya.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleRevealIdentity = async () => {
    if (!session || session.status !== 'active' || iHaveRevealed || isRevealing) {
      return;
    }
    setIsRevealing(true);
    playSound('click');
    try {
      await revealIdentityInShakeSessionFirestore({
        session,
        currentUser,
        authUid: myUid,
      });
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reveal profile.'
      );
    } finally {
      setIsRevealing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0416] flex flex-col select-none">
      {/* Top Header */}
      <div className="px-4 py-3 bg-[#150826] border-b border-purple-500/20 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleCloseModal}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white active:scale-95 transition cursor-pointer shrink-0"
            aria-label="Back to Direct Messages"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {phase === 'chatting' && session ? (
            <div className="flex items-center gap-2.5 min-w-0">
              {bothRevealed && partnerRevealedUser ? (
                <AvatarWithFrame user={partnerRevealedUser} size="sm" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#24133d] border border-purple-400/30 flex items-center justify-center text-purple-200 shrink-0">
                  <Shield className="w-4 h-4 text-emerald-400" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {bothRevealed && partnerRevealedUser
                    ? renderUnicodeText(partnerRevealedUser.name)
                    : partnerAlias}
                </div>
                <div className="text-[11px] text-purple-300/75 truncate">
                  {session.status === 'ended'
                    ? 'Session ended'
                    : bothRevealed
                      ? 'Identity revealed · Mutual match'
                      : 'Anonymous · Identity hidden'}
                </div>
              </div>
            </div>
          ) : (
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                Shake and Chat
              </h2>
              <p className="text-[11px] text-purple-300/75 truncate">
                Anonymous &amp; secure live discovery
              </p>
            </div>
          )}
        </div>

        {/* Right Header Actions when chatting */}
        {phase === 'chatting' && session && (
          <div className="flex items-center gap-2 shrink-0">
            {bothRevealed && partnerRevealedUser ? (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onOpenRealDM(partnerRevealedUser);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Open DM</span>
              </button>
            ) : session.status === 'active' ? (
              <button
                type="button"
                disabled={iHaveRevealed || isRevealing}
                onClick={handleRevealIdentity}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  iHaveRevealed
                    ? 'bg-white/10 text-purple-200 cursor-default'
                    : partnerHasRevealed
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm active:scale-95'
                      : 'bg-purple-600 hover:bg-purple-500 text-white active:scale-95'
                }`}
              >
                {iHaveRevealed ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Reveal Sent</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {partnerHasRevealed ? 'Accept Reveal' : 'Reveal Profile'}
                    </span>
                  </>
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={
                session.status === 'ended' ? triggerShakeMatch : handleEndChat
              }
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-purple-100 text-xs font-semibold flex items-center gap-1 active:scale-95 transition cursor-pointer"
              title={session.status === 'ended' ? 'Shake Again' : 'Leave Chat'}
            >
              {session.status === 'ended' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>New</span>
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>Leave</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Optional Error Banner */}
      {errorBanner && (
        <div className="px-4 py-2 bg-rose-950/80 border-b border-rose-500/30 flex items-center justify-between gap-2 text-xs text-rose-200">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-300 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Phase 1: IDLE — Ready to Shake */}
      {phase === 'idle' && (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
          <div
            onClick={triggerShakeMatch}
            className={`relative w-36 h-36 rounded-full bg-[#1a0b2e] border border-purple-500/30 flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${
              isShakeAnimating ? 'scale-105' : ''
            }`}
          >
            <div className="absolute inset-2 rounded-full border border-dashed border-purple-400/25" />
            <ShakePhoneIcon
              className="w-20 h-20 text-purple-200"
              animated={isShakeAnimating}
            />
          </div>

          <h3 className="mt-6 text-xl font-black text-white tracking-tight">
            Shake Your Phone to Match
          </h3>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-purple-200/75">
            Chat anonymously and securely to discover interesting people shaking
            at the same time. Your real profile stays private.
          </p>

          <div className="mt-4 text-xs text-purple-300/80">
            <span>Your anonymous alias: </span>
            <span className="font-bold text-white">{myDefaultAlias}</span>
          </div>

          <button
            type="button"
            onClick={triggerShakeMatch}
            className="mt-7 px-7 py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-sm font-bold shadow-lg active:scale-95 transition flex items-center gap-2 cursor-pointer"
          >
            <ShakePhoneIcon className="w-5 h-5 text-white" />
            <span>Shake Now</span>
          </button>

          <p className="mt-5 text-[11px] text-purple-300/55 max-w-xs">
            Physical phone shake works on mobile sensors, or tap Shake Now
            anytime.
          </p>
        </div>
      )}

      {/* Phase 2: SEARCHING — Radar Matchmaking */}
      {phase === 'searching' && (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <span className="absolute inset-0 rounded-full border border-pink-500/30 animate-ping" />
            <span className="absolute inset-4 rounded-full border border-purple-400/35 animate-pulse" />
            <div className="relative w-28 h-28 rounded-full bg-[#1f0d38] border border-pink-500/40 flex items-center justify-center shadow-lg">
              <ShakePhoneIcon className="w-16 h-16 text-pink-200" animated />
            </div>
          </div>

          <h3 className="mt-6 text-lg font-black text-white">
            Searching for shakers...
          </h3>
          <p className="mt-1.5 max-w-xs text-xs text-purple-200/75 leading-relaxed">
            Matching you live with another person shaking right now (
            {searchElapsedSec}s)
          </p>
          <p className="mt-2 text-[11px] text-purple-300/65">
            Joining as <span className="font-semibold text-white">{myDefaultAlias}</span>
          </p>

          <button
            type="button"
            onClick={handleCancelSearch}
            className="mt-7 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-purple-100 text-xs font-semibold active:scale-95 transition cursor-pointer"
          >
            Cancel Search
          </button>
        </div>
      )}

      {/* Phase 3: CHATTING — Anonymous & Secure 1-to-1 Session */}
      {phase === 'chatting' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Security & Mutual Reveal Notice */}
          <div className="px-4 py-2 bg-[#140824] border-b border-purple-500/15 text-[11px] text-purple-200/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                {bothRevealed && partnerRevealedUser
                  ? `Both profiles unlocked! You can now chat in Direct Messages.`
                  : partnerHasRevealed && !iHaveRevealed
                    ? `${partnerAlias} wants to reveal profiles — tap Accept Reveal above.`
                    : `You appear as ${mySessionAlias}. Real DP stays hidden until both reveal.`}
              </span>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
            {messages.length === 0 && session?.status === 'active' && (
              <div className="py-6 text-center space-y-4">
                <p className="text-xs text-purple-300/75">
                  Matched with <span className="font-bold text-white">{partnerAlias}</span>! Break the ice:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-sm mx-auto">
                  {ICEBREAKER_PROMPTS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => handleSendText(chip.text)}
                      className="px-3 py-1.5 rounded-lg bg-[#1d0e33] hover:bg-[#281447] border border-purple-500/25 text-xs text-purple-100 active:scale-95 transition cursor-pointer"
                    >
                      {chip.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => {
              const isMe = msg.senderId === myUid;
              const msgTime = new Date(msg.createdAtMs).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words select-text ${
                      isMe
                        ? 'bg-pink-600 text-white rounded-br-sm'
                        : 'bg-[#1e1035] border border-purple-500/25 text-purple-50 rounded-bl-sm'
                    } ${getUnicodeFontClass(msg.text)}`}
                  >
                    <div>{renderUnicodeText(msg.text)}</div>
                    <div
                      className={`text-[9px] mt-1 text-right ${
                        isMe ? 'text-pink-100/75' : 'text-purple-300/60'
                      }`}
                    >
                      {msgTime}
                    </div>
                  </div>
                </div>
              );
            })}

            {session?.status === 'ended' && (
              <div className="my-4 p-4 rounded-xl bg-[#190c2e] border border-purple-500/25 text-center space-y-3">
                <p className="text-xs text-purple-200">
                  This anonymous chat has ended.
                </p>
                <button
                  type="button"
                  onClick={triggerShakeMatch}
                  className="px-5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shake Again</span>
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendText(inputText);
            }}
            className="p-3 bg-[#150826] border-t border-purple-500/20 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              maxLength={500}
              disabled={!session || session.status !== 'active'}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                session?.status === 'ended'
                  ? 'Chat ended — tap Shake Again'
                  : `Message ${
                      bothRevealed && partnerRevealedUser
                        ? partnerRevealedUser.name
                        : partnerAlias
                    }...`
              }
              className={`${getUnicodeFontClass(
                inputText
              )} flex-1 px-3.5 py-2.5 rounded-xl bg-[#0d041a] border border-purple-500/30 text-white text-xs focus:outline-none focus:border-pink-500 disabled:opacity-50 select-text`}
            />
            <button
              type="submit"
              disabled={
                !inputText.trim() ||
                !session ||
                session.status !== 'active' ||
                isSending
              }
              className="w-10 h-10 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-white flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0"
              aria-label="Send anonymous message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
