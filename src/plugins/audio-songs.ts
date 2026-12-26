import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  AndroidRawTrack,
  LocalMusicTrack,
  checkAudioPermission,
  getSavedIdbAndBuiltInSongs,
  hasReadMediaAudioPermission,
  isAndroidNativeMediaBridgeAvailable,
  parseAndroidRawArray,
  queryAndroidMediaStoreSongs,
  refreshAllDeviceSongs,
  requestAudioPermission,
  saveCachedSongsToLocalDB,
} from '../lib/deviceMusicStore';

export interface AudioPermissionStatus {
  granted: boolean;
  suppressedByOs?: boolean;
}

export interface AudioSongsPlugin {
  checkPermission(): Promise<AudioPermissionStatus>;
  requestPermission(): Promise<AudioPermissionStatus>;
  getSongs?(options: { page: number; limit: number }): Promise<{ songs: AndroidRawTrack[]; hasMore?: boolean; total?: number }>;
  getSongsPaged?(options: { limit: number; offset: number }): Promise<{ songs: AndroidRawTrack[]; hasMore?: boolean; total?: number }>;
  getVersion?(): Promise<{ version: string }>;
  getAllSongs(): Promise<{ songs: AndroidRawTrack[] }>;
}

const NativeAudioSongsPlugin =
  registerPlugin<AudioSongsPlugin>('AudioSongs');

function canUseCapacitorAudioSongsPlugin(): boolean {
  try {
    return (
      Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('AudioSongs')
    );
  } catch {
    return false;
  }
}

export function isNativeAndroidAudioAvailable(): boolean {
  return (
    canUseCapacitorAudioSongsPlugin() || isAndroidNativeMediaBridgeAvailable()
  );
}

function waitForNativeAudioPermissionResolution(
  checkFn: () => Promise<{ granted: boolean }>
): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    let sawBlur = !document.hasFocus();
    let checkTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      if (checkTimer) clearTimeout(checkTimer);
      clearInterval(pollTimer);
      clearTimeout(maxTimer);
    };

    const finish = (granted: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(granted);
    };

    const runCheck = async (resolveIfStillFalse: boolean) => {
      try {
        const status = await checkFn();
        if (status?.granted) {
          finish(true);
          return;
        }
        if (resolveIfStillFalse) {
          finish(false);
        }
      } catch {
        if (resolveIfStillFalse) finish(false);
      }
    };

    const onBlur = () => {
      sawBlur = true;
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') {
        sawBlur = true;
        return;
      }
      if (sawBlur) {
        if (checkTimer) clearTimeout(checkTimer);
        checkTimer = setTimeout(() => {
          void runCheck(true);
        }, 250);
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    const pollTimer = setInterval(() => {
      void runCheck(false);
    }, 600);

    const maxTimer = setTimeout(() => {
      void runCheck(true);
    }, 15000);
  });
}

