import {
  getBuiltInMusicTracks,
  hideBuiltInTrack,
  resetHiddenBuiltInTracks,
} from './builtInTracks';

export interface LocalMusicTrack {
  id: string;
  title: string;      // MediaStore.Audio.Media.TITLE
  artist: string;     // MediaStore.Audio.Media.ARTIST
  album: string;      // MediaStore.Audio.Media.ALBUM
  albumId?: string | number; // MediaStore.Audio.Media.ALBUM_ID
  cover?: string;     // Album cover URI / data URL
  path: string;       // MediaStore.Audio.Media.DATA
  folderName: string; // Parent folder name derived from DATA
  folderPath: string; // Parent folder path derived from DATA
  durationMs: number; // MediaStore.Audio.Media.DURATION (ms)
  dateAdded: number;  // MediaStore.Audio.Media.DATE_ADDED (ms timestamp, sorted DESC)
  audioUrl: string;   // Streamable WebView URL / Object URL
  mimeType?: string;  // MediaStore.Audio.Media.MIME_TYPE (e.g., audio/mpeg)
  isMp3?: boolean;    // True when track is an MP3 file
  sizeBytes?: number; // MediaStore.Audio.Media.SIZE
  source?: 'mediastore' | 'storage' | 'builtin';
}

interface StoredMusicRecord {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover?: string;
  path: string;
  folderName: string;
  folderPath: string;
  durationMs: number;
  dateAdded: number;
  blob: Blob;
}

export interface AndroidRawTrack {
  id?: string | number;
  title?: string;
  artist?: string;
  album?: string;
  albumId?: string | number;
  album_id?: string | number;
  cover?: string;
  albumArtUri?: string;
  path?: string;
  data?: string;
  uri?: string;
  url?: string;
  mimeType?: string;
  mime_type?: string;
  isMp3?: boolean;
  size?: number;
  duration?: number;
  dateAdded?: number;
  date_added?: number;
  isMusic?: number | boolean;
  is_music?: number | boolean;
}

export interface MediaStoreQueryParams {
  uri: string;
  projection: string[];
  selection: string;
  sortOrder: string;
}

declare global {
  interface Window {
    AndroidMediaStore?: {
      hasAudioPermission?: () => boolean;
      requestAudioPermission?: () => boolean | string;
      openAppSettings?: () => void;
      openLarkPlayer?: () => boolean;
      shouldShowPermissionRationale?: () => boolean;
      getCachedSongs?: (page: number, limit: number) => string;
      syncMediaStoreInBackground?: () => void;
      getVersion?: () => string;
      getSongsPaged?: (limit: number, offset: number) => string;
      getSongs?: (page: number, limit: number) => string;
      querySongsPage?: (limit: number, offset: number) => string;
      queryAllSongs?: (paramsJson?: string) => string;
      queryAllMp3Songs?: () => string;
      queryMusicFiles?: () => string;
      getMusicFiles?: () => string;
      isExoPlayerAvailable?: () => boolean;
      exoPlay?: (uriOrUrl: string, trackId: string, loop: boolean, volume: number) => boolean;
      exoPause?: () => void;
      exoResume?: () => void;
      exoStop?: () => void;
      exoSeekTo?: (positionMs: number) => void;
      exoSetVolume?: (volume: number) => void;
      exoSetLoop?: (loop: boolean) => void;
    };
    Android?: {
      hasAudioPermission?: () => boolean;
      requestReadMediaAudioPermission?: () => boolean;
      openAppSettings?: () => void;
      openLarkPlayer?: () => boolean;
      getMusicFiles?: () => string;
    };
    showDirectoryPicker?: (options?: {
      id?: string;
      mode?: 'read' | 'readwrite';
    }) => Promise<FileSystemDirectoryHandle>;
  }
}

export const MEDIASTORE_ALL_SONGS_QUERY: MediaStoreQueryParams = {
  uri: 'content://media/external/audio/media', // MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
  // Pehle query me sirf ID, Title, Artist, Path maango (Cover, Duration nahi)
  projection: ['_ID', 'TITLE', 'ARTIST', 'DATA'],
  selection: "(IS_MUSIC != 0 OR MIME_TYPE IN ('audio/mpeg', 'audio/mp3') OR LOWER(DISPLAY_NAME) LIKE '%.mp3')",
  sortOrder: 'DATE_ADDED DESC',
};

const DB_NAME = 'nugget_music_library_v2';
const TRACKS_STORE = 'all_songs';
const HANDLES_STORE = 'dir_handles';

// Selection: IS_MUSIC != 0 OR MP3 files (10 sec se chote voice notes/ringtones hata de)
export const MIN_MUSIC_DURATION_MS = 10001;

const NON_MUSIC_FOLDER_PATTERN =
  /\/(ringtones?|notifications?|alarms?|ui[_-]?sounds?|call[_-]?rec(ording)?s?|whatsapp\s*voice\s*notes?)\//i;
const VOICE_NOTE_FILE_PATTERN = /^(ptt|aud)-\d+(-wa\d+)?/i;

export function isRealPhoneSong(track: Partial<LocalMusicTrack>): boolean {
  return Boolean(track.id && !track.id.startsWith('builtin-'));
}

export function isMp3Track(track: Partial<LocalMusicTrack>): boolean {
  if (track.isMp3) return true;
  const mime = (track.mimeType || '').toLowerCase();
  if (mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/x-mpeg') {
    return true;
  }
  const path = (track.path || '').toLowerCase();
  const title = (track.title || '').toLowerCase();
  return path.endsWith('.mp3') || title.endsWith('.mp3');
}

export function isAndroidNativeMediaBridgeAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.AndroidMediaStore?.queryAllSongs ||
      window.AndroidMediaStore?.queryAllMp3Songs ||
      window.AndroidMediaStore?.queryMusicFiles ||
      window.Android?.getMusicFiles
  );
}

export function isMusicSelectionMatch(
  titleOrName: string,
  filePath: string,
  durationMs: number,
  isMusicFlag?: number | boolean,
  mimeType?: string
): boolean {
  const isAudioExt = /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(filePath) ||
    /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(titleOrName) ||
    (mimeType || '').toLowerCase().startsWith('audio/');
  const isMp3 =
    /\.mp3$/i.test(filePath) ||
    /\.mp3$/i.test(titleOrName) ||
    (mimeType || '').toLowerCase() === 'audio/mpeg' ||
    (mimeType || '').toLowerCase() === 'audio/mp3';

  if (!isAudioExt && (isMusicFlag === 0 || isMusicFlag === false)) {
    return false;
  }
  const normalizedPath = filePath.replace(/\\/g, '/');
  const fileName = normalizedPath.split('/').pop() || titleOrName;
  if (NON_MUSIC_FOLDER_PATTERN.test(normalizedPath) || VOICE_NOTE_FILE_PATTERN.test(fileName)) {
    return false;
  }
  if (durationMs > 0 && durationMs <= 6000 && !isMp3) {
    return false;
  }
  return true;
}

