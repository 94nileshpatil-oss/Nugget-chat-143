import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, X, ShieldAlert, Sparkles, Volume2, CheckCircle2 } from 'lucide-react';
import { playSound } from '../lib/sounds';

interface MicrophonePermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPermissionGranted: () => void;
  onJoinMuted?: () => void;
  targetSeatId?: number | null;
}

export const MicrophonePermissionModal: React.FC<MicrophonePermissionModalProps> = ({
  isOpen,
  onClose,
  onPermissionGranted,
  onJoinMuted,
  targetSeatId,
}) => {
  const [isRequesting, setIsRequesting] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRequestMicrophone = async () => {
    playSound('click');
    setIsRequesting(true);
    setErrorNotice(null);

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: { ideal: true },
              noiseSuppression: { ideal: true },
              autoGainControl: { ideal: true },
              sampleRate: { ideal: 48000 },
              sampleSize: { ideal: 16 },
              channelCount: { ideal: 1 },
            },
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        }
        // Release probe tracks; persistent roomAudioEngine acquires live stream immediately
        stream.getTracks().forEach((track) => track.stop());
      } else {
        setIsRequesting(false);
        setErrorNotice('Microphone hardware or browser permission API is not available.');
        return;
      }
      setIsRequesting(false);
      playSound('win');
      onPermissionGranted();
    } catch (err: unknown) {
      setIsRequesting(false);
      const error = err as Error;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setErrorNotice('Microphone permission was denied. Please allow microphone access in your browser settings to speak.');
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        setErrorNotice('No microphone was found on this device. You can still join in Listen-Only mode.');
      } else {
        setErrorNotice('Could not start microphone. Please check browser mic permissions or join muted.');
      }
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#240c3d] via-[#150527] to-[#090113] border border-pink-500/30 p-5 shadow-2xl flex flex-col items-center text-center relative"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Glowing Animated Mic Icon */}
          <div className="relative mb-3 mt-1">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-pink-600 to-purple-600 p-0.5 shadow-[0_0_24px_rgba(236,72,153,0.6)] flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-[#160527] flex items-center justify-center text-pink-400">
                <Mic className="w-8 h-8 animate-pulse" />
              </div>
            </div>
            {/* Equalizer waves */}
            <span className="absolute -inset-2 rounded-full border border-pink-500/40 animate-ping pointer-events-none" />
          </div>

          {/* Title */}
          <h3 className="text-base font-black text-white flex items-center gap-1.5">
            <span>Microphone Access Needed</span>
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
          </h3>

          <p className="text-xs text-purple-200/80 mt-1 leading-relaxed max-w-[280px]">
            {targetSeatId
              ? `You are taking Audio Seat #${targetSeatId}. Enable microphone so other listeners can hear your voice in real time.`
              : 'Enable your microphone to participate and talk live with others in this voice room.'}
          </p>

          {/* Feature Badges */}
          <div className="w-full my-3.5 p-3 rounded-2xl bg-black/40 border border-purple-500/25 space-y-2 text-left">
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <Volume2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <span>Crystal clear real-time voice streaming</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Instant 1-tap mute & unmute controls</span>
            </div>
          </div>

          {/* Error Notice */}
          {errorNotice && (
            <div className="w-full mb-3 p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/50 flex items-start gap-2 text-left text-xs text-rose-200">
              <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{errorNotice}</span>
            </div>
          )}

          {/* Grant Permission Button */}
          <button
            onClick={handleRequestMicrophone}
            disabled={isRequesting}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-pink-500/30 active:scale-98 transition-all cursor-pointer"
          >
            {isRequesting ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <Mic className="w-4 h-4 text-white" />
            )}
            <span>{isRequesting ? 'Requesting Access...' : 'Allow Microphone Access'}</span>
          </button>

          {/* Secondary Listen Only / Muted button */}
          <button
            onClick={() => {
              playSound('click');
              if (onJoinMuted) {
                onJoinMuted();
              } else {
                onClose();
              }
            }}
            className="mt-2 text-xs text-purple-300/70 hover:text-white transition-colors py-1 cursor-pointer"
          >
            Join in Listen-Only Mode (Muted)
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
