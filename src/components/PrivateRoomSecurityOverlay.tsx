import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EyeOff, ShieldAlert } from 'lucide-react';
import { playSound } from '../lib/sounds';
import {
  detectScreenshotKeyboardTrigger,
  PRIVATE_SECURITY_TRIGGER_EVENT,
  type PrivateCaptureTriggerDetail,
  type PrivateCaptureTriggerType,
} from '../lib/privateRoomSecurity';

interface PrivateRoomSecurityOverlayProps {
  isPrivateRoom: boolean;
  roomId: string;
  viewerNumericId?: string;
  viewerName?: string;
  onSecurityWarning?: (message: string) => void;
}

const NATIVE_SCREENSHOT_EVENTS = [
  'screenshotTaken',
  'userDidTakeScreenshot',
  'UIApplicationUserDidTakeScreenshotNotification',
  'androidScreenshotDetected',
  'screenCaptureChanged',
] as const;

export const PrivateRoomSecurityOverlay: React.FC<PrivateRoomSecurityOverlayProps> = ({
  isPrivateRoom,
  onSecurityWarning,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [isObfuscated, setIsObfuscated] = useState(false);
  const [obfuscationTitle, setObfuscationTitle] = useState('Private Stage Protected');
  const [obfuscationReason, setObfuscationReason] = useState(
    'Stage content is hidden while inactive or during capture attempts.'
  );
  const [captureWarningText, setCaptureWarningText] = useState<string | null>(null);

  const obfuscateCooldownTimerRef = useRef<number | null>(null);
  const warningBannerTimerRef = useRef<number | null>(null);
  const lastBlurredAtMsRef = useRef<number | null>(null);
  const onSecurityWarningRef = useRef(onSecurityWarning);
  onSecurityWarningRef.current = onSecurityWarning;

  const clearTimers = useCallback(() => {
    if (obfuscateCooldownTimerRef.current !== null) {
      window.clearTimeout(obfuscateCooldownTimerRef.current);
      obfuscateCooldownTimerRef.current = null;
    }
    if (warningBannerTimerRef.current !== null) {
      window.clearTimeout(warningBannerTimerRef.current);
      warningBannerTimerRef.current = null;
    }
  }, []);

  const triggerObfuscationSequence = useCallback(
    (
      triggerType: PrivateCaptureTriggerType,
      reason: string,
      options?: { autoClearMs?: number; silentSound?: boolean }
    ) => {
      const autoClearMs = options?.autoClearMs ?? 2800;
      const titleMap: Record<PrivateCaptureTriggerType, string> = {
        'keyboard-shortcut': 'Screenshot Trigger Blocked',
        'system-share': 'System Share Detected',
        'screen-capture': 'Screen Capture Blocked',
        'multi-touch-gesture': 'Capture Gesture Detected',
        'native-screenshot': 'Screenshot Detected',
        'app-switch-blur': 'Private Stage Veiled',
        'clipboard-copy': 'Copy Action Blocked',
      };

      setObfuscationTitle(titleMap[triggerType]);
      setObfuscationReason(reason);
      setIsObfuscated(true);
      setCaptureWarningText(reason);
      onSecurityWarningRef.current?.(reason);

      if (!options?.silentSound) {
        try {
          playSound('capture');
        } catch {
          // Audio context may be locked before interaction
        }
      }

      if (obfuscateCooldownTimerRef.current !== null) {
        window.clearTimeout(obfuscateCooldownTimerRef.current);
      }
      obfuscateCooldownTimerRef.current = window.setTimeout(() => {
        if (!document.hidden && document.hasFocus()) {
          setIsObfuscated(false);
        }
      }, autoClearMs);

      if (warningBannerTimerRef.current !== null) {
        window.clearTimeout(warningBannerTimerRef.current);
      }
      warningBannerTimerRef.current = window.setTimeout(() => {
        setCaptureWarningText(null);
      }, 3600);
    },
    []
  );

  useEffect(() => {
    if (!isPrivateRoom) {
      clearTimers();
      setIsObfuscated(false);
      setCaptureWarningText(null);
      lastBlurredAtMsRef.current = null;
      return;
    }

    // 1. Keyboard Screenshot & Print / Screen-Record Shortcut Listeners (keydown + keyup for PrintScreen)
    const handleKeyboardEvent = (event: KeyboardEvent) => {
      const result = detectScreenshotKeyboardTrigger(event);
      if (!result.triggered) return;
      if (result.shouldPreventDefault) {
        event.preventDefault();
      }
      triggerObfuscationSequence('keyboard-shortcut', result.reason);
    };

    // 2. Mobile 3+ Finger Screenshot Gesture Detector (common on Android OEM skins)
    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches && event.touches.length >= 3) {
        triggerObfuscationSequence(
          'multi-touch-gesture',
          'Multi-finger screenshot gesture detected — Private stage temporarily obfuscated.',
          { autoClearMs: 2400 }
        );
      }
    };

    // 3. Clipboard Copy & Cut Prevention outside text inputs
    const handleCopyOrCut = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      event.preventDefault();
      triggerObfuscationSequence(
        'clipboard-copy',
        'Private Mode: Copying stage content is disabled.'
      );
    };

    // 4. Custom Security Event Listener (for Share sheets & native hooks)
    const handleCustomTrigger = (event: Event) => {
      const customEvent = event as CustomEvent<PrivateCaptureTriggerDetail>;
      const detail = customEvent.detail;
      if (!detail) return;
      triggerObfuscationSequence(detail.type, detail.reason);
    };

    // 5. Native iOS / Android Screenshot Notification Events
    const handleNativeScreenshot = () => {
      triggerObfuscationSequence(
        'native-screenshot',
        'Device screenshot detected — Private Mode stage has been obfuscated.'
      );
    };

    // 6. Focus / App-Switcher / OS Share Overlay Veil & Rapid Return Detection
    const handleBlurOrHide = () => {
      lastBlurredAtMsRef.current = Date.now();
      setObfuscationTitle('Private Stage Veiled');
      setObfuscationReason(
        'Stage content is hidden while switching apps, opening share sheets, or capturing the screen.'
      );
      setIsObfuscated(true);
    };

    const handleFocusOrShow = () => {
      if (document.hidden) return;
      const blurredAt = lastBlurredAtMsRef.current;
      lastBlurredAtMsRef.current = null;
      if (blurredAt !== null && Date.now() - blurredAt < 2600) {
        // Brief OS interruption (typical of mobile screenshot preview or system share sheet)
        triggerObfuscationSequence(
          'app-switch-blur',
          'System overlay or capture interruption detected — stage stayed veiled for privacy.',
          { autoClearMs: 1800, silentSound: true }
        );
      } else {
        setIsObfuscated(false);
      }
    };

    // 7. Intercept navigator.share (system-level Web Share API on iOS/Android/macOS/Windows)
    let restoreNavigatorShare: (() => void) | null = null;
    try {
      const nav = navigator as Navigator & { share?: (data?: ShareData) => Promise<void> };
      if (typeof nav.share === 'function') {
        const originalShare = nav.share.bind(nav);
        const descriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'share') ||
          Object.getOwnPropertyDescriptor(nav, 'share');
        const wrappedShare = async (data?: ShareData) => {
          triggerObfuscationSequence(
            'system-share',
            'System share attempt detected in Private Mode — stage obfuscated.',
            { autoClearMs: 2600 }
          );
          return originalShare(data);
        };
        if (!descriptor || descriptor.configurable || descriptor.writable) {
          Object.defineProperty(nav, 'share', {
            configurable: true,
            writable: true,
            value: wrappedShare,
          });
          restoreNavigatorShare = () => {
            try {
              if (Object.getOwnPropertyDescriptor(nav, 'share')?.value === wrappedShare) {
                delete (nav as unknown as Record<string, unknown>).share;
              }
            } catch {
              // Ignore property restore failures
            }
          };
        }
      }
    } catch {
      // Ignore locked navigator properties
    }

    // 8. Intercept navigator.mediaDevices.getDisplayMedia (browser screen share / recording)
    let restoreDisplayMedia: (() => void) | null = null;
    try {
      const mediaDevices = navigator.mediaDevices as
        | (MediaDevices & {
            getDisplayMedia?: (constraints?: DisplayMediaStreamOptions) => Promise<MediaStream>;
          })
        | undefined;
      if (mediaDevices && typeof mediaDevices.getDisplayMedia === 'function') {
        const originalDisplayMedia = mediaDevices.getDisplayMedia.bind(mediaDevices);
        const wrappedDisplayMedia = async (constraints?: DisplayMediaStreamOptions) => {
          triggerObfuscationSequence(
            'screen-capture',
            'Screen sharing or recording triggered in Private Mode — stage obfuscated.',
            { autoClearMs: 3200 }
          );
          return originalDisplayMedia(constraints);
        };
        Object.defineProperty(mediaDevices, 'getDisplayMedia', {
          configurable: true,
          writable: true,
          value: wrappedDisplayMedia,
        });
        restoreDisplayMedia = () => {
          try {
            if (
              Object.getOwnPropertyDescriptor(mediaDevices, 'getDisplayMedia')?.value ===
              wrappedDisplayMedia
            ) {
              delete (mediaDevices as unknown as Record<string, unknown>).getDisplayMedia;
            }
          } catch {
            // Ignore property restore failures
          }
        };
      }
    } catch {
      // Ignore locked mediaDevices properties
    }

    // 9. Native Capacitor App Background / Resumed State Listener (Android/iOS)
    let capacitorStateHandle: { remove: () => Promise<void> } | null = null;
    let isMounted = true;
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isMounted) return;
        if (!isActive) {
          handleBlurOrHide();
        } else {
          handleFocusOrShow();
        }
      })
        .then((handle) => {
          if (isMounted) {
            capacitorStateHandle = handle;
          } else {
            void handle.remove();
          }
        })
        .catch(() => {});
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleBlurOrHide();
      } else {
        handleFocusOrShow();
      }
    };

    window.addEventListener('keydown', handleKeyboardEvent, true);
    window.addEventListener('keyup', handleKeyboardEvent, true);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    window.addEventListener(PRIVATE_SECURITY_TRIGGER_EVENT, handleCustomTrigger);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlurOrHide);
    window.addEventListener('focus', handleFocusOrShow);
    window.addEventListener('pagehide', handleBlurOrHide);

    for (const eventName of NATIVE_SCREENSHOT_EVENTS) {
      window.addEventListener(eventName, handleNativeScreenshot);
      document.addEventListener(eventName, handleNativeScreenshot);
    }

    return () => {
      isMounted = false;
      clearTimers();
      window.removeEventListener('keydown', handleKeyboardEvent, true);
      window.removeEventListener('keyup', handleKeyboardEvent, true);
      window.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      window.removeEventListener(PRIVATE_SECURITY_TRIGGER_EVENT, handleCustomTrigger);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlurOrHide);
      window.removeEventListener('focus', handleFocusOrShow);
      window.removeEventListener('pagehide', handleBlurOrHide);
      for (const eventName of NATIVE_SCREENSHOT_EVENTS) {
        window.removeEventListener(eventName, handleNativeScreenshot);
        document.removeEventListener(eventName, handleNativeScreenshot);
      }
      restoreNavigatorShare?.();
      restoreDisplayMedia?.();
      if (capacitorStateHandle) {
        void capacitorStateHandle.remove().catch(() => {});
      }
    };
  }, [clearTimers, isPrivateRoom, triggerObfuscationSequence]);

  if (!isPrivateRoom) return null;

  return (
    <>

      {/* Immediate Privacy Obfuscation Sequence Overlay when capture / share / app-switch trigger fires */}
      <AnimatePresence>
        {isObfuscated && (
          <motion.div
            key="private-obfuscation-veil"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.08 : 0.14 }}
            role="alertdialog"
            aria-modal="false"
            aria-live="assertive"
            aria-label={obfuscationTitle}
            className="absolute inset-0 z-[48] select-none bg-[#090113]/88 backdrop-blur-xl flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center mb-3.5 shadow-[0_12px_32px_rgba(244,63,94,0.28)]">
              <EyeOff className="w-6 h-6 text-rose-200" />
            </div>
            <p className="text-base font-semibold text-white tracking-wide">
              {obfuscationTitle}
            </p>
            <p className="text-xs text-rose-100/80 mt-1.5 max-w-[280px] leading-relaxed">
              {obfuscationReason}
            </p>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                clearTimers();
                setIsObfuscated(false);
              }}
              className="mt-5 min-h-[40px] px-5 rounded-xl bg-white/12 hover:bg-white/20 active:scale-95 border border-rose-300/30 text-xs font-semibold text-white transition-all cursor-pointer"
            >
              Resume Stage
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Immediate In-App Security Warning Banner on Trigger Detection */}
      <AnimatePresence>
        {captureWarningText && (
          <motion.div
            key="private-capture-alert"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            role="alert"
            aria-live="assertive"
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[95] w-[90%] max-w-xs px-3.5 py-2.5 rounded-xl bg-[#1b0824]/95 border border-rose-400/55 text-rose-100 text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center gap-2.5 pointer-events-none"
          >
            <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="leading-snug">{captureWarningText}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );
};