// Cover tab load karo jab gaana screen pe dikhe
export function getLazySongCoverUrl(track?: Partial<LocalMusicTrack> | null): string | undefined {
  if (!track) return undefined;
  if (track.cover) return track.cover;
  const idMatch = /^(?:ms-)?android-(\d+)$/.exec(track.id || '');
  if (idMatch) {
    return `https://nugget-mediastore.local/__mediastore_cover/${idMatch[1]}`;
  }
  if (
    track.albumId !== undefined &&
    track.albumId !== null &&
    Number(track.albumId) > 0
  ) {
    return `https://nugget-mediastore.local/__mediastore_albumart/${track.albumId}`;
  }
  return undefined;
}

export function formatDurationMs(durationMs: number): string {
  if (!durationMs || !Number.isFinite(durationMs) || durationMs <= 0) {
    return '00:00';
  }
  const totalSeconds = Math.floor(durationMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function extractFolderInfo(fullPath: string): { folderName: string; folderPath: string } {
  const normalized = fullPath.replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length <= 1) {
    return {
      folderName: 'Internal Music',
      folderPath: '/storage/emulated/0/Music',
    };
  }
  const parentParts = parts.slice(0, -1);
  const folderName = parentParts[parentParts.length - 1] || 'Music';
  const folderPath = '/' + parentParts.join('/');
  return { folderName, folderPath };
}

const WINDOWS_1252_REVERSE_MAP: Record<number, number> = {
  0x20ac: 0x80,
  0x201a: 0x82,
  0x0192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85,
  0x2020: 0x86,
  0x2021: 0x87,
  0x02c6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8a,
  0x2039: 0x8b,
  0x0152: 0x8c,
  0x017d: 0x8e,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
  0x02dc: 0x98,
  0x2122: 0x99,
  0x0161: 0x9a,
  0x203a: 0x9b,
  0x0153: 0x9c,
  0x017e: 0x9e,
  0x0178: 0x9f,
};

function tryDecodeUtf8FromLatin1String(input: string): string | null {
  let hasHighByte = false;
  const rawBytes = new Uint8Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code <= 0xff) {
      if (code >= 0x80) hasHighByte = true;
      rawBytes[i] = code;
    } else if (WINDOWS_1252_REVERSE_MAP[code] !== undefined) {
      hasHighByte = true;
      rawBytes[i] = WINDOWS_1252_REVERSE_MAP[code];
    } else {
      return null;
    }
  }
  if (!hasHighByte) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(rawBytes);
  } catch {
    return null;
  }
}

function cleanDecodedText(raw: string): string {
  return raw
    .replace(/\uFEFF/g, '')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC');
}

function looksCorruptedSongText(text: string): boolean {
  if (!text) return true;
  if (text.includes('\uFFFD')) return true;
  if (/^<unknown>$|^unknown(\s+(title|song|track))?$/i.test(text)) return true;
  // Detect unrecovered UTF-8-as-Latin1 mojibake markers (e.g. à¤•, Ã©, Ø§, ÐŸ)
  if (/(?:à[\u0080-\u00BF]|Ã[\u0080-\u00BF]|Â[\u0080-\u00BF]|[ØÙ][\u0080-\u00BF]|Ð[\u0080-\u00BF])/.test(text)) {
    return true;
  }
  return false;
}

export function repairSongText(raw?: string | null, fallback?: string): string {
  const cleanFallback = fallback ? cleanDecodedText(fallback) : '';
  if (!raw) return cleanFallback;

  let current = cleanDecodedText(raw);
  if (!current || /^<unknown>$/i.test(current)) {
    return cleanFallback;
  }

  // Repair single or double-encoded UTF-8 interpreted as ISO-8859-1 / Windows-1252
  for (let pass = 0; pass < 2; pass++) {
    const recovered = tryDecodeUtf8FromLatin1String(current);
    if (!recovered || recovered === current) break;
    current = cleanDecodedText(recovered);
  }

  if (looksCorruptedSongText(current) && cleanFallback && !looksCorruptedSongText(cleanFallback)) {
    return cleanFallback;
  }

  return current || cleanFallback;
}

function safeDecodeUriSegment(input: string): string {
  if (!/%[0-9A-Fa-f]{2}/.test(input)) return input;
  try {
    return decodeURIComponent(input.replace(/\+/g, ' '));
  } catch {
    return input;
  }
}

function parseFilenameTitleAndArtist(fileName: string): {
  title: string;
  artist: string;
} {
  const decodedName = safeDecodeUriSegment(fileName);
  const withoutExt = cleanDecodedText(
    decodedName
      .replace(/\.[^/.]+$/, '')
      .replace(/[_]+/g, ' ')
  );

  const dashSplit = withoutExt.split(' - ');
  if (dashSplit.length >= 2) {
    const candidateArtist = repairSongText(dashSplit[0].trim());
    const candidateTitle = repairSongText(dashSplit.slice(1).join(' - ').trim());
    if (candidateArtist && candidateTitle) {
      return {
        artist: candidateArtist,
        title: candidateTitle,
      };
    }
  }

  return {
    title: repairSongText(withoutExt || decodedName),
    artist: 'Unknown Artist',
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function decodeId3Bytes(rawBytes: Uint8Array, encoding: number): string {
  if (rawBytes.length === 0) return '';

  // UTF-16 (1 = with BOM, 2 = UTF-16BE without BOM per ID3v2.4 spec)
  if (encoding === 1 || encoding === 2) {
    // Truncate at first aligned 0x00 0x00 null terminator
    let end = rawBytes.length;
    for (let i = 0; i + 1 < rawBytes.length; i += 2) {
      if (rawBytes[i] === 0 && rawBytes[i + 1] === 0) {
        end = i;
        break;
      }
    }
    const usableLen = end - (end % 2);
    if (usableLen <= 0) return '';
    const slice = rawBytes.subarray(0, usableLen);

    let codec: 'utf-16be' | 'utf-16le' = encoding === 2 ? 'utf-16be' : 'utf-16le';
    let dataSlice = slice;

    if (slice.length >= 2) {
      if (slice[0] === 0xfe && slice[1] === 0xff) {
        codec = 'utf-16be';
        dataSlice = slice.subarray(2);
      } else if (slice[0] === 0xff && slice[1] === 0xfe) {
        codec = 'utf-16le';
        dataSlice = slice.subarray(2);
      } else if (encoding === 1) {
        // Heuristic fallback when BOM is omitted on encoding === 1
        let evenNulls = 0;
        let oddNulls = 0;
        for (let i = 0; i + 1 < slice.length; i += 2) {
          if (slice[i] === 0) evenNulls++;
          if (slice[i + 1] === 0) oddNulls++;
        }
        codec = evenNulls > oddNulls ? 'utf-16be' : 'utf-16le';
      }
    }

    try {
      return repairSongText(new TextDecoder(codec).decode(dataSlice));
    } catch {
      return '';
    }
  }

  // Single-byte / UTF-8 encodings: trim at first NUL byte
  const zeroIdx = rawBytes.indexOf(0);
  const trimmed = zeroIdx >= 0 ? rawBytes.subarray(0, zeroIdx) : rawBytes;
  if (trimmed.length === 0) return '';

  if (encoding === 3) {
    try {
      return repairSongText(new TextDecoder('utf-8').decode(trimmed));
    } catch {
      return '';
    }
  }

  // encoding === 0 (ISO-8859-1): many multi-language MP3s actually store UTF-8 bytes here.
  let hasHighByte = false;
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] >= 0x80) {
      hasHighByte = true;
      break;
    }
  }

  if (hasHighByte) {
    try {
      const strictUtf8 = new TextDecoder('utf-8', { fatal: true }).decode(trimmed);
      return repairSongText(strictUtf8);
    } catch {
      // Not valid UTF-8 — decode as Windows-1252 / ISO-8859-1
    }
  }

  try {
    return repairSongText(new TextDecoder('windows-1252').decode(trimmed));
  } catch {
    return repairSongText(new TextDecoder('iso-8859-1').decode(trimmed));
  }
}

