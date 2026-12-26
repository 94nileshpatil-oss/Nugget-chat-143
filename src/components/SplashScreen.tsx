import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { playSound } from '../lib/sounds';

interface SplashScreenProps {
  onFinish: () => void;
  autoDismissMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  autoDismissMs = 3000,
}) => {
  const [dotsIndex, setDotsIndex] = useState(0);

  // Auto-advance loading dots
  useEffect(() => {
    const dotInterval = setInterval(() => {
      setDotsIndex((prev) => (prev + 1) % 4);
    }, 450);
    return () => clearInterval(dotInterval);
  }, []);

  // Auto-dismiss after duration
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, autoDismissMs);
    return () => clearTimeout(timer);
  }, [autoDismissMs, onFinish]);

  const handleSkip = () => {
    playSound('click');
    onFinish();
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07010f] overflow-hidden select-none"
      onClick={handleSkip}
    >
      {/* 9:16 Portrait Canvas Container */}
      <div className="relative w-full h-full max-w-[440px] max-h-[860px] aspect-[9/16] flex flex-col items-center justify-between overflow-hidden shadow-2xl">
        {/* Background Image: High-res 9:16 Golden Mascot & Chat Bubble Artwork */}
        <img
          src="/assets/splash_nugget_chatroom.jpg"
          alt="Nugget Chatroom Mascot Splash"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* Ambient Pulsing Dark Purple Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0114]/90 via-transparent to-[#0a0114]/70 pointer-events-none" />

        {/* Dynamic Concentric Sound Waves (Emanating from center mascot) */}
        <div className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] pointer-events-none flex items-center justify-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0.6 }}
            animate={{ scale: 1.25, opacity: 0 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border border-pink-400/40 shadow-[0_0_20px_rgba(236,72,153,0.3)]"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0.8 }}
            animate={{ scale: 1.4, opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: 0.7 }}
            className="absolute inset-0 rounded-full border border-amber-300/40 shadow-[0_0_25px_rgba(251,191,36,0.3)]"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0.7 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut', delay: 1.4 }}
            className="absolute inset-0 rounded-full border border-purple-400/30"
          />
        </div>

        {/* Floating Glowing Sparkle Particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[
            { top: '15%', left: '20%', size: 14, delay: 0 },
            { top: '22%', right: '18%', size: 18, delay: 0.4 },
            { top: '38%', left: '12%', size: 12, delay: 0.8 },
            { top: '42%', right: '10%', size: 16, delay: 1.2 },
            { top: '65%', left: '15%', size: 14, delay: 0.6 },
            { top: '70%', right: '22%', size: 20, delay: 1.0 },
            { top: '28%', left: '78%', size: 10, delay: 0.2 },
          ].map((spark, i) => (
            <motion.div
              key={`spark-${i}`}
              style={{
                top: spark.top,
                left: spark.left,
                right: spark.right,
              }}
              initial={{ scale: 0.6, opacity: 0.2 }}
              animate={{
                scale: [0.6, 1.3, 0.6],
                opacity: [0.2, 1, 0.2],
                rotate: [0, 45, 90],
              }}
              transition={{
                duration: 2.0,
                repeat: Infinity,
                delay: spark.delay,
                ease: 'easeInOut',
              }}
              className="absolute text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]"
            >
              <Sparkles style={{ width: spark.size, height: spark.size }} />
            </motion.div>
          ))}
        </div>

        {/* Top Header Area: Subtle Skip Button */}
        <div className="relative z-10 w-full pt-6 px-5 flex items-center justify-end">
          <button
            onClick={handleSkip}
            className="px-3 py-1 rounded-full bg-black/40 hover:bg-black/60 border border-white/20 text-purple-200 hover:text-white text-[11px] font-bold backdrop-blur-md flex items-center gap-1 active:scale-95 transition-all shadow-md cursor-pointer"
          >
            <span>Skip</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Bottom Area: Dynamic Glowing Loading Dots + Tap Hint */}
        <div className="relative z-10 w-full pb-8 flex flex-col items-center">
          {/* 4 Animated Glowing Golden Dots */}
          <div className="flex items-center gap-2.5 py-2">
            {[0, 1, 2, 3].map((idx) => {
              const isActive = dotsIndex === idx;
              return (
                <motion.span
                  key={`dot-${idx}`}
                  animate={{
                    scale: isActive ? 1.45 : 0.9,
                    opacity: isActive ? 1 : 0.4,
                  }}
                  transition={{ duration: 0.3 }}
                  className={`rounded-full transition-all ${
                    isActive
                      ? 'w-2.5 h-2.5 bg-gradient-to-r from-yellow-300 via-amber-400 to-amber-500 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                      : 'w-2 h-2 bg-amber-200/50'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-[10px] text-purple-300/60 font-semibold tracking-wider uppercase mt-1 animate-pulse">
            Connecting to Live 8-Seat Rooms...
          </span>
        </div>
      </div>
    </motion.div>
  );
};
