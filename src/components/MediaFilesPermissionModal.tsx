import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderOpen,
  Music,
  X,
  ShieldAlert,
  CheckCircle2,
  Settings,
} from 'lucide-react';
import {
  LocalMusicTrack,
  grantBrowserMediaPermission,
  hasReadMediaAudioPermission,
  importDeviceMusicFiles,
  isAndroidNativeMediaBridgeAvailable,
  openAppMediaPermissionSettings,
  refreshAllDeviceSongs,
  requestReadMediaAudioPermission,
  scanEntireStorageOnce,
} from '../lib/deviceMusicStore';
import { playSound } from '../lib/sounds';

interface MediaFilesPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDecline?: () => void;
  onPermissionGranted: (songs: LocalMusicTrack[]) => void;
}

export const MediaFilesPermissionModal: React.FC<MediaFilesPermissionModalProps> = ({
  isOpen,
  onClose,
  onDecline,
  onPermissionGranted,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onPermissionGrantedRef = useRef(onPermissionGranted);
  onPermissionGrantedRef.current = onPermissionGranted;
  const [isRequesting, setIsRequesting] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [showOpenSettings, setShowOpenSettings] = useState(false);

  const isNativeAndroid = isAndroidNativeMediaBridgeAvailable();

  useEffect(() => {
    if (!isOpen) {
      setIsRequesting(false);
      setErrorNotice(null);
      setShowOpenSettings(false);
      return;
    }

    const completeIfPermitted = async () => {
      if (!hasReadMediaAudioPermission()) return;
      setIsRequesting(true);
      try {
        const songs = await refreshAllDeviceSongs();
        playSound('win');
        onPermissionGrantedRef.current(songs);
      } finally {
        setIsRequesting(false);
      }
    };

    const handlePermissionResult = async (ev: Event) => {
      const customEv = ev as CustomEvent<{ granted?: boolean }>;
      const granted = Boolean(customEv?.detail?.granted) || hasReadMediaAudioPermission();
      if (granted) {
        await completeIfPermitted();
      } else {
        setIsRequesting(false);
        setErrorNotice(
          'Files and Media permission is required to load your phone audio playlist.'
        );
        const rationale =
          typeof window !== 'undefined' &&
          window.AndroidMediaStore?.shouldShowPermissionRationale
            ? window.AndroidMediaStore.shouldShowPermissionRationale()
            : true;
        if (!rationale) {
          setShowOpenSettings(true);
        }
      }
    };

    const handleResumeCheck = () => {
      if (document.visibilityState === 'visible' && hasReadMediaAudioPermission()) {
        void completeIfPermitted();
      }
    };

    window.addEventListener('android-audio-permission-result', handlePermissionResult);
    document.addEventListener('visibilitychange', handleResumeCheck);
    window.addEventListener('focus', handleResumeCheck);

    return () => {
      window.removeEventListener('android-audio-permission-result', handlePermissionResult);
      document.removeEventListener('visibilitychange', handleResumeCheck);
      window.removeEventListener('focus', handleResumeCheck);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAllowClick = async () => {
    playSound('click');
    setIsRequesting(true);
    setErrorNotice(null);

    if (isNativeAndroid) {
      if (hasReadMediaAudioPermission()) {
        const songs = await refreshAllDeviceSongs();
        setIsRequesting(false);
        playSound('win');
        onPermissionGranted(songs);
        return;
      }

      const grantedImmediately = requestReadMediaAudioPermission();
      if (grantedImmediately) {
        const songs = await refreshAllDeviceSongs();
        setIsRequesting(false);
        playSound('win');
        onPermissionGranted(songs);
      }
      // Otherwise wait for 'android-audio-permission-result' event from Android dialog
      return;
    }

    // Browser path (when running outside Android APK)
    const canUseTopDirPicker =
      typeof window !== 'undefined' &&
      typeof window.showDirectoryPicker === 'function' &&
      window.self === window.top;

    if (canUseTopDirPicker) {
      try {
        const result = await scanEntireStorageOnce();
        if (result.usedDirectoryPicker) {
          grantBrowserMediaPermission();
          const songs =
            result.songs.length > 0 ? result.songs : await refreshAllDeviceSongs();
          setIsRequesting(false);
          playSound('win');
          onPermissionGranted(songs);
          return;
        }
      } catch {
        // User cancelled or picker blocked; fall through to notice/file input
      }
      setIsRequesting(false);
      setErrorNotice(
        'Folder access was not granted. Tap Allow again or choose audio files directly.'
      );
      return;
    }

    // Mobile browser / embedded WebView fallback without native bridge:
    // Open native audio file picker synchronously so real phone songs import & save into IndexedDB permanently
    setIsRequesting(false);
    if (fileInputRef.current) {
      fileInputRef.current.click();
      return;
    }

    grantBrowserMediaPermission();
    const songs = await refreshAllDeviceSongs();
    playSound('win');
    onPermissionGranted(songs);
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsRequesting(true);
    setErrorNotice(null);
    try {
      grantBrowserMediaPermission();
      await importDeviceMusicFiles(files);
      const songs = await refreshAllDeviceSongs();
      playSound('win');
      onPermissionGranted(songs);
    } finally {
      setIsRequesting(false);
      e.target.value = '';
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
          className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#240c3d] via-[#150527] to-[#090113] border border-amber-400/35 p-5 shadow-2xl flex flex-col items-center text-center relative"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/flac,audio/ogg,audio/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Close permission popup"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Glowing Folder + Music Icon */}
          <div className="relative mb-3 mt-1">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-pink-600 p-0.5 shadow-[0_0_24px_rgba(251,191,36,0.45)] flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-[#160527] flex items-center justify-center text-amber-300">
                <FolderOpen className="w-8 h-8" />
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-pink-600 border-2 border-[#160527] flex items-center justify-center text-white">
              <Music className="w-3 h-3" />
            </span>
          </div>

          {/* Title */}
          <h3 className="text-base font-black text-white">
            Allow Files and Media
          </h3>

          <p className="text-xs text-purple-200/80 mt-1.5 leading-relaxed max-w-[280px]">
            Allow Nugget Chat to access music and audio files on your phone so all your songs appear automatically.
          </p>

          {/* Feature Points */}
          <div className="w-full my-3.5 p-3 rounded-2xl bg-black/40 border border-purple-500/25 space-y-2 text-left">
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <Music className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>Automatically loads all phone MP3 &amp; audio tracks</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>One-time access — opens playlist directly next time</span>
            </div>
          </div>

          {/* Error Notice */}
          {errorNotice && (
            <div className="w-full mb-3 p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/50 flex items-start gap-2 text-left text-xs text-rose-200">
              <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{errorNotice}</span>
            </div>
          )}

          {/* Primary Allow Button */}
          <button
            type="button"
            onClick={handleAllowClick}
            disabled={isRequesting}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 active:scale-98 transition-all cursor-pointer disabled:opacity-60"
          >
            {isRequesting ? (
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            ) : (
              <FolderOpen className="w-4 h-4 text-black" />
            )}
            <span>{isRequesting ? 'Checking Access...' : 'Allow'}</span>
          </button>

          {/* If permanently denied on Android, let user open App Settings */}
          {showOpenSettings && isNativeAndroid && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                openAppMediaPermissionSettings();
              }}
              className="mt-2 w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Open App Settings</span>
            </button>
          )}

          {/* Browser fallback to directly select local audio files */}
          {!isNativeAndroid && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                fileInputRef.current?.click();
              }}
              disabled={isRequesting}
              className="mt-2 w-full py-2 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-purple-100 text-xs font-semibold cursor-pointer transition-colors"
            >
              Choose Audio Files from Device
            </button>
          )}

          {/* Secondary Don't allow button */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onClose();
              onDecline?.();
            }}
            className="mt-2 text-xs text-purple-300/70 hover:text-white transition-colors py-1 cursor-pointer"
          >
            Don&apos;t allow
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