function unSyncSafeBytes(bytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(bytes.length);
  let writeIdx = 0;
  for (let i = 0; i < bytes.length; i++) {
    out[writeIdx++] = bytes[i];
    if (bytes[i] === 0xff && i + 1 < bytes.length && bytes[i + 1] === 0x00) {
      i++;
    }
  }
  return out.subarray(0, writeIdx);
}

// Fast ID3v2 (v2.2 / v2.3 / v2.4) + ID3v1 tail parser with strict multi-language encoding support
async function parseId3Metadata(
  blob: Blob,
  includeCover = false
): Promise<{ title?: string; artist?: string; album?: string; cover?: string }> {
  const result: { title?: string; artist?: string; album?: string; cover?: string } = {};

  try {
    const slice = blob.slice(0, Math.min(blob.size, 262144));
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    if (
      bytes.length >= 10 &&
      bytes[0] === 0x49 &&
      bytes[1] === 0x44 &&
      bytes[2] === 0x33
    ) {
      const version = bytes[3];
      const headerFlags = bytes[5];
      const tagSize =
        ((bytes[6] & 0x7f) << 21) |
        ((bytes[7] & 0x7f) << 14) |
        ((bytes[8] & 0x7f) << 7) |
        (bytes[9] & 0x7f);

      const tagEnd = Math.min(bytes.length, 10 + tagSize);
      const isTagUnsync = (headerFlags & 0x80) !== 0;
      const bodyBytes =
        isTagUnsync && version <= 3
          ? unSyncSafeBytes(bytes.subarray(10, tagEnd))
          : bytes.subarray(10, tagEnd);

      let offset = 0;

      // Skip ID3v2.3 / ID3v2.4 Extended Header if present
      if ((headerFlags & 0x40) !== 0 && bodyBytes.length >= 6) {
        const extSize =
          version === 4
            ? ((bodyBytes[0] & 0x7f) << 21) |
              ((bodyBytes[1] & 0x7f) << 14) |
              ((bodyBytes[2] & 0x7f) << 7) |
              (bodyBytes[3] & 0x7f)
            : (bodyBytes[0] << 24) |
              (bodyBytes[1] << 16) |
              (bodyBytes[2] << 8) |
              bodyBytes[3];
        if (extSize >= 4 && extSize < bodyBytes.length) {
          offset += version === 4 ? extSize : extSize + 4;
        }
      }

      if (version === 2) {
        // ID3v2.2: 3-char frame ID + 3-byte big-endian size
        while (offset + 6 <= bodyBytes.length) {
          const frameId = String.fromCharCode(
            bodyBytes[offset],
            bodyBytes[offset + 1],
            bodyBytes[offset + 2]
          );
          if (!/^[A-Z0-9]{3}$/.test(frameId)) break;
          const frameSize =
            (bodyBytes[offset + 3] << 16) |
            (bodyBytes[offset + 4] << 8) |
            bodyBytes[offset + 5];
          if (frameSize <= 1 || offset + 6 + frameSize > bodyBytes.length) {
            offset += 6 + Math.max(0, frameSize);
            continue;
          }
          if (frameId === 'TT2' || frameId === 'TP1' || frameId === 'TAL') {
            const encoding = bodyBytes[offset + 6];
            const cleaned = decodeId3Bytes(
              bodyBytes.subarray(offset + 7, offset + 6 + frameSize),
              encoding
            );
            if (cleaned) {
              if (frameId === 'TT2' && !result.title) result.title = cleaned;
              if (frameId === 'TP1' && !result.artist) result.artist = cleaned;
              if (frameId === 'TAL' && !result.album) result.album = cleaned;
            }
          }
          if (result.title && result.artist && result.album) break;
          offset += 6 + frameSize;
        }
      } else {
        // ID3v2.3 / ID3v2.4: 4-char frame ID + 4-byte size + 2-byte flags
        while (offset + 10 <= bodyBytes.length) {
          const frameId = String.fromCharCode(
            bodyBytes[offset],
            bodyBytes[offset + 1],
            bodyBytes[offset + 2],
            bodyBytes[offset + 3]
          );
          if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

          const frameSize =
            version === 4
              ? ((bodyBytes[offset + 4] & 0x7f) << 21) |
                ((bodyBytes[offset + 5] & 0x7f) << 14) |
                ((bodyBytes[offset + 6] & 0x7f) << 7) |
                (bodyBytes[offset + 7] & 0x7f)
              : (bodyBytes[offset + 4] << 24) |
                (bodyBytes[offset + 5] << 16) |
                (bodyBytes[offset + 6] << 8) |
                bodyBytes[offset + 7];

          const frameFlagsLo = bodyBytes[offset + 9];

          if (frameSize <= 1 || offset + 10 + frameSize > bodyBytes.length) {
            offset += 10 + Math.max(0, frameSize);
            continue;
          }

          let payload = bodyBytes.subarray(offset + 10, offset + 10 + frameSize);
          // Handle ID3v2.4 per-frame Data Length Indicator (0x01) & Unsynchronisation (0x02)
          if (version === 4) {
            if ((frameFlagsLo & 0x01) !== 0 && payload.length > 4) {
              payload = payload.subarray(4);
            }
            if ((frameFlagsLo & 0x02) !== 0) {
              payload = unSyncSafeBytes(payload);
            }
          }

          if (
            (frameId === 'TIT2' || frameId === 'TPE1' || frameId === 'TALB') &&
            payload.length > 1
          ) {
            const encoding = payload[0];
            const cleaned = decodeId3Bytes(payload.subarray(1), encoding);
            if (cleaned) {
              if (frameId === 'TIT2' && !result.title) result.title = cleaned;
              if (frameId === 'TPE1' && !result.artist) result.artist = cleaned;
              if (frameId === 'TALB' && !result.album) result.album = cleaned;
            }
          } else if (
            includeCover &&
            frameId === 'APIC' &&
            !result.cover &&
            payload.length > 4 &&
            payload.length < 220000
          ) {
            let pos = 0;
            const encoding = payload[pos];
            pos += 1;
            let mimeEnd = pos;
            while (mimeEnd < payload.length && payload[mimeEnd] !== 0) mimeEnd++;
            const rawMime = new TextDecoder('iso-8859-1')
              .decode(payload.subarray(pos, mimeEnd))
              .trim()
              .toLowerCase();
            const mime =
              rawMime === 'image/png' || rawMime === 'png'
                ? 'image/png'
                : rawMime === 'image/webp'
                  ? 'image/webp'
                  : 'image/jpeg';
            pos = mimeEnd + 2;
            if (encoding === 1 || encoding === 2) {
              while (pos + 1 < payload.length && !(payload[pos] === 0 && payload[pos + 1] === 0)) {
                pos += 2;
              }
              pos += 2;
            } else {
              while (pos < payload.length && payload[pos] !== 0) {
                pos += 1;
              }
              pos += 1;
            }
            if (pos < payload.length) {
              const imgBytes = payload.subarray(pos);
              if (imgBytes.length > 32) {
                result.cover = `data:${mime};base64,${uint8ToBase64(imgBytes)}`;
              }
            }
          }

          if (result.title && result.artist && result.album && (!includeCover || result.cover)) {
            break;
          }
          offset += 10 + frameSize;
        }
      }
    }

    // ID3v1 tail fallback (last 128 bytes: "TAG") when ID3v2 lacks title or artist
    if ((!result.title || !result.artist) && blob.size >= 128) {
      const tailBuf = await blob.slice(blob.size - 128, blob.size).arrayBuffer();
      const tail = new Uint8Array(tailBuf);
      if (tail[0] === 0x54 && tail[1] === 0x41 && tail[2] === 0x47) {
        if (!result.title) {
          const t = decodeId3Bytes(tail.subarray(3, 33), 0);
          if (t) result.title = t;
        }
        if (!result.artist) {
          const a = decodeId3Bytes(tail.subarray(33, 63), 0);
          if (a) result.artist = a;
        }
        if (!result.album) {
          const al = decodeId3Bytes(tail.subarray(63, 93), 0);
          if (al) result.album = al;
        }
      }
    }
  } catch {}

  return result;
}

function openMusicDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(TRACKS_STORE)) {
          db.createObjectStore(TRACKS_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(HANDLES_STORE)) {
          db.createObjectStore(HANDLES_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveTrackRecordsBatch(records: StoredMusicRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await openMusicDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TRACKS_STORE, 'readwrite');
      const store = tx.objectStore(TRACKS_STORE);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function saveDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openMusicDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HANDLES_STORE, 'readwrite');
      tx.objectStore(HANDLES_STORE).put({ key: 'root_audio_dir', handle });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function getSavedDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  const db = await openMusicDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HANDLES_STORE, 'readonly');
      const req = tx.objectStore(HANDLES_STORE).get('root_audio_dir');
      req.onsuccess = () => resolve(req.result?.handle || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function removeSavedDeviceMusic(trackId: string): Promise<void> {
  if (trackId.startsWith('builtin-')) {
    hideBuiltInTrack(trackId);
    return;
  }
  const db = await openMusicDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TRACKS_STORE, 'readwrite');
      tx.objectStore(TRACKS_STORE).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getSavedDeviceMusicBlob(trackId: string): Promise<Blob | null> {
  if (!trackId || trackId.startsWith('builtin-')) {
    return null;
  }
  const db = await openMusicDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TRACKS_STORE, 'readonly');
      const req = tx.objectStore(TRACKS_STORE).get(trackId);
      req.onsuccess = () => {
        const rec = req.result as StoredMusicRecord | undefined;
        resolve(rec?.blob instanceof Blob ? rec.blob : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

// Check READ_MEDIA_AUDIO (Android 13+) / READ_EXTERNAL_STORAGE (older Android) or browser grant state
export function hasReadMediaAudioPermission(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.AndroidMediaStore?.hasAudioPermission) {
    try {
      return Boolean(window.AndroidMediaStore.hasAudioPermission());
    } catch {}
  }
  if (window.Android?.hasAudioPermission) {
    try {
      return Boolean(window.Android.hasAudioPermission());
    } catch {}
  }
  return localStorage.getItem('nugget_read_media_audio_granted') === 'true';
}

export function grantBrowserMediaPermission(): void {
  if (typeof window === 'undefined') return;
  resetHiddenBuiltInTracks();
  localStorage.setItem('nugget_read_media_audio_granted', 'true');
}

export function openAppMediaPermissionSettings(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.AndroidMediaStore?.openAppSettings) {
      window.AndroidMediaStore.openAppSettings();
      return true;
    }
    if (window.Android?.openAppSettings) {
      window.Android.openAppSettings();
      return true;
    }
  } catch {}
  return false;
}

// Agar Lark Player installed hai to kholo, nahi to Play Store kholo
export function openLarkPlayer(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.AndroidMediaStore?.openLarkPlayer) {
      window.AndroidMediaStore.openLarkPlayer();
      return;
    }
    if (window.Android?.openLarkPlayer) {
      window.Android.openLarkPlayer();
      return;
    }
  } catch {}

  const playStoreFallbackUrl =
    'https://play.google.com/store/apps/details?id=com.lark.player';
  const isAndroidBrowser =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
  const targetUrl = isAndroidBrowser
    ? `intent://#Intent;package=com.lark.player;S.browser_fallback_url=${encodeURIComponent(
        playStoreFallbackUrl
      )};end`
    : playStoreFallbackUrl;

  const link = document.createElement('a');
  link.href = targetUrl;
  link.rel = 'noopener noreferrer';
  if (!isAndroidBrowser) {
    link.target = '_blank';
  }
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function requestReadMediaAudioPermission(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.AndroidMediaStore?.requestAudioPermission) {
      const res = window.AndroidMediaStore.requestAudioPermission();
      const granted = res === true || res === 'granted' || res === 'true';
      if (granted) {
        localStorage.setItem('nugget_read_media_audio_granted', 'true');
      }
      return granted;
    }
    if (window.Android?.requestReadMediaAudioPermission) {
      const granted = Boolean(window.Android.requestReadMediaAudioPermission());
      if (granted) {
        localStorage.setItem('nugget_read_media_audio_granted', 'true');
      }
      return granted;
    }
  } catch {}
  return false;
}