export const AudioSongs = {
  async checkPermission(): Promise<AudioPermissionStatus> {
    if (canUseCapacitorAudioSongsPlugin()) {
      try {
        const res = await NativeAudioSongsPlugin.checkPermission();
        return { granted: Boolean(res?.granted) };
      } catch {
        // Fallback to WebView bridge check if plugin call fails
      }
    }
    return checkAudioPermission();
  },

  async requestPermission(): Promise<AudioPermissionStatus> {
    if (canUseCapacitorAudioSongsPlugin()) {
      try {
        const startedAt = Date.now();
        const res = await NativeAudioSongsPlugin.requestPermission();
        if (res?.granted) {
          return { granted: true };
        }
        if (Date.now() - startedAt < 350) {
          const grantedAfterDialog = await waitForNativeAudioPermissionResolution(
            () => NativeAudioSongsPlugin.checkPermission()
          );
          return { granted: grantedAfterDialog };
        }
        return { granted: false };
      } catch {
        // Fallback to WebView bridge request
      }
    }
    if (isAndroidNativeMediaBridgeAvailable()) {
      return requestAudioPermission();
    }
    return { granted: hasReadMediaAudioPermission() };
  },

  // Sirf 50-50 karke: getSongs(page = 1, limit = 50)
  async getSongs(
    page = 1,
    limit = 50
  ): Promise<{ songs: LocalMusicTrack[]; page: number; hasMore: boolean; total: number }> {
    const safePage = Math.max(1, Math.floor(page));
    const safeLimit = Math.max(1, Math.floor(limit));
    const startIdx = (safePage - 1) * safeLimit;
    const endIdx = startIdx + safeLimit;

    if (canUseCapacitorAudioSongsPlugin()) {
      try {
        const res = NativeAudioSongsPlugin.getSongsPaged
          ? await NativeAudioSongsPlugin.getSongsPaged({ limit: safeLimit, offset: startIdx })
          : NativeAudioSongsPlugin.getSongs
            ? await NativeAudioSongsPlugin.getSongs({ page: safePage, limit: safeLimit })
            : await NativeAudioSongsPlugin.getAllSongs();
        const rawList = Array.isArray(res?.songs) ? res.songs : [];
        const slicedRaw =
          NativeAudioSongsPlugin.getSongsPaged || NativeAudioSongsPlugin.getSongs
            ? rawList
            : rawList.slice(startIdx, endIdx);

        const converted = slicedRaw.map((item) => {
          const fallbackUri = item.uri || item.path || item.data || '';
          const playableUrl =
            item.url && /^https?:\/\//i.test(item.url)
              ? item.url
              : fallbackUri
                ? Capacitor.convertFileSrc(fallbackUri)
                : '';

          return {
            ...item,
            url: playableUrl || item.url,
          };
        });
        const nativeTracks = parseAndroidRawArray(converted);
        if (safePage === 1 && nativeTracks.length > 0) {
          saveCachedSongsToLocalDB(nativeTracks);
        }

        if (safePage === 1) {
          const existing = await getSavedIdbAndBuiltInSongs();
          const mergedMap = new Map<string, LocalMusicTrack>();
          [...nativeTracks, ...existing].forEach((song) => {
            mergedMap.set(song.id, song);
          });
          const merged = Array.from(mergedMap.values()).sort((a, b) => {
            const aIsBuiltIn = a.id.startsWith('builtin-') ? 1 : 0;
            const bIsBuiltIn = b.id.startsWith('builtin-') ? 1 : 0;
            if (aIsBuiltIn !== bIsBuiltIn) return aIsBuiltIn - bIsBuiltIn;
            return (b.dateAdded || 0) - (a.dateAdded || 0);
          });
          return {
            songs: merged,
            page: safePage,
            hasMore:
              NativeAudioSongsPlugin.getSongsPaged || NativeAudioSongsPlugin.getSongs
                ? Boolean((res as { hasMore?: boolean })?.hasMore)
                : rawList.length > endIdx,
            total: (res as { total?: number })?.total || rawList.length,
          };
        }

        return {
          songs: nativeTracks,
          page: safePage,
          hasMore:
            NativeAudioSongsPlugin.getSongsPaged || NativeAudioSongsPlugin.getSongs
              ? Boolean((res as { hasMore?: boolean })?.hasMore)
              : rawList.length > endIdx,
          total: (res as { total?: number })?.total || rawList.length,
        };
      } catch {
        // Fall through to fast paginated bridge
      }
    }

    const pageRes = queryAndroidMediaStoreSongs(safePage, safeLimit);
    if (pageRes.songs.length > 0 && safePage === 1) {
      saveCachedSongsToLocalDB(pageRes.songs);
    }
    if (safePage === 1) {
      const existing = await getSavedIdbAndBuiltInSongs();
      const mergedMap = new Map<string, LocalMusicTrack>();
      [...pageRes.songs, ...existing].forEach((song) => {
        mergedMap.set(song.id, song);
      });
      const merged = Array.from(mergedMap.values()).sort((a, b) => {
        const aIsBuiltIn = a.id.startsWith('builtin-') ? 1 : 0;
        const bIsBuiltIn = b.id.startsWith('builtin-') ? 1 : 0;
        if (aIsBuiltIn !== bIsBuiltIn) return aIsBuiltIn - bIsBuiltIn;
        return (b.dateAdded || 0) - (a.dateAdded || 0);
      });
      return {
        songs: merged,
        page: safePage,
        hasMore: pageRes.hasMore,
        total: Math.max(pageRes.total, merged.length),
      };
    }

    return pageRes;
  },

  async getVersion(): Promise<{ version: string }> {
    if (canUseCapacitorAudioSongsPlugin() && NativeAudioSongsPlugin.getVersion) {
      try {
        const res = await NativeAudioSongsPlugin.getVersion();
        return { version: res?.version || '' };
      } catch {}
    }
    try {
      const raw = window.AndroidMediaStore?.getVersion?.();
      if (raw) {
        if (raw.trim().startsWith('{')) {
          const parsed = JSON.parse(raw) as { version?: string };
          return { version: parsed.version || '' };
        }
        return { version: raw };
      }
    } catch {}
    return { version: '' };
  },

  async getSongsPaged(
    limitOrOptions: number | { limit?: number; offset?: number } = 50,
    offsetArg = 0
  ): Promise<{ songs: LocalMusicTrack[]; hasMore: boolean; total: number }> {
    const limit =
      typeof limitOrOptions === 'object' && limitOrOptions !== null
        ? limitOrOptions.limit ?? 50
        : limitOrOptions;
    const offset =
      typeof limitOrOptions === 'object' && limitOrOptions !== null
        ? limitOrOptions.offset ?? 0
        : offsetArg;
    const safeLimit = Math.max(1, Math.floor(limit));
    const safeOffset = Math.max(0, Math.floor(offset));
    const page = Math.floor(safeOffset / safeLimit) + 1;
    return this.getSongs(page, safeLimit);
  },

  async getSongsPage(
    limitOrOptions: number | { limit?: number; offset?: number } = 50,
    offsetArg = 0
  ): Promise<{ songs: LocalMusicTrack[]; hasMore: boolean; total: number }> {
    return this.getSongsPaged(limitOrOptions, offsetArg);
  },

  async getAllSongs(): Promise<{ songs: LocalMusicTrack[] }> {
    const firstPage = await this.getSongs(1, 50);
    if (firstPage.songs.length > 0) {
      return { songs: firstPage.songs };
    }
    const songs = await refreshAllDeviceSongs({ limit: 50, offset: 0 });
    return { songs };
  },
};
