import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  X,
  Music,
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Repeat,
  Volume2,
  VolumeX,
  RefreshCw,
  Search,
  Trash2,
  Plus,
  Folder,
  User,
  ListMusic,
  Heart,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ListPlus,
  ExternalLink,
} from 'lucide-react';
import { AudioSongs, isNativeAndroidAudioAvailable } from '../plugins/audio-songs';
import { ChatroomMusic } from '../lib/chatroomMusic';
import {
  LocalMusicTrack,
  formatDurationMs,
  getCachedSongsFromRoomSync,
  getLazySongCoverUrl,
  importDeviceMusicFiles,
  openLarkPlayer,
  refreshAllDeviceSongs,
  isMp3Track,
  isRealPhoneSong,
  repairSongText,
  scanEntireStorageOnce,
} from '../lib/deviceMusicStore';
import { renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface RoomMusicModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlist: LocalMusicTrack[];
  currentTrackId: string | null;
  isPlaying: boolean;
  currentTimeSec: number;
  durationSec: number;
  volume: number;
  isLoop: boolean;
  onSelectTrack: (track: LocalMusicTrack) => void;
  onTogglePlayPause: () => void;
  onStopTrack?: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (timeSec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleLoop: () => void;
  onAddTracks: (tracks: LocalMusicTrack[]) => void;
  onReplacePlaylist: (tracks: LocalMusicTrack[]) => void;
  onRemoveTrack: (trackId: string) => void;
  onPermissionRequired?: () => void;
  remoteRoomMusic?: {
    djUid: string;
    djName: string;
    title: string;
    artist: string;
    isPlaying: boolean;
  } | null;
  currentUserUid?: string | null;
}

type MusicLibraryTab = 'songs' | 'playlists' | 'folders' | 'artists';

interface CustomMusicPlaylist {
  id: string;
  name: string;
  trackIds: string[];
}

const FAVORITES_STORAGE_KEY = 'nugget_music_favorites_v1';
const CUSTOM_PLAYLISTS_STORAGE_KEY = 'nugget_music_custom_playlists_v1';

// Cover tab load karo jab gaana screen pe dikhe (IntersectionObserver)
const LazySongCover: React.FC<{
  track?: LocalMusicTrack | null;
  alt: string;
  isSelected?: boolean;
  isTrackPlaying?: boolean;
  failed?: boolean;
  onError?: () => void;
  className?: string;
  fallback?: React.ReactNode;
}> = ({
  track,
  alt,
  isSelected = false,
  isTrackPlaying = false,
  failed = false,
  onError,
  className = 'w-11 h-11 rounded-xl bg-white/10 text-purple-200/75',
  fallback,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || isVisible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '80px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible]);

  const coverUrl = isVisible && !failed ? getLazySongCoverUrl(track) : undefined;

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden relative flex items-center justify-center shrink-0 ${className}`}
    >
      {coverUrl ? (
        <>
          <img
            src={coverUrl}
            alt={alt}
            loading="lazy"
            onError={onError}
            className="w-full h-full object-cover"
          />
          {isTrackPlaying && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
              <div className="flex items-end gap-0.5 h-3.5">
                <span className="w-1 h-2 bg-amber-300 rounded-full animate-pulse" />
                <span className="w-1 h-3.5 bg-amber-300 rounded-full animate-bounce" />
                <span className="w-1 h-2.5 bg-amber-300 rounded-full animate-pulse" />
              </div>
            </div>
          )}
        </>
      ) : isTrackPlaying ? (
        <div className="flex items-end gap-0.5 h-3.5">
          <span
            className={`w-1 h-2 rounded-full animate-pulse ${
              isSelected ? 'bg-black' : 'bg-amber-300'
            }`}
          />
          <span
            className={`w-1 h-3.5 rounded-full animate-bounce ${
              isSelected ? 'bg-black' : 'bg-amber-300'
            }`}
          />
          <span
            className={`w-1 h-2.5 rounded-full animate-pulse ${
              isSelected ? 'bg-black' : 'bg-amber-300'
            }`}
          />
        </div>
      ) : (
        fallback || <Music className="w-5 h-5" />
      )}
    </div>
  );
};

export const RoomMusicModal: React.FC<RoomMusicModalProps> = ({
  isOpen,
  onClose,
  playlist,
  currentTrackId,
  isPlaying,
  currentTimeSec,
  durationSec,
  volume,
  isLoop,
  onSelectTrack,
  onTogglePlayPause,
  onStopTrack,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onVolumeChange,
  onToggleLoop,
  onAddTracks,
  onReplacePlaylist,
  onRemoveTrack,
  onPermissionRequired,
  remoteRoomMusic,
  currentUserUid,
}) => {
  const multiAudioInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [failedCoverIds, setFailedCoverIds] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<MusicLibraryTab>('songs');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [selectedFolderPath, setSelectedFolderPath] = useState<string | null>(null);
  const [selectedArtistName, setSelectedArtistName] = useState<string | null>(null);
  const [isMiniPlayerExpanded, setIsMiniPlayerExpanded] = useState(false);
  const [renderLimit, setRenderLimit] = useState(50);
  const [hasMoreNative, setHasMoreNative] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const currentPageRef = useRef(1);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [customPlaylists, setCustomPlaylists] = useState<CustomMusicPlaylist[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PLAYLISTS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CustomMusicPlaylist[]) : [];
    } catch {
      return [];
    }
  });
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [playlistPickerTrackId, setPlaylistPickerTrackId] = useState<string | null>(null);

  const toggleFavorite = (trackId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(trackId)
        ? prev.filter((id) => id !== trackId)
        : [trackId, ...prev];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleCreatePlaylist = () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    const created: CustomMusicPlaylist = {
      id: `pl-${Date.now()}`,
      name: trimmed,
      trackIds: [],
    };
    setCustomPlaylists((prev) => {
      const next = [created, ...prev];
      try {
        localStorage.setItem(CUSTOM_PLAYLISTS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setNewPlaylistName('');
    setShowCreatePlaylist(false);
  };

  const toggleTrackInCustomPlaylist = (playlistId: string, trackId: string) => {
    setCustomPlaylists((prev) => {
      const next = prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.trackIds.includes(trackId);
        return {
          ...pl,
          trackIds: exists
            ? pl.trackIds.filter((id) => id !== trackId)
            : [...pl.trackIds, trackId],
        };
      });
      try {
        localStorage.setItem(CUSTOM_PLAYLISTS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const deleteCustomPlaylist = (playlistId: string) => {
    setCustomPlaylists((prev) => {
      const next = prev.filter((pl) => pl.id !== playlistId);
      try {
        localStorage.setItem(CUSTOM_PLAYLISTS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (selectedPlaylistId === playlistId) {
      setSelectedPlaylistId(null);
    }
  };

  // 0.1 sec me: Room DB Cache turant dikhao -> Peeche se MediaStore sync -> Scroll pe 50-50 gaane
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setRenderLimit(50);
    currentPageRef.current = 1;

    // 1. 0.1 sec me: ChatroomMusic / Room DB se purani cached list turant dikhao
    const instantRoom = getCachedSongsFromRoomSync(1, 50);
    const instantChatroom =
      instantRoom.songs.length > 0
        ? instantRoom.songs
        : ChatroomMusic.getCachedInstantSync();
    if (instantChatroom.length > 0) {
      setHasMoreNative(instantRoom.songs.length > 0 ? instantRoom.hasMore : ChatroomMusic.hasMore());
      if (playlist.length === 0) {
        onReplacePlaylist(instantChatroom);
      } else {
        onAddTracks(instantChatroom);
      }
    }

    const syncPlaylistAutomatically = async (showSpinner: boolean) => {
      const perm = await AudioSongs.checkPermission();
      if (!perm.granted) {
        onPermissionRequired?.();
        return;
      }
      if (showSpinner && instantChatroom.length === 0 && playlist.length === 0) {
        setIsRefreshing(true);
      }
      try {
        const songs = await ChatroomMusic.loadNextPage(true);
        if (active) {
          currentPageRef.current = 1;
          setHasMoreNative(ChatroomMusic.hasMore());
          if (songs.length > 0) {
            if (playlist.length === 0 && instantChatroom.length === 0) {
              onReplacePlaylist(songs);
            } else {
              onAddTracks(songs);
            }
          }
        }
      } finally {
        if (active && showSpinner) setIsRefreshing(false);
      }
    };

    // 2. Peeche se: Chupke se MediaStore version check (agar version same hai to scan nahi hoga)
    const bgTimer = setTimeout(() => {
      if (playlist.length === 0 && instantChatroom.length === 0) {
        void syncPlaylistAutomatically(true);
      } else {
        void AudioSongs.checkPermission().then((perm) => {
          if (!active) return;
          if (!perm.granted) {
            onPermissionRequired?.();
            return;
          }
          void ChatroomMusic.syncInBackground();
        });
      }
    }, playlist.length === 0 && instantChatroom.length === 0 ? 0 : 80);

    const handleMediaChange = () => {
      if (!active) return;
      void syncPlaylistAutomatically(false);
    };

    const handlePermissionResult = async (ev: Event) => {
      if (!active) return;
      const customEv = ev as CustomEvent<{ granted?: boolean }>;
      const perm = await AudioSongs.checkPermission();
      if (customEv?.detail?.granted || perm.granted) {
        void syncPlaylistAutomatically(playlist.length === 0);
      }
    };

    window.addEventListener('android-mediastore-change', handleMediaChange);
    window.addEventListener('android-mediastore-sync', handleMediaChange);
    window.addEventListener('android-audio-permission-result', handlePermissionResult);

    return () => {
      active = false;
      clearTimeout(bgTimer);
      window.removeEventListener('android-mediastore-change', handleMediaChange);
      window.removeEventListener('android-mediastore-sync', handleMediaChange);
      window.removeEventListener('android-audio-permission-result', handlePermissionResult);
    };
  }, [isOpen]);

  // Simple flat audio playlist: Phone Storage / MediaStore songs first, sorted by newest added
  const allSongs = useMemo(() => {
    return [...playlist].sort((a, b) => {
      const aIsBuiltIn = a.id.startsWith('builtin-') ? 1 : 0;
      const bIsBuiltIn = b.id.startsWith('builtin-') ? 1 : 0;
      if (aIsBuiltIn !== bIsBuiltIn) return aIsBuiltIn - bIsBuiltIn;
      return (b.dateAdded || 0) - (a.dateAdded || 0);
    });
  }, [playlist]);

  const phoneSongsCount = useMemo(
    () => allSongs.filter((song) => isRealPhoneSong(song)).length,
    [allSongs]
  );

  const trimmedSearch = searchQuery.trim().toLowerCase();
  const visibleSongs = useMemo(() => {
    if (!trimmedSearch) return allSongs;
    return allSongs.filter(
      (song) =>
        song.title.toLowerCase().includes(trimmedSearch) ||
        (song.artist || '').toLowerCase().includes(trimmedSearch) ||
        (song.album || '').toLowerCase().includes(trimmedSearch)
    );
  }, [allSongs, trimmedSearch]);

  const folderGroups = useMemo(() => {
    const map = new Map<
      string,
      { folderPath: string; folderName: string; tracks: LocalMusicTrack[] }
    >();
    for (const song of visibleSongs) {
      const folderPath = song.folderPath || '/storage/emulated/0/Music';
      const folderName = song.folderName || 'Music';
      const existing = map.get(folderPath);
      if (existing) {
        existing.tracks.push(song);
      } else {
        map.set(folderPath, { folderPath, folderName, tracks: [song] });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.folderName.localeCompare(b.folderName)
    );
  }, [visibleSongs]);

  const artistGroups = useMemo(() => {
    const map = new Map<
      string,
      { artistName: string; coverTrack?: LocalMusicTrack; tracks: LocalMusicTrack[] }
    >();
    for (const song of visibleSongs) {
      const artistName =
        song.artist && song.artist.trim() && song.artist !== '<unknown>'
          ? song.artist.trim()
          : 'Unknown Artist';
      const existing = map.get(artistName);
      if (existing) {
        existing.tracks.push(song);
        if (!existing.coverTrack && getLazySongCoverUrl(song)) {
          existing.coverTrack = song;
        }
      } else {
        map.set(artistName, {
          artistName,
          coverTrack: getLazySongCoverUrl(song) ? song : undefined,
          tracks: [song],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.artistName.localeCompare(b.artistName)
    );
  }, [visibleSongs]);

  const playlistEntries = useMemo(() => {
    const favSet = new Set(favoriteIds);
    const favTracks = allSongs.filter((s) => favSet.has(s.id));
    const phoneTracks = allSongs.filter((s) => isRealPhoneSong(s));
    const recentTracks = allSongs.slice(0, 25);

    const builtIn = [
      {
        id: 'smart-favorites',
        name: 'Favorites',
        subtitle: 'Your hearted tracks',
        tracks: favTracks,
        isCustom: false,
      },
      {
        id: 'smart-phone',
        name: 'Phone Songs',
        subtitle: 'All songs from device storage',
        tracks: phoneTracks,
        isCustom: false,
      },
      {
        id: 'smart-recent',
        name: 'Recently Added',
        subtitle: 'Latest added audio files',
        tracks: recentTracks,
        isCustom: false,
      },
    ];

    const songMap = new Map(allSongs.map((s) => [s.id, s]));
    const custom = customPlaylists.map((pl) => ({
      id: pl.id,
      name: pl.name,
      subtitle: 'Custom playlist',
      tracks: pl.trackIds
        .map((id) => songMap.get(id))
        .filter((t): t is LocalMusicTrack => Boolean(t)),
      isCustom: true,
    }));

    const combined = [...custom, ...builtIn];
    if (!trimmedSearch) return combined;
    return combined.filter((p) => p.name.toLowerCase().includes(trimmedSearch));
  }, [allSongs, favoriteIds, customPlaylists, trimmedSearch]);

  const loadMoreHandlerRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!isOpen || activeTab !== 'songs') return;
    const el = loadMoreSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadMoreHandlerRef.current();
        }
      },
      { rootMargin: '140px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen, activeTab, visibleSongs.length, renderLimit, hasMoreNative]);

  if (!isOpen) return null;

  const currentTrack = allSongs.find((t) => t.id === currentTrackId) || null;

  const handleFilesImported = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsRefreshing(true);
    try {
      const { added } = await importDeviceMusicFiles(files);
      const refreshed = await refreshAllDeviceSongs();
      if (added.length > 0) {
        onAddTracks(added);
        setActiveTab('songs');
        setSearchQuery('');
      }
      if (refreshed.length > 0) {
        if (playlist.length === 0) {
          onReplacePlaylist(refreshed);
        } else {
          onAddTracks(refreshed);
        }
      }
      if (added.length > 0) {
        playSound('win');
      }
    } finally {
      setIsRefreshing(false);
      e.target.value = '';
    }
  };

  // Silent refresh — loads page 1 (50 tracks) immediately
  const handleManualRefresh = async () => {
    playSound('click');
    const perm = await AudioSongs.checkPermission();
    if (!perm.granted) {
      onPermissionRequired?.();
      return;
    }
    setIsRefreshing(true);
    try {
      const songs = await ChatroomMusic.loadNextPage(true);
      currentPageRef.current = 1;
      setRenderLimit(50);
      setHasMoreNative(ChatroomMusic.hasMore());
      if (songs.length > 0) {
        onReplacePlaylist(songs);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  // User neeche scroll kare to 50-50 gaane append karte jao
  const onScrollEnd = async () => {
    if (visibleSongs.length > renderLimit) {
      setRenderLimit((prev) => prev + 50);
      return;
    }
    if (!hasMoreNative || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const nextSongs = await ChatroomMusic.loadNextPage();
      currentPageRef.current += 1;
      setHasMoreNative(ChatroomMusic.hasMore());
      if (nextSongs.length > 0) {
        onAddTracks(nextSongs);
        setRenderLimit((prev) => prev + 50);
      }
    } finally {
      setIsLoadingMore(false);
    }
  };
  const handleLoadMoreSongs = onScrollEnd;
  loadMoreHandlerRef.current = () => {
    void onScrollEnd();
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center select-none"
      >
        <motion.div
          initial={{ y: 200, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 200, opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md h-[84vh] sm:max-h-[82vh] rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#21113A] via-[#150828] to-[#0B0215] border-t sm:border border-[#3A2F6A] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Optional multi-file picker for browser mode only */}
          <input
            ref={multiAudioInputRef}
            type="file"
            accept="audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/flac,audio/ogg,audio/*"
            multiple
            onChange={handleFilesImported}
            className="hidden"
          />

          {/* Simple Header Bar matching screenshot: Back Arrow + Search Pill + Refresh */}
          <div className="px-3.5 pt-3.5 pb-2.5 flex items-center gap-2 border-b border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white shrink-0 cursor-pointer transition-colors"
              aria-label="Close music playlist"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-purple-300/65 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="w-full pl-9 pr-8 py-2 rounded-full bg-white/10 border border-white/10 text-xs text-white placeholder-purple-200/55 outline-none focus:border-amber-400/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-purple-200/70 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-amber-300 shrink-0 cursor-pointer disabled:opacity-60 transition-colors"
              title="Refresh Playlist"
              aria-label="Refresh Playlist"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                openLarkPlayer();
              }}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-purple-200 shrink-0 cursor-pointer transition-colors"
              title="Open in Lark Player"
              aria-label="Open in Lark Player"
            >
              <ExternalLink className="w-4 h-4" />
            </button>

            {!isNativeAndroidAudioAvailable() && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  multiAudioInputRef.current?.click();
                }}
                disabled={isRefreshing}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-purple-200 shrink-0 cursor-pointer transition-colors"
                title="Add Audio Files"
                aria-label="Add Audio Files"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Top Navigation Tabs: [ Songs ] [ Playlists ] [ Folders ] [ Artists ] */}
          <div className="px-3.5 py-2 border-b border-white/10 shrink-0 bg-[#170A2C]/90">
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-white/5 border border-white/10">
              {(
                [
                  { id: 'songs', label: 'Songs' },
                  { id: 'playlists', label: 'Playlists' },
                  { id: 'folders', label: 'Folders' },
                  { id: 'artists', label: 'Artists' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      if (activeTab === tab.id) {
                        if (tab.id === 'playlists') setSelectedPlaylistId(null);
                        if (tab.id === 'folders') setSelectedFolderPath(null);
                        if (tab.id === 'artists') setSelectedArtistName(null);
                      } else {
                        setActiveTab(tab.id);
                      }
                      setPlaylistPickerTrackId(null);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer truncate ${
                      isActive
                        ? 'bg-amber-400 text-black shadow-[0_2px_10px_rgba(251,191,36,0.35)]'
                        : 'text-purple-200/75 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Room Broadcast Strip (when playing live) */}
          {(isPlaying && currentTrack) ||
          (remoteRoomMusic?.isPlaying &&
            remoteRoomMusic.djUid &&
            remoteRoomMusic.djUid !== currentUserUid) ? (
            <div className="px-4 pt-2 shrink-0">
              {isPlaying && currentTrack ? (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-400/40 text-[11px] text-emerald-300 font-semibold flex items-center justify-between gap-2">
                  <span className="truncate">
                    📡 Live in Room: {renderUnicodeText(repairSongText(currentTrack.title, currentTrack.title))}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                </div>
              ) : remoteRoomMusic ? (
                <div className="px-3 py-1.5 rounded-xl bg-purple-950/70 border border-pink-400/40 text-[11px] text-pink-200 font-semibold flex items-center justify-between gap-2">
                  <span className="truncate">
                    🎧 Playing: {renderUnicodeText(repairSongText(remoteRoomMusic.title, remoteRoomMusic.title))} • DJ {renderUnicodeText(remoteRoomMusic.djName)}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse shrink-0" />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Library Content Area */}
          <div
            onScroll={(e) => {
              const el = e.currentTarget;
              if (el.scrollHeight - el.scrollTop - el.clientHeight < 220) {
                void handleLoadMoreSongs();
              }
            }}
            className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-1.5"
          >
            {!isNativeAndroidAudioAvailable() && phoneSongsCount === 0 && !trimmedSearch && (
              <div className="mb-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-400/35 space-y-2">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-amber-200">
                      Phone ke Saare Songs Ek Saath Load Karein
                    </p>
                    <p className="text-[10px] text-purple-200/80 mt-0.5 leading-snug">
                      Android APK (`MediaStore`) me sabhi folders ke songs automatically aate hain. Browser/Web me sabhi folders ek saath lane ke liye picker me <span className="text-amber-300 font-semibold">☰ Menu → Audio → Select All</span> karein (1 baar ke baad auto save rahega).
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      multiAudioInputRef.current?.click();
                    }}
                    className="flex-1 py-1.5 px-3 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-black cursor-pointer transition-colors"
                  >
                    Select All Phone Audio
                  </button>
                  {typeof window !== 'undefined' &&
                    typeof window.showDirectoryPicker === 'function' &&
                    window.self === window.top && (
                      <button
                        type="button"
                        onClick={async () => {
                          playSound('click');
                          setIsRefreshing(true);
                          try {
                            const res = await scanEntireStorageOnce();
                            if (res.songs.length > 0) {
                              onReplacePlaylist(res.songs);
                            }
                          } finally {
                            setIsRefreshing(false);
                          }
                        }}
                        className="py-1.5 px-3 rounded-full bg-white/10 hover:bg-white/15 text-purple-100 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        Scan Folder
                      </button>
                    )}
                </div>
              </div>
            )}

            {(() => {
              const renderSongRow = (track: LocalMusicTrack) => {
                const isSelected = track.id === currentTrackId;
                const isTrackPlaying = isSelected && isPlaying;
                const isFavorite = favoriteIds.includes(track.id);
                const displayTitle = repairSongText(track.title, track.title);
                const artistLabel =
                  repairSongText(track.artist, 'Unknown Artist') || 'Unknown Artist';

                return (
                  <div key={track.id} className="space-y-1">
                    <div
                      onClick={() => {
                        playSound('click');
                        onSelectTrack(track);
                      }}
                      className={`flex items-center gap-3 p-2 rounded-2xl transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#2A2045] border border-amber-400/55 shadow-[0_0_14px_rgba(255,200,87,0.16)]'
                          : 'hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      {/* [Cover] Thumbnail — screen pe dikhne par hi load hoga */}
                      <LazySongCover
                        track={track}
                        alt={displayTitle}
                        isSelected={isSelected}
                        isTrackPlaying={isTrackPlaying}
                        failed={Boolean(failedCoverIds[track.id])}
                        onError={() =>
                          setFailedCoverIds((prev) => ({
                            ...prev,
                            [track.id]: true,
                          }))
                        }
                        className={`w-11 h-11 rounded-xl ${
                          isSelected
                            ? 'bg-amber-400 text-black'
                            : 'bg-white/10 text-purple-200/75'
                        }`}
                      />

                      {/* Title / Artist (duration only when already known) */}
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-[13px] font-semibold truncate leading-snug ${
                            isSelected ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {renderUnicodeText(displayTitle)}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className="text-[11px] text-[#B8B0C8] truncate">
                            {renderUnicodeText(artistLabel)}
                          </span>
                          {track.durationMs > 0 && (
                            <>
                              <span className="text-[10px] text-[#7D7590] shrink-0">•</span>
                              <span className="text-[10px] font-mono text-[#A0A0B0] shrink-0">
                                {formatDurationMs(track.durationMs)}
                              </span>
                            </>
                          )}
                          {isMp3Track(track) && (
                            <span className="text-[9px] font-bold px-1 rounded bg-white/10 text-amber-300/90 shrink-0">
                              MP3
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Song Row Actions: Favorite + Add to Playlist + Remove */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playSound('click');
                            toggleFavorite(track.id);
                          }}
                          className={`p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${
                            isFavorite
                              ? 'text-rose-400'
                              : 'text-purple-300/40 hover:text-rose-300'
                          }`}
                          title={isFavorite ? 'Remove favorite' : 'Add to Favorites'}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-400' : ''}`} />
                        </button>

                        {customPlaylists.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playSound('click');
                              setPlaylistPickerTrackId((prev) =>
                                prev === track.id ? null : track.id
                              );
                            }}
                            className={`p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${
                              playlistPickerTrackId === track.id
                                ? 'text-amber-300 bg-white/10'
                                : 'text-purple-300/45 hover:text-amber-200'
                            }`}
                            title="Add to playlist"
                          >
                            <ListPlus className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playSound('click');
                            onRemoveTrack(track.id);
                          }}
                          className="p-1.5 rounded-full hover:bg-rose-500/20 text-purple-300/40 hover:text-rose-300 transition-colors cursor-pointer"
                          title="Remove from list"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {playlistPickerTrackId === track.id && customPlaylists.length > 0 && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="ml-14 mr-2 p-2 rounded-xl bg-[#1E1036] border border-white/15 flex flex-wrap items-center gap-1.5"
                      >
                        <span className="text-[10px] text-purple-200/70 mr-1">
                          Playlist:
                        </span>
                        {customPlaylists.map((pl) => {
                          const inPl = pl.trackIds.includes(track.id);
                          return (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => toggleTrackInCustomPlaylist(pl.id, track.id)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                                inPl
                                  ? 'bg-amber-400 text-black'
                                  : 'bg-white/10 text-purple-100 hover:bg-white/20'
                              }`}
                            >
                              {inPl ? `✓ ${pl.name}` : `+ ${pl.name}`}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              };

              const renderEmptyState = (title: string, subtitle: string) => (
                <div className="py-12 text-center px-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-3">
                    <Music className="w-6 h-6 text-amber-300" />
                  </div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="text-xs text-[#A0A0B0] mt-1">{subtitle}</p>
                  {!trimmedSearch && activeTab === 'songs' && (
                    <button
                      type="button"
                      onClick={handleManualRefresh}
                      className="mt-4 px-4 py-2 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                      <span>Refresh Playlist</span>
                    </button>
                  )}
                </div>
              );

              if (activeTab === 'songs') {
                if (visibleSongs.length === 0) {
                  return renderEmptyState(
                    trimmedSearch ? 'No Matching Audio' : 'No Audio Found',
                    trimmedSearch
                      ? `No song matches "${searchQuery}"`
                      : 'Tap refresh to load your phone audio playlist'
                  );
                }
                const slicedSongs = visibleSongs.slice(0, renderLimit);
                const canLoadMore =
                  visibleSongs.length > renderLimit || hasMoreNative;
                return (
                  <>
                    {slicedSongs.map(renderSongRow)}
                    {canLoadMore && (
                      <div ref={loadMoreSentinelRef} className="pt-1">
                        <button
                          type="button"
                          onClick={() => void handleLoadMoreSongs()}
                          disabled={isLoadingMore}
                          className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-amber-300 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isLoadingMore ? 'Loading more songs...' : 'Load More Songs (50)'}
                        </button>
                      </div>
                    )}
                  </>
                );
              }

              if (activeTab === 'playlists') {
                const selectedPl = selectedPlaylistId
                  ? playlistEntries.find((p) => p.id === selectedPlaylistId) || null
                  : null;
                if (selectedPl) {
                  const plSongs = trimmedSearch
                    ? selectedPl.tracks.filter(
                        (s) =>
                          s.title.toLowerCase().includes(trimmedSearch) ||
                          (s.artist || '').toLowerCase().includes(trimmedSearch)
                      )
                    : selectedPl.tracks;
                  return (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedPlaylistId(null);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-amber-300 font-bold cursor-pointer mb-2"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Playlists / {renderUnicodeText(selectedPl.name)}</span>
                        </span>
                        <span className="text-[10px] text-[#A0A0B0] font-normal shrink-0">
                          {plSongs.length} songs
                        </span>
                      </button>
                      {plSongs.length === 0
                        ? renderEmptyState(
                            'Playlist Empty',
                            selectedPl.id === 'smart-favorites'
                              ? 'Tap the heart icon on any song to add it here'
                              : 'Use the playlist icon on any song to add tracks'
                          )
                        : plSongs.map(renderSongRow)}
                    </div>
                  );
                }

                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1 pb-1">
                      <span className="text-[11px] font-bold text-purple-200/80">
                        Your Playlists ({playlistEntries.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setShowCreatePlaylist((v) => !v);
                        }}
                        className="px-2.5 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>New Playlist</span>
                      </button>
                    </div>

                    {showCreatePlaylist && (
                      <div className="p-2 rounded-2xl bg-white/5 border border-amber-400/40 flex items-center gap-2 mb-2">
                        <input
                          type="text"
                          value={newPlaylistName}
                          onChange={(e) => setNewPlaylistName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCreatePlaylist();
                          }}
                          placeholder="Playlist name..."
                          className="flex-1 bg-transparent text-xs text-white placeholder-purple-200/50 outline-none px-2"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={handleCreatePlaylist}
                          className="px-3 py-1 rounded-full bg-amber-400 text-black text-[11px] font-bold cursor-pointer"
                        >
                          Create
                        </button>
                      </div>
                    )}

                    {playlistEntries.map((pl) => {
                      const coverTrack = pl.tracks.find(
                        (t) => getLazySongCoverUrl(t) && !failedCoverIds[t.id]
                      );
                      return (
                        <div
                          key={pl.id}
                          onClick={() => {
                            playSound('click');
                            setSelectedPlaylistId(pl.id);
                          }}
                          className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/5 border border-white/5 cursor-pointer transition-colors"
                        >
                          <LazySongCover
                            track={coverTrack}
                            alt={pl.name}
                            failed={coverTrack ? Boolean(failedCoverIds[coverTrack.id]) : true}
                            onError={() => {
                              if (coverTrack) {
                                setFailedCoverIds((prev) => ({
                                  ...prev,
                                  [coverTrack.id]: true,
                                }));
                              }
                            }}
                            className="w-11 h-11 rounded-xl bg-white/10 text-amber-300"
                            fallback={
                              pl.id === 'smart-favorites' ? (
                                <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
                              ) : (
                                <ListMusic className="w-5 h-5" />
                              )
                            }
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-white truncate">
                              {renderUnicodeText(pl.name)}
                            </p>
                            <p className="text-[11px] text-[#A0A0B0] truncate mt-0.5">
                              {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'} • {pl.subtitle}
                            </p>
                          </div>
                          {pl.isCustom && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playSound('click');
                                deleteCustomPlaylist(pl.id);
                              }}
                              className="p-1.5 rounded-full hover:bg-rose-500/20 text-purple-300/40 hover:text-rose-300 cursor-pointer"
                              title="Delete playlist"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <ChevronRight className="w-4 h-4 text-purple-300/50 shrink-0" />
                        </div>
                      );
                    })}
                  </div>
                );
              }

              if (activeTab === 'folders') {
                const selectedFolder = selectedFolderPath
                  ? folderGroups.find((f) => f.folderPath === selectedFolderPath) || null
                  : null;
                if (selectedFolder) {
                  return (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedFolderPath(null);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-amber-300 font-bold cursor-pointer mb-2"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Folders / {renderUnicodeText(selectedFolder.folderName)}</span>
                        </span>
                        <span className="text-[10px] text-[#A0A0B0] font-normal shrink-0">
                          {selectedFolder.tracks.length} songs
                        </span>
                      </button>
                      {selectedFolder.tracks.map(renderSongRow)}
                    </div>
                  );
                }

                return folderGroups.length === 0
                  ? renderEmptyState('No Folders Found', 'Load phone music to browse folders')
                  : folderGroups.map((folder) => (
                      <div
                        key={folder.folderPath}
                        onClick={() => {
                          playSound('click');
                          setSelectedFolderPath(folder.folderPath);
                        }}
                        className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/5 border border-white/5 cursor-pointer transition-colors"
                      >
                        <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/25 flex items-center justify-center shrink-0 text-amber-300">
                          <Folder className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-white truncate">
                            {renderUnicodeText(folder.folderName)}
                          </p>
                          <p className="text-[11px] text-[#A0A0B0] truncate mt-0.5">
                            {folder.tracks.length} {folder.tracks.length === 1 ? 'song' : 'songs'} • {folder.folderPath}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-purple-300/50 shrink-0" />
                      </div>
                    ));
              }

              // Artists tab
              const selectedArtist = selectedArtistName
                ? artistGroups.find((a) => a.artistName === selectedArtistName) || null
                : null;
              if (selectedArtist) {
                return (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setSelectedArtistName(null);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-amber-300 font-bold cursor-pointer mb-2"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Artists / {renderUnicodeText(selectedArtist.artistName)}</span>
                      </span>
                      <span className="text-[10px] text-[#A0A0B0] font-normal shrink-0">
                        {selectedArtist.tracks.length} songs
                      </span>
                    </button>
                    {selectedArtist.tracks.map(renderSongRow)}
                  </div>
                );
              }

              return artistGroups.length === 0
                ? renderEmptyState('No Artists Found', 'Load phone music to browse artists')
                : artistGroups.map((group) => (
                    <div
                      key={group.artistName}
                      onClick={() => {
                        playSound('click');
                        setSelectedArtistName(group.artistName);
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/5 border border-white/5 cursor-pointer transition-colors"
                    >
                      <LazySongCover
                        track={group.coverTrack}
                        alt={group.artistName}
                        failed={
                          group.coverTrack
                            ? Boolean(failedCoverIds[group.coverTrack.id])
                            : true
                        }
                        onError={() => {
                          if (group.coverTrack) {
                            setFailedCoverIds((prev) => ({
                              ...prev,
                              [group.coverTrack!.id]: true,
                            }));
                          }
                        }}
                        className="w-11 h-11 rounded-full bg-white/10 text-purple-200"
                        fallback={<User className="w-5 h-5" />}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-white truncate">
                          {renderUnicodeText(group.artistName)}
                        </p>
                        <p className="text-[11px] text-[#A0A0B0] truncate mt-0.5">
                          {group.tracks.length} {group.tracks.length === 1 ? 'song' : 'songs'}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-purple-300/50 shrink-0" />
                    </div>
                  ));
            })()}
          </div>

          {/* Sabse Neeche: [Mini Player - Tap to play ▶️] + Expandable Full Deck */}
          <div className="bg-[#140826] border-t border-white/15 shrink-0">
            {/* Slim live progress bar at the top edge of the Mini Player */}
            {(() => {
              const totalSec = Math.max(
                1,
                durationSec || (currentTrack ? currentTrack.durationMs / 1000 : 1)
              );
              const pct = currentTrack
                ? Math.min(100, Math.max(0, (currentTimeSec / totalSec) * 100))
                : 0;
              return (
                <progress
                  max={100}
                  value={pct}
                  className="block w-full h-0.5 appearance-none bg-white/10 [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-amber-400 [&::-moz-progress-bar]:bg-amber-400"
                />
              );
            })()}

            {/* Compact Mini Player Bar */}
            <div
              onClick={() => {
                playSound('click');
                if (!currentTrack && allSongs.length > 0) {
                  onSelectTrack(allSongs[0]);
                } else {
                  setIsMiniPlayerExpanded((prev) => !prev);
                }
              }}
              className="px-3.5 py-2.5 flex items-center gap-3 cursor-pointer hover:bg-white/[0.03] transition-colors"
            >
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white/10 flex items-center justify-center shrink-0 border border-white/15 text-amber-300">
                {(() => {
                  const miniCover =
                    currentTrack && !failedCoverIds[currentTrack.id]
                      ? getLazySongCoverUrl(currentTrack)
                      : undefined;
                  return miniCover && currentTrack ? (
                    <img
                      src={miniCover}
                      alt={currentTrack.title}
                      onError={() =>
                        setFailedCoverIds((prev) => ({
                          ...prev,
                          [currentTrack.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Music className="w-5 h-5" />
                  );
                })()}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  {currentTrack
                    ? renderUnicodeText(repairSongText(currentTrack.title, currentTrack.title))
                    : 'Mini Player'}
                </p>
                <p className="text-[11px] text-amber-300/90 truncate mt-0.5">
                  {currentTrack ? (
                    <>
                      {renderUnicodeText(
                        repairSongText(currentTrack.artist, 'Unknown Artist') ||
                          'Unknown Artist'
                      )}{' '}
                      • {formatDurationMs(currentTimeSec * 1000)}
                    </>
                  ) : allSongs.length > 0 ? (
                    'Tap to play ▶️'
                  ) : (
                    'No songs loaded'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound('click');
                    if (!currentTrack && allSongs.length > 0) {
                      onSelectTrack(allSongs[0]);
                    } else {
                      onTogglePlayPause();
                    }
                  }}
                  disabled={allSongs.length === 0}
                  className="w-9 h-9 rounded-full bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center shadow-[0_0_14px_rgba(251,191,36,0.45)] disabled:opacity-40 active:scale-95 transition-all cursor-pointer"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-black" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5 fill-black" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound('click');
                    onNextTrack();
                  }}
                  disabled={allSongs.length === 0}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  title="Next"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound('click');
                    setIsMiniPlayerExpanded((prev) => !prev);
                  }}
                  className="w-7 h-7 rounded-full hover:bg-white/10 text-purple-200/80 flex items-center justify-center cursor-pointer"
                  title={isMiniPlayerExpanded ? 'Collapse controls' : 'More controls'}
                >
                  {isMiniPlayerExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Seek, Loop, Stop & Volume Controls */}
            {isMiniPlayerExpanded && (
              <div className="px-4 pt-1 pb-3.5 border-t border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-mono text-[#A0A0B0]">
                  <span>{formatDurationMs(currentTimeSec * 1000)}</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(
                      1,
                      Math.floor(
                        durationSec ||
                          (currentTrack ? currentTrack.durationMs / 1000 : 1)
                      )
                    )}
                    value={Math.min(
                      Math.floor(currentTimeSec),
                      Math.max(
                        1,
                        Math.floor(
                          durationSec ||
                            (currentTrack ? currentTrack.durationMs / 1000 : 1)
                        )
                      )
                    )}
                    disabled={!currentTrack}
                    onChange={(e) => onSeek(Number(e.target.value))}
                    className="flex-1 h-1.5 accent-amber-400 bg-white/15 rounded-lg cursor-pointer disabled:opacity-40"
                  />
                  <span>
                    {formatDurationMs(
                      (durationSec ||
                        (currentTrack ? currentTrack.durationMs / 1000 : 0)) *
                        1000
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onToggleLoop();
                      }}
                      className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                        isLoop
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                          : 'bg-white/5 border-white/10 text-purple-300/70 hover:text-white'
                      }`}
                      title="Loop"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onPrevTrack();
                      }}
                      disabled={allSongs.length === 0}
                      className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-40 cursor-pointer"
                      title="Previous"
                    >
                      <SkipBack className="w-3.5 h-3.5" />
                    </button>

                    {onStopTrack && (isPlaying || Boolean(currentTrack)) && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onStopTrack();
                        }}
                        className="p-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 active:scale-95 transition-all cursor-pointer"
                        title="Stop"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 w-28">
                    <button
                      type="button"
                      onClick={() => onVolumeChange(volume > 0 ? 0 : 0.8)}
                      className="text-purple-200 hover:text-white shrink-0 cursor-pointer"
                      title="Mute / Unmute"
                    >
                      {volume === 0 ? (
                        <VolumeX className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-purple-200" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(volume * 100)}
                      onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                      className="w-full h-1 accent-purple-400 bg-white/15 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