// 1. Pehle permission check karo
export async function checkAudioPermission(): Promise<{ granted: boolean }> {
  return { granted: hasReadMediaAudioPermission() };
}

// 2. System ka Allow wala popup trigger karo aur result return karo
export function requestAudioPermission(): Promise<{
  granted: boolean;
  suppressedByOs?: boolean;
}> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve({ granted: false });
      return;
    }

    if (hasReadMediaAudioPermission()) {
      localStorage.setItem('nugget_read_media_audio_granted', 'true');
      resolve({ granted: true });
      return;
    }

    if (isAndroidNativeMediaBridgeAvailable()) {
      const startedAt = Date.now();
      let settled = false;

      const cleanup = () => {
        window.removeEventListener('android-audio-permission-result', onResult);
        document.removeEventListener('visibilitychange', onVisible);
      };

      const finish = (granted: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        cleanup();
        if (granted) {
          localStorage.setItem('nugget_read_media_audio_granted', 'true');
          resolve({ granted: true });
          return;
        }
        const elapsedMs = Date.now() - startedAt;
        const rationale =
          window.AndroidMediaStore?.shouldShowPermissionRationale?.() ?? true;
        resolve({
          granted: false,
          suppressedByOs: elapsedMs < 250 && !rationale,
        });
      };

      const onResult = (ev: Event) => {
        const detail = (ev as CustomEvent<{ granted?: boolean }>).detail;
        finish(Boolean(detail?.granted) || hasReadMediaAudioPermission());
      };

      const onVisible = () => {
        if (document.visibilityState === 'visible' && hasReadMediaAudioPermission()) {
          finish(true);
        }
      };

      const timeoutId = setTimeout(() => {
        finish(hasReadMediaAudioPermission());
      }, 60000);

      window.addEventListener('android-audio-permission-result', onResult);
      document.addEventListener('visibilitychange', onVisible);

      const immediate = requestReadMediaAudioPermission();
      if (immediate) {
        finish(true);
      }
      return;
    }

    resolve({ granted: false });
  });
}

export function parseAndroidRawArray(parsed: AndroidRawTrack[]): LocalMusicTrack[] {
  if (!Array.isArray(parsed)) return [];

  const allSongs: LocalMusicTrack[] = [];
  for (const item of parsed) {
    const filePath = item.path || item.data || '';
    const rawName = filePath.split('/').pop() || 'Unknown Song';
    const fallback = parseFilenameTitleAndArtist(rawName);
    const title = repairSongText(item.title, fallback.title) || fallback.title;
    const artist = repairSongText(item.artist, fallback.artist) || fallback.artist;
    const { folderName, folderPath } = extractFolderInfo(filePath);
    const album = repairSongText(item.album, folderName) || folderName;
    const durationMs = Number(item.duration) || 0;
    const mimeType = item.mimeType || item.mime_type || undefined;
    const isMusicFlag = item.isMusic ?? item.is_music ?? 1;

    if (!isMusicSelectionMatch(title, filePath, durationMs, isMusicFlag, mimeType)) {
      continue;
    }

    // Prefer streamable HTTPS WebView URL (intercepted by MainActivity shouldInterceptRequest) over raw content:// URI
    const audioUrl =
      (item.url && /^https?:\/\//i.test(item.url) ? item.url : null) ||
      item.url ||
      item.uri ||
      filePath;
    if (!audioUrl) continue;

    const rawDate = item.dateAdded ?? item.date_added ?? 0;
    // Android MediaStore DATE_ADDED is in seconds; normalize to ms
    const dateAdded =
      rawDate > 0 && rawDate < 10000000000 ? rawDate * 1000 : rawDate || Date.now();

    const stableId = item.id
      ? `ms-${item.id}`
      : `ms-${filePath || title}`;

    const isMp3 =
      Boolean(item.isMp3) ||
      isMp3Track({ path: filePath, title, mimeType });

    const albumId = item.albumId ?? item.album_id;
    // Initial query me Cover nahi maangte — cover UI me screen pe dikhne par lazily load hoga
    const cover = item.cover || item.albumArtUri || undefined;

    allSongs.push({
      id: stableId,
      title,
      artist,
      album,
      albumId:
        albumId !== undefined && albumId !== null && String(albumId).trim() !== ''
          ? albumId
          : undefined,
      cover,
      path: filePath || `/storage/emulated/0/Music/${rawName}`,
      folderName,
      folderPath,
      durationMs,
      dateAdded,
      audioUrl,
      mimeType,
      isMp3,
      sizeBytes: typeof item.size === 'number' ? item.size : undefined,
      source: 'mediastore',
    });
  }

  allSongs.sort((a, b) => b.dateAdded - a.dateAdded);
  return allSongs;
}

function parseAndroidRawTracks(rawJson: string | undefined): LocalMusicTrack[] {
  if (!rawJson) return [];
  const parsed = JSON.parse(rawJson) as AndroidRawTrack[];
  return parseAndroidRawArray(parsed);
}

// MediaStore.getVersion() check — Agar version same hai, to naya scan karna hi nahi hai
const MEDIASTORE_VERSION_KEY = 'nugget_mediastore_version_v1';

export function getNativeMediaStoreVersionSync(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.AndroidMediaStore?.getVersion?.();
    if (!raw) return null;
    if (raw.trim().startsWith('{')) {
      const parsed = JSON.parse(raw) as { version?: string };
      return parsed.version || null;
    }
    return raw;
  } catch {
    return null;
  }
}

