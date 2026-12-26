import { AudioSongs } from '../plugins/audio-songs';
import {
  LocalMusicTrack,
  getCachedSongsFromRoomSync,
  repairSongText,
} from './deviceMusicStore';

const CACHE_KEY = 'chatroom_songs_cache';
const VERSION_KEY = 'chatroom_songs_version';
const PAGE_SIZE = 50;

let currentPage = 0;
let isLoading = false;
let hasMorePages = true;

type SongsListener = (songs: LocalMusicTrack[]) => void;
const uiListeners = new Set<SongsListener>();

function normalizeCachedTrack(song: LocalMusicTrack): LocalMusicTrack {
  const fileName = (song.path || '').split('/').pop()?.replace(/\.[^/.]+$/, '') || '';
  return {
    ...song,
    title: repairSongText(song.title, fileName || song.title),
    artist: repairSongText(song.artist, 'Unknown Artist') || 'Unknown Artist',
    album: repairSongText(song.album, song.folderName || 'Music'),
  };
}

function sanitizeCacheableTracks(songs: LocalMusicTrack[]): LocalMusicTrack[] {
  return songs
    .filter((song) => song && song.id && (!song.audioUrl || !song.audioUrl.startsWith('blob:')))
    .map(normalizeCachedTrack);
}

export const ChatroomMusic = {
  subscribe(listener: SongsListener): () => void {
    uiListeners.add(listener);
    return () => {
      uiListeners.delete(listener);
    };
  },

  getCachedInstantSync(): LocalMusicTrack[] {
    if (typeof window === 'undefined') return [];
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as LocalMusicTrack[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeCachedTrack);
        }
      }
    } catch {}
    const roomCached = getCachedSongsFromRoomSync(1, PAGE_SIZE);
    return roomCached.songs.map(normalizeCachedTrack);
  },

  hasMore(): boolean {
    return hasMorePages;
  },

  // 1. Chatroom khulte hi ye call karo - TURANT khulega
  async getInstantList(): Promise<LocalMusicTrack[]> {
    // Pehle Cache se dikha do
    const cached = typeof window !== 'undefined' ? localStorage.getItem(CACHE_KEY) : null;
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as LocalMusicTrack[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const songs = parsed.map(normalizeCachedTrack);
          if (currentPage === 0) currentPage = 1;
          // List turant dikha di, user ko wait nahi karna pada
          this.showInUI(songs.slice(0, PAGE_SIZE));
          const hasRealDeviceSongs = songs.some((s) => !s.id.startsWith('builtin-'));
          if (!hasRealDeviceSongs) {
            const perm = await AudioSongs.checkPermission();
            if (perm.granted) {
              return this.loadNextPage(true);
            }
          }
          // Peeche se chupke se sync kar lo
          void this.syncInBackground();
          return songs;
        }
      } catch {}
    }

    // Room DB cache fallback check before hitting MediaStore
    const roomCached = getCachedSongsFromRoomSync(1, PAGE_SIZE);
    if (roomCached.songs.length > 0) {
      if (currentPage === 0) currentPage = 1;
      hasMorePages = roomCached.hasMore;
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify(sanitizeCacheableTracks(roomCached.songs))
        );
      } catch {}
      this.showInUI(roomCached.songs.slice(0, PAGE_SIZE));
      void this.syncInBackground();
      return roomCached.songs;
    }

    // Pehli baar hai, Cache khali hai - tabhi pehle 50 lao
    return this.loadNextPage(true);
  },

  // 2. Scroll karne pe ye call karo - 50-50 aayenge
  async loadNextPage(isFirst = false): Promise<LocalMusicTrack[]> {
    if (isLoading) return [];
    if (!isFirst && !hasMorePages) return [];
    isLoading = true;

    if (isFirst) {
      currentPage = 0;
      hasMorePages = true;
    }

    try {
      const res = await AudioSongs.getSongsPaged({
        limit: PAGE_SIZE,
        offset: currentPage * PAGE_SIZE,
      });

      currentPage++;
      hasMorePages = Boolean(res.hasMore);

      // Pehla page hai to Cache me save kar lo
      if (isFirst && res.songs.length > 0) {
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify(sanitizeCacheableTracks(res.songs))
          );
        } catch {}
        this.showInUI(res.songs.slice(0, PAGE_SIZE));
      }

      return res.songs;
    } catch {
      return [];
    } finally {
      isLoading = false;
    }
  },

  // 3. Peeche se naya gaana check karo - User ko pata bhi nahi chalega
  async syncInBackground(): Promise<void> {
    try {
      const perm = await AudioSongs.checkPermission();
      if (!perm.granted) return;

      const oldVersion =
        typeof window !== 'undefined' ? localStorage.getItem(VERSION_KEY) : null;
      const { version } = await AudioSongs.getVersion();

      // Version same hai = Koi naya gaana nahi aaya = Scan mat karo
      if (version && oldVersion === version) return;

      // Naya gaana aaya hai, tabhi naya scan karo
      const res = await AudioSongs.getSongsPaged({ limit: 200, offset: 0 });
      if (res.songs.length > 0) {
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify(sanitizeCacheableTracks(res.songs))
          );
        } catch {}
      }
      if (version) {
        try {
          localStorage.setItem(VERSION_KEY, version);
        } catch {}
      }

      if (res.songs.length > 0) {
        // UI ko chupke se update kar do
        this.showInUI(res.songs.slice(0, PAGE_SIZE));
      }
    } catch {}
  },

  showInUI(songs: LocalMusicTrack[]): void {
    uiListeners.forEach((listener) => {
      try {
        listener(songs);
      } catch {}
    });
  },
};