// Fast paginated MediaStore query (50-50 karke: LIMIT + OFFSET / page = 1, limit = 50)
export function queryAndroidMediaStoreSongsPage(
  limit = 50,
  offset = 0
): { songs: LocalMusicTrack[]; hasMore: boolean; total: number } {
  if (typeof window === 'undefined') {
    return { songs: [], hasMore: false, total: 0 };
  }
  try {
    if (window.AndroidMediaStore?.getSongsPaged) {
      const raw = window.AndroidMediaStore.getSongsPaged(limit, offset);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          songs?: AndroidRawTrack[];
          hasMore?: boolean;
          total?: number;
        };
        const songs = parseAndroidRawArray(parsed.songs || []);
        if (songs.length > 0 || !window.AndroidMediaStore.getSongs) {
          return {
            songs,
            hasMore: Boolean(parsed.hasMore),
            total: Number(parsed.total) || offset + songs.length,
          };
        }
      }
    }

    if (window.AndroidMediaStore?.getSongsPaged) {
      const raw = window.AndroidMediaStore.getSongsPaged(limit, offset);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          songs?: AndroidRawTrack[];
          hasMore?: boolean;
          total?: number;
        };
        const songs = parseAndroidRawArray(parsed.songs || []);
        const rawLen = Array.isArray(parsed.songs) ? parsed.songs.length : songs.length;
        return {
          songs,
          hasMore: parsed.hasMore ?? rawLen === limit,
          total: Number(parsed.total) || songs.length,
        };
      }
    }

    const pageNumber = Math.floor(Math.max(0, offset) / Math.max(1, limit)) + 1;
    if (window.AndroidMediaStore?.getSongs && offset % limit === 0) {
      const raw = window.AndroidMediaStore.getSongs(pageNumber, limit);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          songs?: AndroidRawTrack[];
          hasMore?: boolean;
          total?: number;
        };
        const songs = parseAndroidRawArray(parsed.songs || []);
        return {
          songs,
          hasMore: Boolean(parsed.hasMore),
          total: Number(parsed.total) || songs.length,
        };
      }
    }

    if (window.AndroidMediaStore?.querySongsPage) {
      const raw = window.AndroidMediaStore.querySongsPage(limit, offset);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          songs?: AndroidRawTrack[];
          hasMore?: boolean;
          total?: number;
        };
        const songs = parseAndroidRawArray(parsed.songs || []);
        return {
          songs,
          hasMore: Boolean(parsed.hasMore),
          total: Number(parsed.total) || songs.length,
        };
      }
    }

    const queryJson = JSON.stringify({
      ...MEDIASTORE_ALL_SONGS_QUERY,
      limit,
      offset,
    });
    const rawJson =
      window.AndroidMediaStore?.queryAllSongs?.(queryJson) ||
      window.AndroidMediaStore?.queryMusicFiles?.() ||
      window.AndroidMediaStore?.getMusicFiles?.() ||
      window.Android?.getMusicFiles?.();

    const parsedArr = rawJson ? (JSON.parse(rawJson) as AndroidRawTrack[]) : [];
    const songs = parseAndroidRawArray(parsedArr);
    return {
      songs,
      hasMore: parsedArr.length >= limit,
      total: songs.length,
    };
  } catch {
    return { songs: [], hasMore: false, total: 0 };
  }
}

export function queryAndroidMediaStoreSongs(
  page = 1,
  limit = 50
): { songs: LocalMusicTrack[]; page: number; hasMore: boolean; total: number } {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.max(1, Math.floor(limit));
  const offset = (safePage - 1) * safeLimit;
  const res = queryAndroidMediaStoreSongsPage(safeLimit, offset);
  return {
    ...res,
    page: safePage,
  };
}

// 1. Query MediaStore.Audio.Media.EXTERNAL_CONTENT_URI via Android bridge
export function queryAndroidMediaStoreAllSongs(limit = 50, offset = 0): LocalMusicTrack[] {
  return queryAndroidMediaStoreSongsPage(limit, offset).songs;
}

export function queryAndroidMediaStoreMp3Songs(): LocalMusicTrack[] {
  if (typeof window === 'undefined') return [];
  try {
    if (window.AndroidMediaStore?.queryAllMp3Songs) {
      return parseAndroidRawTracks(window.AndroidMediaStore.queryAllMp3Songs());
    }
    return queryAndroidMediaStoreAllSongs(50, 0).filter((t) => isMp3Track(t));
  } catch {
    return [];
  }
}

async function walkDirectoryRecursively(
  dirHandle: FileSystemDirectoryHandle,
  parentPath: string,
  collected: { file: File; fullPath: string }[]
): Promise<void> {
  const iter = (
    dirHandle as unknown as {
      values: () => AsyncIterable<FileSystemHandle>;
    }
  ).values?.();
  if (!iter) return;

  for await (const entry of iter) {
    const entryPath = `${parentPath}/${entry.name}`;
    if (entry.kind === 'file') {
      if (/\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(entry.name)) {
        try {
          const file = await (entry as FileSystemFileHandle).getFile();
          collected.push({ file, fullPath: entryPath });
        } catch {}
      }
    } else if (entry.kind === 'directory') {
      // Skip hidden/system/ringtone folders immediately for speed
      if (
        !entry.name.startsWith('.') &&
        entry.name.toLowerCase() !== 'android' &&
        !/^(ringtones?|notifications?|alarms?|ui[_-]?sounds?)$/i.test(entry.name)
      ) {
        await walkDirectoryRecursively(
          entry as FileSystemDirectoryHandle,
          entryPath,
          collected
        );
      }
    }
  }
}

// Convert File objects from any folder into flat allSongs[] sorted by DATE_ADDED DESC
export async function importDeviceMusicFiles(
  fileList: FileList | File[],
  customPaths?: string[]
): Promise<{ added: LocalMusicTrack[]; skippedNonMusicCount: number }> {
  const files = Array.from(fileList);
  const added: LocalMusicTrack[] = [];
  const recordsToSave: StoredMusicRecord[] = [];
  let skippedNonMusicCount = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const isAudioMime =
      file.type.startsWith('audio/') ||
      /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(file.name);
    if (!isAudioMime) continue;

    const relPath =
      customPaths?.[i] ||
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      `/storage/emulated/0/Music/${file.name}`;
    const normalizedPath = relPath.startsWith('/')
      ? relPath
      : `/storage/emulated/0/${relPath}`;

    const tempUrl = URL.createObjectURL(file);
    // Pehle query/import me Duration aur Cover mat maango
    const durationMs = 0;

    const id3 = await parseId3Metadata(file, false);
    const fallback = parseFilenameTitleAndArtist(file.name);
    const { folderName, folderPath } = extractFolderInfo(normalizedPath);

    const title = repairSongText(id3.title, fallback.title) || fallback.title;
    const artist = repairSongText(id3.artist, fallback.artist) || fallback.artist;
    const album = repairSongText(id3.album, folderName) || folderName;

    // Enforce IS_MUSIC != 0 OR MP3 files (>10s or MP3 with unknown duration)
    if (!isMusicSelectionMatch(title, normalizedPath, durationMs, 1, file.type)) {
      URL.revokeObjectURL(tempUrl);
      skippedNonMusicCount += 1;
      continue;
    }

    const dateAdded = Date.now() + (files.length - i);
    const id = `song-${normalizedPath}-${file.size}-${file.lastModified}`;
    const isMp3 = isMp3Track({ path: normalizedPath, title: file.name, mimeType: file.type });

    recordsToSave.push({
      id,
      title,
      artist,
      album,
      cover: id3.cover,
      path: normalizedPath,
      folderName,
      folderPath,
      durationMs,
      dateAdded,
      blob: file,
    });

    added.push({
      id,
      title,
      artist,
      album,
      cover: id3.cover,
      path: normalizedPath,
      folderName,
      folderPath,
      durationMs,
      dateAdded,
      audioUrl: tempUrl,
      mimeType: file.type || (isMp3 ? 'audio/mpeg' : undefined),
      isMp3,
      sizeBytes: file.size,
      source: 'storage',
    });
  }

  await saveTrackRecordsBatch(recordsToSave);
  localStorage.setItem('nugget_read_media_audio_granted', 'true');

  // Sort by DATE_ADDED DESC
  added.sort((a, b) => b.dateAdded - a.dateAdded);
  return { added, skippedNonMusicCount };
}

// One-tap whole-storage recursive scan (walks all subfolders automatically -> flat allSongs[])
export async function scanEntireStorageOnce(): Promise<{
  songs: LocalMusicTrack[];
  skippedCount: number;
  usedDirectoryPicker: boolean;
}> {
  requestReadMediaAudioPermission();

  const bridgeTracks = queryAndroidMediaStoreAllSongs();
  if (bridgeTracks.length > 0) {
    return {
      songs: bridgeTracks,
      skippedCount: 0,
      usedDirectoryPicker: true,
    };
  }

  if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
    try {
      const dirHandle = await window.showDirectoryPicker({
        id: 'nugget_media_audio_root',
        mode: 'read',
      });
      await saveDirectoryHandle(dirHandle);
      grantBrowserMediaPermission();
      const collected: { file: File; fullPath: string }[] = [];
      await walkDirectoryRecursively(
        dirHandle,
        `/storage/emulated/0/${dirHandle.name}`,
        collected
      );
      const { added, skippedNonMusicCount } = await importDeviceMusicFiles(
        collected.map((c) => c.file),
        collected.map((c) => c.fullPath)
      );
      const all = await refreshAllDeviceSongs();
      return {
        songs: all.length > 0 ? all : added,
        skippedCount: skippedNonMusicCount,
        usedDirectoryPicker: true,
      };
    } catch {
      return { songs: [], skippedCount: 0, usedDirectoryPicker: false };
    }
  }

  return { songs: [], skippedCount: 0, usedDirectoryPicker: false };
}

const MEDIASTORE_SONG_CACHE_KEY = 'nugget_mediastore_song_cache_v1';

export function saveCachedSongsToLocalDB(songs: LocalMusicTrack[]): void {
  if (typeof window === 'undefined') return;
  try {
    const cacheable = songs
      .filter((s) => s.id && !s.id.startsWith('builtin-') && !s.audioUrl.startsWith('blob:'))
      .slice(0, 200);
    localStorage.setItem(MEDIASTORE_SONG_CACHE_KEY, JSON.stringify(cacheable));
  } catch {}
}

export function getCachedMediaStoreSongsSync(): LocalMusicTrack[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(MEDIASTORE_SONG_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalMusicTrack[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// 0.1 sec me: Purani Cached List dikh jaye (Native Room DB se)
export function getCachedSongsFromRoomSync(
  page = 1,
  limit = 50
): { songs: LocalMusicTrack[]; hasMore: boolean; total: number } {
  if (typeof window === 'undefined') {
    return { songs: [], hasMore: false, total: 0 };
  }
  try {
    if (window.AndroidMediaStore?.getCachedSongs) {
      const raw = window.AndroidMediaStore.getCachedSongs(page, limit);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          songs?: AndroidRawTrack[];
          hasMore?: boolean;
          total?: number;
        };
        const songs = parseAndroidRawArray(parsed.songs || []);
        return {
          songs,
          hasMore: Boolean(parsed.hasMore),
          total: Number(parsed.total) || songs.length,
        };
      }
    }
  } catch {}
  const fallback = getCachedMediaStoreSongsSync();
  const start = Math.max(0, (page - 1) * limit);
  const sliced = fallback.slice(start, start + limit);
  return {
    songs: sliced,
    hasMore: fallback.length > start + sliced.length,
    total: fallback.length,
  };
}

// Fast startup helper: reads Room DB cached list + localStorage + IndexedDB + built-in tracks TURANT without scanning MediaStore
export async function getSavedIdbAndBuiltInSongs(): Promise<LocalMusicTrack[]> {
  const roomPage = getCachedSongsFromRoomSync(1, 50);
  const cachedNative =
    roomPage.songs.length > 0 ? roomPage.songs : getCachedMediaStoreSongsSync();
  const builtInTracks = getBuiltInMusicTracks();
  const db = await openMusicDb();
  if (!db) {
    const mergedMap = new Map<string, LocalMusicTrack>();
    [...cachedNative, ...builtInTracks].forEach((s) => mergedMap.set(s.id, s));
    return Array.from(mergedMap.values());
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TRACKS_STORE, 'readonly');
      const req = tx.objectStore(TRACKS_STORE).getAll();
      req.onsuccess = () => {
        const records = (req.result || []) as StoredMusicRecord[];
        const savedTracks: LocalMusicTrack[] = records
          .filter((r) => isMusicSelectionMatch(r.title, r.path, r.durationMs, 1))
          .map((r) => {
            const rawName = (r.path || '').split('/').pop() || r.title || 'Unknown Song';
            const fallback = parseFilenameTitleAndArtist(rawName);
            const cleanTitle = repairSongText(r.title, fallback.title) || fallback.title;
            const cleanArtist = repairSongText(r.artist, fallback.artist) || 'Unknown Artist';
            const cleanAlbum =
              repairSongText(r.album, r.folderName || 'Unknown Album') || 'Unknown Album';
            return {
              id: r.id,
              title: cleanTitle,
              artist: cleanArtist,
              album: cleanAlbum,
              cover: r.cover,
              path: r.path,
              folderName: r.folderName || 'Music',
              folderPath: r.folderPath || '/storage/emulated/0/Music',
              durationMs: r.durationMs,
              dateAdded: r.dateAdded || 0,
              audioUrl: URL.createObjectURL(r.blob),
              mimeType: r.blob.type || undefined,
              isMp3: isMp3Track({ path: r.path, title: cleanTitle, mimeType: r.blob.type }),
              sizeBytes: r.blob.size,
              source: 'storage' as const,
            };
          });

        const mergedMap = new Map<string, LocalMusicTrack>();
        [...cachedNative, ...savedTracks, ...builtInTracks].forEach((song) => {
          mergedMap.set(song.id, song);
        });
        const all = Array.from(mergedMap.values());
        all.sort((a, b) => {
          const aIsBuiltIn = a.id.startsWith('builtin-') ? 1 : 0;
          const bIsBuiltIn = b.id.startsWith('builtin-') ? 1 : 0;
          if (aIsBuiltIn !== bIsBuiltIn) return aIsBuiltIn - bIsBuiltIn;
          return b.dateAdded - a.dateAdded;
        });
        resolve(all);
      };
      req.onerror = () => resolve([...cachedNative, ...builtInTracks]);
    } catch {
      resolve([...cachedNative, ...builtInTracks]);
    }
  });
}

// 1. TURANT - Pehle apni purani list dikha do (Cache)
export const getFromLocalDB = getSavedIdbAndBuiltInSongs;

// 2. CHUPKE SE - Peeche se MediaStore check, naya gaana aaya to chupke se Room DB + UI me add
export function checkForNewSongsInBackground(
  onNewSongsFound?: (updatedSongs: LocalMusicTrack[]) => void
): () => void {
  let cancelled = false;

  const handleNativeSyncEvent = () => {
    if (cancelled) return;
    void getFromLocalDB().then((fullList) => {
      if (!cancelled && fullList.length > 0) {
        onNewSongsFound?.(fullList);
      }
    });
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('android-mediastore-sync', handleNativeSyncEvent);
  }

  const runCheck = () => {
    if (cancelled || !hasReadMediaAudioPermission()) return;
    if (!isAndroidNativeMediaBridgeAvailable()) return;

    const currentVersion = getNativeMediaStoreVersionSync();
    const savedVersion = localStorage.getItem(MEDIASTORE_VERSION_KEY);
    const cached = getCachedMediaStoreSongsSync();
    if (
      currentVersion &&
      savedVersion === currentVersion &&
      cached.length > 0
    ) {
      // Agar version same hai, to naya scan karna hi nahi hai
      return;
    }

    if (window.AndroidMediaStore?.syncMediaStoreInBackground) {
      try {
        window.AndroidMediaStore.syncMediaStoreInBackground();
        if (currentVersion) {
          localStorage.setItem(MEDIASTORE_VERSION_KEY, currentVersion);
        }
        return;
      } catch {}
    }

    const cachedIds = new Set(cached.map((s) => s.id));
    const page = queryAndroidMediaStoreSongs(1, 50);
    if (cancelled || page.songs.length === 0) return;
    if (currentVersion) {
      localStorage.setItem(MEDIASTORE_VERSION_KEY, currentVersion);
    }

    const hasDiff =
      page.songs.some((s) => !cachedIds.has(s.id)) ||
      (cached.length === 0 && page.songs.length > 0);

    if (hasDiff) {
      const mergedMap = new Map<string, LocalMusicTrack>();
      [...page.songs, ...cached].forEach((s) => mergedMap.set(s.id, s));
      const mergedNative = Array.from(mergedMap.values()).sort(
        (a, b) => (b.dateAdded || 0) - (a.dateAdded || 0)
      );
      saveCachedSongsToLocalDB(mergedNative);
      void getFromLocalDB().then((fullList) => {
        if (!cancelled) {
          onNewSongsFound?.(fullList);
        }
      });
    }
  };

  const idleWindow = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof idleWindow.requestIdleCallback === 'function') {
    const idleId = idleWindow.requestIdleCallback(runCheck, { timeout: 1800 });
    return () => {
      cancelled = true;
      idleWindow.cancelIdleCallback?.(idleId);
      if (typeof window !== 'undefined') {
        window.removeEventListener('android-mediastore-sync', handleNativeSyncEvent);
      }
    };
  }

  const timer = setTimeout(runCheck, 500);
  return () => {
    cancelled = true;
    clearTimeout(timer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('android-mediastore-sync', handleNativeSyncEvent);
    }
  };
}

// Called on Music Modal open or Refresh:
// Queries fast paginated MediaStore batch (50 songs per page) + IndexedDB songs (never crawls filesystem unless rescanDirectoryHandle=true)
export async function refreshAllDeviceSongs(options?: {
  limit?: number;
  offset?: number;
  rescanDirectoryHandle?: boolean;
}): Promise<LocalMusicTrack[]> {
  const limit = options?.limit ?? 50;
  const offset = options?.offset ?? 0;
  const nativeSongs = queryAndroidMediaStoreAllSongs(limit, offset);

  if (options?.rescanDirectoryHandle) {
    const savedHandle = await getSavedDirectoryHandle();
    if (savedHandle) {
      try {
        const perm = await (
          savedHandle as unknown as {
            queryPermission?: (opts: { mode: string }) => Promise<string>;
          }
        ).queryPermission?.({ mode: 'read' });
        if (perm === 'granted') {
          const collected: { file: File; fullPath: string }[] = [];
          await walkDirectoryRecursively(
            savedHandle,
            `/storage/emulated/0/${savedHandle.name}`,
            collected
          );
          if (collected.length > 0) {
            await importDeviceMusicFiles(
              collected.map((c) => c.file),
              collected.map((c) => c.fullPath)
            );
          }
        }
      } catch {}
    }
  }

  const savedAndBuiltIn = offset === 0 ? await getSavedIdbAndBuiltInSongs() : [];
  const mergedMap = new Map<string, LocalMusicTrack>();
  [...nativeSongs, ...savedAndBuiltIn].forEach((song) => {
    mergedMap.set(song.id, song);
  });

  const allSongs = Array.from(mergedMap.values());
  allSongs.sort((a, b) => {
    const aIsBuiltIn = a.id.startsWith('builtin-') ? 1 : 0;
    const bIsBuiltIn = b.id.startsWith('builtin-') ? 1 : 0;
    if (aIsBuiltIn !== bIsBuiltIn) return aIsBuiltIn - bIsBuiltIn;
    return b.dateAdded - a.dateAdded;
  });
  return allSongs;
}

export const loadSavedDeviceMusic = getSavedIdbAndBuiltInSongs;
