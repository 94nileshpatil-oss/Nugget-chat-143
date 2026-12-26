import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  type UploadTask,
} from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  Chatroom,
  CoinPurchaseRequest,
  CoinPurchaseStatus,
  DirectMessage,
  Message,
  PkBattleDurationSec,
  PkBattleSession,
  PkBattleStatus,
  RoomBlockedUser,
  RoomCoHost,
  RoomUserReport,
  Seat,
  SeatRequest,
  ShakeMessage,
  ShakeSession,
  User,
  UserPost,
  UserPostComment,
} from '../types';
import { getRoomIdCandidateList } from './roomLinkUtils';
import {
  hasUserCreatedPublicRoom,
  isAppOfficialUser,
  isPrivateCoupleRoom,
} from './userUtils';
import {
  mergeAndPruneOwnedFrames24h,
  normalizeUserFrames24h,
  resolveNormalizedEquippedFrameToken,
} from './frameAssets';
import {
  mergeAndPruneOwnedThemes24h,
  normalizeUserThemes24h,
  resolveActiveRoomThemeToken,
  resolveNormalizedEquippedThemeToken,
} from './roomThemeAssets';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function initFirestoreWithOfflinePersistence() {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(
        app,
        {
          localCache: memoryLocalCache(),
          experimentalForceLongPolling: true,
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

function initPersistentAuth() {
  try {
    return initializeAuth(app, {
      persistence: [browserLocalPersistence, indexedDBLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const db = initFirestoreWithOfflinePersistence();
export const auth = initPersistentAuth();
export const storage = getStorage(app);
storage.maxUploadRetryTime = 10000;
storage.maxOperationRetryTime = 8000;

let storageBucketAvailablePromise: Promise<boolean> | null = null;

export function checkFirebaseStorageBucketAvailable(): Promise<boolean> {
  if (storageBucketAvailablePromise) {
    return storageBucketAvailablePromise;
  }
  const bucket = firebaseConfig.storageBucket;
  if (!bucket) {
    storageBucketAvailablePromise = Promise.resolve(false);
    return storageBucketAvailablePromise;
  }
  storageBucketAvailablePromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const endpoint = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?maxResults=1`;
      const res = await fetch(endpoint, {
        method: 'GET',
        signal: controller.signal,
      });
      if (res.status === 404) {
        return false;
      }
      return res.status === 200 || res.status === 401 || res.status === 403;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  })();
  return storageBucketAvailablePromise;
}

export const PRIMARY_ADMIN_EMAIL = '94nileshpatil07@gmail.com';
export const PRIMARY_ADMIN_EMAILS = [
  '94nileshpatil07@gmail.com',
  '94nileshpatil@gmail.com',
] as const;

export function isPrimaryAdminIdentity(
  email?: string | null,
  providerData?: readonly { email?: string | null }[] | null
): boolean {
  const candidates: string[] = [];
  if (email) candidates.push(email.trim().toLowerCase());
  if (Array.isArray(providerData)) {
    for (const p of providerData) {
      if (p?.email) candidates.push(p.email.trim().toLowerCase());
    }
  }
  return candidates.some((e) =>
    (PRIMARY_ADMIN_EMAILS as readonly string[]).includes(e)
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function sanitizeFirestoreId(raw: string, fallback = 'item-1'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function computeDeterministicNumericId(
  uid: string,
  email?: string | null,
  providerData?: readonly { email?: string | null }[] | null
): string {
  if (isPrimaryAdminIdentity(email, providerData)) {
    return '187959';
  }
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash << 5) - hash + uid.charCodeAt(i);
    hash |= 0;
  }
  return String(Math.abs(hash % 900000) + 100000);
}

export interface PublicFirestoreUser {
  id: string;
  uid: string;
  numericId: string;
  name: string;
  avatar: string;
  level: number;
  role: 'user' | 'admin' | 'co-host';
  coins: number;
  equippedFrame: string | null;
  equippedBubble: string | null;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function stripLoneSurrogates(input: string): string {
  return input.replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    ''
  );
}

function truncateUnicodeSafe(
  input: string,
  maxUtf16Units: number,
  maxUtf8Bytes: number
): string {
  const clean = stripLoneSurrogates(input);
  const encoder = new TextEncoder();
  let out = '';
  let byteCount = 0;
  for (const ch of clean) {
    const chBytes = encoder.encode(ch).length;
    if (out.length + ch.length > maxUtf16Units || byteCount + chBytes > maxUtf8Bytes) {
      break;
    }
    out += ch;
    byteCount += chBytes;
  }
  return out;
}

function safeNonEmptyString(
  val: unknown,
  maxLen: number,
  fallback: string,
  maxUtf8BytesOverride?: number
): string {
  const raw = typeof val === 'string' ? stripLoneSurrogates(val) : '';
  const chosen = raw.trim().length > 0 ? raw : fallback;
  const maxBytes =
    typeof maxUtf8BytesOverride === 'number' && maxUtf8BytesOverride > 0
      ? maxUtf8BytesOverride
      : Math.max(maxLen * 2 + 64, 480);
  const truncated = truncateUnicodeSafe(chosen, maxLen, maxBytes);
  if (truncated.trim().length > 0) return truncated;
  return truncateUnicodeSafe(fallback, maxLen, maxBytes) || fallback;
}

function hasVerifiedOrGoogleProviderToken(tokenRes: {
  claims?: Record<string, unknown>;
  signInProvider?: string | null;
}): boolean {
  if (tokenRes.claims?.email_verified === true) return true;
  if (tokenRes.signInProvider === 'google.com') return true;
  return Boolean(
    auth.currentUser?.providerData?.some((p) => p?.providerId === 'google.com')
  );
}

function safeUrlString(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val === 'string' && val.length <= maxLen) {
    return val;
  }
  return fallback.slice(0, maxLen);
}

function isRawBase64DataUri(val: unknown): boolean {
  return typeof val === 'string' && val.trim().toLowerCase().startsWith('data:');
}

export const MAX_DP_IMAGE_BYTES = 500 * 1024; // Strict 500 KB max limit

function encodeCanvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas JPEG encoding failed'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

function loadHtmlImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Compresses any image File/Blob or base64 data URI into a JPEG Blob strictly <= 500 KB.
 */
export async function compressImageBlobMax500KB(
  input: Blob | string,
  kind: 'front' | 'back',
  maxBytes: number = MAX_DP_IMAGE_BYTES
): Promise<Blob> {
  let sourceBlob: Blob;
  if (typeof input === 'string') {
    const res = await fetch(input);
    sourceBlob = await res.blob();
  } else {
    sourceBlob = input;
  }

  // Fast-path if already a valid JPEG within the 500 KB limit
  if (
    sourceBlob.type === 'image/jpeg' &&
    sourceBlob.size > 0 &&
    sourceBlob.size <= maxBytes
  ) {
    return sourceBlob;
  }

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await loadHtmlImageFromUrl(objectUrl);
    const maxW = kind === 'front' ? 720 : 1280;
    const maxH = 720;

    const srcW = Math.max(1, img.naturalWidth || img.width || maxW);
    const srcH = Math.max(1, img.naturalHeight || img.height || maxH);
    const baseScale = Math.min(1, maxW / srcW, maxH / srcH);

    let targetW = Math.max(64, Math.round(srcW * baseScale));
    let targetH = Math.max(64, Math.round(srcH * baseScale));

    const qualities = [0.85, 0.76, 0.66, 0.56, 0.46, 0.36];
    let lastBlob: Blob | null = null;

    for (let scaleAttempt = 0; scaleAttempt < 5; scaleAttempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable for compression');
      }

      ctx.fillStyle = '#1a1030';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const q of qualities) {
        const candidate = await encodeCanvasToJpegBlob(canvas, q);
        lastBlob = candidate;
        if (candidate.size <= maxBytes) {
          return candidate;
        }
      }

      targetW = Math.max(64, Math.round(targetW * 0.8));
      targetH = Math.max(64, Math.round(targetH * 0.8));
    }

    if (lastBlob) {
      return lastBlob;
    }
    return sourceBlob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageFileBeforeUpload(
  fileOrBlob: File | Blob,
  maxWidthOrHeight = 1080
): Promise<File> {
  const sourceFile =
    fileOrBlob instanceof File
      ? fileOrBlob
      : new File([fileOrBlob], `dp_${Date.now()}.jpg`, {
          type: fileOrBlob.type || 'image/jpeg',
        });

  try {
    return await imageCompression(sourceFile, {
      maxSizeMB: 0.5,
      maxWidthOrHeight,
      useWebWorker: true,
    });
  } catch {
    try {
      return await imageCompression(sourceFile, {
        maxSizeMB: 0.5,
        maxWidthOrHeight,
        useWebWorker: false,
      });
    } catch {
      return sourceFile;
    }
  }
}

export function createUserDpUploadTask(params: {
  blob: Blob;
  userId: string;
  kind: 'front' | 'back';
}): UploadTask {
  if (!auth.currentUser) {
    throw new Error('Please sign in before uploading your DP.');
  }
  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || params.userId, '');
  if (!safeUid) {
    throw new Error('Invalid authenticated user ID.');
  }
  const timestamp = Date.now();
  const objectPath =
    params.kind === 'back'
      ? `backDP/${safeUid}/${timestamp}.jpg`
      : `users/${safeUid}/frontDP_${timestamp}.jpg`;
  const targetRef = storageRef(storage, objectPath);
  return uploadBytesResumable(targetRef, params.blob, {
    contentType: 'image/jpeg',
    cacheControl: 'public,max-age=3600',
  });
}

const MAX_FIRESTORE_FRONT_DP_CHARS = 75000; // Crisp cropped Front DP, well under 250,000 limit in firestore.rules
const MAX_FIRESTORE_BACK_DP_CHARS = 140000; // Crisp cropped Back DP, well under 280,000 limit in firestore.rules
const MAX_FIRESTORE_FRONT_DP_RULE_LIMIT = 245000; // Safety margin under 250,000 rule limit
const MAX_FIRESTORE_BACK_DP_RULE_LIMIT = 275000; // Safety margin under 280,000 rule limit

export async function saveUserDpToFirestore(params: {
  userId: string;
  downloadURL: string;
  kind: 'front' | 'back';
  fallbackUser?: User;
}): Promise<void> {
  const { userId, downloadURL, kind, fallbackUser } = params;
  if (!auth.currentUser) {
    throw new Error('Please sign in before saving your DP.');
  }
  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || userId, '');
  if (!safeUid) {
    throw new Error('Invalid authenticated user ID.');
  }
  const userRef = doc(db, 'users', safeUid);
  const userPath = `users/${safeUid}`;

  try {
    const tokenRes = await auth.currentUser.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await auth.currentUser.getIdTokenResult(true);
    }
  } catch {
    // Proceed with active token if offline
  }

  try {
    const maxNewChars =
      kind === 'front' ? MAX_FIRESTORE_FRONT_DP_CHARS : MAX_FIRESTORE_BACK_DP_CHARS;
    const hardRuleLimit =
      kind === 'front' ? MAX_FIRESTORE_FRONT_DP_RULE_LIMIT : MAX_FIRESTORE_BACK_DP_RULE_LIMIT;
    const safeNewUrl =
      isRawBase64DataUri(downloadURL) && downloadURL.length > maxNewChars
        ? await encodeCompactDpDataUrl(downloadURL, kind)
        : downloadURL.slice(0, hardRuleLimit);

    const preSnap = await getDoc(userRef);
    const preData = preSnap.exists() ? (preSnap.data() as Record<string, unknown>) : null;

    // Pre-compact the OTHER DP field if an existing legacy doc stored oversized raw base64
    let preCompactedOtherFront: string | null = null;
    let preCompactedOtherBack: string | null = null;

    if (kind === 'back') {
      const rawExistingFront =
        typeof preData?.frontDP === 'string' && preData.frontDP.length > 0
          ? preData.frontDP
          : typeof preData?.avatar === 'string' && preData.avatar.length > 0
            ? preData.avatar
            : fallbackUser?.frontDP || fallbackUser?.avatar || '';
      if (
        isRawBase64DataUri(rawExistingFront) &&
        rawExistingFront.length > MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
      ) {
        try {
          preCompactedOtherFront = await encodeCompactDpDataUrl(rawExistingFront, 'front');
        } catch {
          preCompactedOtherFront = '';
        }
      }
    } else {
      const rawExistingBack =
        typeof preData?.backDP === 'string' && preData.backDP.length > 0
          ? preData.backDP
          : typeof preData?.coverPhoto === 'string' && preData.coverPhoto.length > 0
            ? preData.coverPhoto
            : fallbackUser?.backDP || fallbackUser?.coverPhoto || '';
      if (
        isRawBase64DataUri(rawExistingBack) &&
        rawExistingBack.length > MAX_FIRESTORE_BACK_DP_RULE_LIMIT
      ) {
        try {
          preCompactedOtherBack = await encodeCompactDpDataUrl(rawExistingBack, 'back');
        } catch {
          preCompactedOtherBack = '';
        }
      }
    }

    const isNileshAdmin = isPrimaryAdminIdentity(
      fallbackUser?.email || fallbackUser?.googleEmail || auth.currentUser.email,
      auth.currentUser.providerData
    );

    let tokenEmailVerified = false;
    try {
      const checkRes = await auth.currentUser.getIdTokenResult();
      tokenEmailVerified = checkRes.claims?.email_verified === true;
    } catch {
      tokenEmailVerified = auth.currentUser.emailVerified === true;
    }

    await enqueueUserProfileWrite(safeUid, async () => {
      const executeDpTx = async (opts: {
        includeBubbles: boolean;
        forceUserRoleOnCreate: boolean;
        allowPartialFastPath: boolean;
        replaceDocWithoutMerge?: boolean;
      }) => {
        await runTransaction(db, async (tx) => {
          const existingSnap = await tx.get(userRef);
          const existingData = existingSnap.exists()
            ? (existingSnap.data() as Record<string, unknown>)
            : null;

          const candidateName =
            typeof fallbackUser?.displayName === 'string' && fallbackUser.displayName.trim().length > 0
              ? fallbackUser.displayName
              : typeof existingData?.displayName === 'string' && existingData.displayName.trim().length > 0
                ? existingData.displayName
                : typeof existingData?.name === 'string' && existingData.name.trim().length > 0
                  ? existingData.name
                  : fallbackUser?.name || auth.currentUser?.displayName || 'Google User';
          const safeName = safeNonEmptyString(candidateName, 180, 'Google User');
          const fallbackAvatar = fallbackUser?.photoURL || auth.currentUser?.photoURL || '/default-avatar.png';

          const existingNumeric =
            typeof existingData?.numericId === 'string' && /^[0-9]{1,20}$/.test(existingData.numericId)
              ? existingData.numericId
              : fallbackUser?.numericId && /^[0-9]{1,20}$/.test(fallbackUser.numericId)
                ? fallbackUser.numericId
                : computeDeterministicNumericId(
                    safeUid,
                    fallbackUser?.email || fallbackUser?.googleEmail || auth.currentUser?.email,
                    auth.currentUser?.providerData
                  );

          const encoder = new TextEncoder();
          let resolvedFront: string;
          let resolvedAvatar: string;
          if (kind === 'front') {
            const cleanNewFront = stripLoneSurrogates(safeNewUrl);
            resolvedFront =
              cleanNewFront.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
              encoder.encode(cleanNewFront).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
                ? cleanNewFront
                : fallbackAvatar;
            resolvedAvatar = resolvedFront.length > 0 ? resolvedFront : fallbackAvatar;
          } else {
            const rawFront = stripLoneSurrogates(
              preCompactedOtherFront !== null
                ? preCompactedOtherFront
                : typeof existingData?.frontDP === 'string' && existingData.frontDP.length > 0
                  ? existingData.frontDP
                  : typeof existingData?.avatar === 'string' && existingData.avatar.length > 0
                    ? existingData.avatar
                    : fallbackUser?.frontDP || fallbackUser?.avatar || fallbackAvatar
            );
            resolvedFront =
              rawFront.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
              encoder.encode(rawFront).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
                ? rawFront
                : fallbackAvatar;
            resolvedAvatar = resolvedFront.length > 0 ? resolvedFront : fallbackAvatar;
          }

          let resolvedBack: string;
          if (kind === 'back') {
            const cleanNewBack = stripLoneSurrogates(safeNewUrl);
            resolvedBack =
              cleanNewBack.length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT &&
              encoder.encode(cleanNewBack).length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT
                ? cleanNewBack
                : '';
          } else {
            const rawBack = stripLoneSurrogates(
              preCompactedOtherBack !== null
                ? preCompactedOtherBack
                : typeof existingData?.backDP === 'string'
                  ? existingData.backDP
                  : typeof existingData?.coverPhoto === 'string'
                    ? existingData.coverPhoto
                    : fallbackUser?.backDP || fallbackUser?.coverPhoto || ''
            );
            resolvedBack =
              rawBack.length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT &&
              encoder.encode(rawBack).length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT
                ? rawBack
                : '';
          }

          const otherDpFitsRuleBounds =
            kind === 'front'
              ? (!('backDP' in (existingData ?? {})) ||
                  existingData?.backDP === null ||
                  (typeof existingData?.backDP === 'string' &&
                    existingData.backDP.length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT)) &&
                (!('coverPhoto' in (existingData ?? {})) ||
                  existingData?.coverPhoto === null ||
                  (typeof existingData?.coverPhoto === 'string' &&
                    existingData.coverPhoto.length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT))
              : (!('avatar' in (existingData ?? {})) ||
                  existingData?.avatar === null ||
                  (typeof existingData?.avatar === 'string' &&
                    existingData.avatar.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT)) &&
                (!('frontDP' in (existingData ?? {})) ||
                  existingData?.frontDP === null ||
                  (typeof existingData?.frontDP === 'string' &&
                    existingData.frontDP.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT));

          if (opts.allowPartialFastPath && existingData) {
            const dpUpdateFields: Record<string, unknown> =
              kind === 'front'
                ? {
                    avatar: resolvedAvatar,
                    frontDP: resolvedFront,
                    frontDPUpdatedAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  }
                : {
                    backDP: resolvedBack,
                    coverPhoto: resolvedBack,
                    backDPUpdatedAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  };
            tx.update(userRef, dpUpdateFields);
            return;
          }

          const resolvedRole: 'user' | 'admin' | 'co-host' = existingData
            ? existingData.role === 'admin' || existingData.role === 'co-host'
              ? existingData.role
              : 'user'
            : !opts.forceUserRoleOnCreate && isNileshAdmin && tokenEmailVerified
              ? 'admin'
              : 'user';

          const rawBio =
            typeof existingData?.bio === 'string'
              ? existingData.bio
              : typeof fallbackUser?.bio === 'string'
                ? fallbackUser.bio
                : '';
          const rawGender =
            existingData?.gender === 'male' ||
            existingData?.gender === 'female' ||
            existingData?.gender === 'secret'
              ? existingData.gender
              : fallbackUser?.gender === 'male' ||
                  fallbackUser?.gender === 'female' ||
                  fallbackUser?.gender === 'secret'
                ? fallbackUser.gender
                : 'secret';
          const rawAge =
            typeof existingData?.age === 'number' && Number.isFinite(existingData.age)
              ? clampInt(existingData.age, 13, 120, 22)
              : typeof fallbackUser?.age === 'number' && Number.isFinite(fallbackUser.age)
                ? clampInt(fallbackUser.age, 13, 120, 22)
                : 22;
          const rawCountrySource =
            typeof existingData?.country === 'string' && existingData.country.length > 0
              ? existingData.country
              : typeof fallbackUser?.country === 'string' && fallbackUser.country.length > 0
                ? fallbackUser.country
                : 'India';
          const rawCountry = truncateUnicodeSafe(rawCountrySource, 50, 56) || 'India';
          const rawFlagSource =
            typeof existingData?.countryFlag === 'string' && existingData.countryFlag.length > 0
              ? existingData.countryFlag
              : typeof fallbackUser?.countryFlag === 'string' && fallbackUser.countryFlag.length > 0
                ? fallbackUser.countryFlag
                : '🇮🇳';
          const rawFlag = truncateUnicodeSafe(rawFlagSource, 12, 28) || '🇮🇳';
          const rawLangSource =
            typeof existingData?.language === 'string' && existingData.language.length > 0
              ? existingData.language
              : typeof fallbackUser?.language === 'string' && fallbackUser.language.length > 0
                ? fallbackUser.language
                : 'Hindi (हिन्दी)';
          const rawLang = truncateUnicodeSafe(rawLangSource, 45, 56) || 'Hindi (हिन्दी)';
          const rawLevel =
            typeof existingData?.level === 'number' && Number.isFinite(existingData.level)
              ? clampInt(existingData.level, 1, 999, 1)
              : clampInt(fallbackUser?.level, 1, 999, 1);
          const rawCoins =
            typeof existingData?.coins === 'number' && Number.isFinite(existingData.coins)
              ? clampInt(existingData.coins, 0, 100000000, 0)
              : clampInt(fallbackUser?.coins, 0, 100000000, 0);
          const mergedOwnedFrames = sanitizeIdArray60(
            mergeAndPruneOwnedFrames24h(
              Array.isArray(existingData?.ownedFrames) ? (existingData.ownedFrames as unknown[]) : [],
              Array.isArray(fallbackUser?.ownedFrames) ? fallbackUser.ownedFrames : [],
              safeUid
            )
          );
          const candidateEquippedFrame =
            typeof existingData?.equippedFrame === 'string' && existingData.equippedFrame.length > 0
              ? existingData.equippedFrame
              : fallbackUser?.equippedFrame;
          const rawFrame = sanitizeOptId64(
            resolveNormalizedEquippedFrameToken(
              candidateEquippedFrame,
              mergedOwnedFrames,
              safeUid
            )
          );
          const rawBubble = sanitizeOptId64(
            typeof existingData?.equippedBubble === 'string' && existingData.equippedBubble.length > 0
              ? existingData.equippedBubble
              : fallbackUser?.equippedBubble
          );
          const mergedOwnedBubbles = sanitizeIdArray60([
            ...(Array.isArray(existingData?.ownedBubbles) ? (existingData.ownedBubbles as unknown[]) : []),
            ...(Array.isArray(fallbackUser?.ownedBubbles) ? fallbackUser.ownedBubbles : []),
          ]);
          saveLocalUserBubbleState(safeUid, rawBubble, mergedOwnedBubbles);
          const cachedThemes = loadLocalUserThemeState(safeUid);
          const mergedOwnedThemes = sanitizeIdArray60(
            mergeAndPruneOwnedThemes24h(
              Array.isArray(cachedThemes?.ownedThemes) ? cachedThemes.ownedThemes : [],
              [
                ...(Array.isArray(existingData?.ownedThemes)
                  ? (existingData.ownedThemes as unknown[])
                  : []),
                ...(Array.isArray(fallbackUser?.ownedThemes)
                  ? fallbackUser.ownedThemes
                  : []),
              ],
              safeUid
            )
          );
          const candidateEquippedTheme =
            typeof existingData?.equippedTheme === 'string' && existingData.equippedTheme.length > 0
              ? existingData.equippedTheme
              : fallbackUser?.equippedTheme || cachedThemes?.equippedTheme;
          const rawTheme = sanitizeOptId64(
            resolveNormalizedEquippedThemeToken(
              candidateEquippedTheme,
              mergedOwnedThemes,
              safeUid
            )
          );
          saveLocalUserThemeState(safeUid, rawTheme, mergedOwnedThemes);

          const payload: Record<string, unknown> = {
            id: safeUid,
            uid: safeUid,
            numericId: existingNumeric,
            name: safeName,
            displayName: safeName,
            avatar: resolvedAvatar,
            frontDP: resolvedFront,
            backDP: resolvedBack,
            coverPhoto: resolvedBack,
            bio: truncateUnicodeSafe(rawBio, 200, 550),
            gender: rawGender,
            age: rawAge,
            country: rawCountry,
            countryFlag: rawFlag,
            language: rawLang,
            level: rawLevel,
            role: resolvedRole,
            coins: rawCoins,
            equippedFrame: rawFrame,
            ownedFrames: mergedOwnedFrames,
            visibility: 'public',
            createdAt:
              existingData?.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          if (opts.includeBubbles) {
            payload.equippedBubble = rawBubble;
            payload.ownedBubbles = mergedOwnedBubbles;
            payload.equippedTheme = rawTheme;
            payload.ownedThemes = mergedOwnedThemes;
          }

          if (kind === 'front') {
            payload.frontDPUpdatedAt = serverTimestamp();
            if (existingData && isFirestoreTimestampLike(existingData.backDPUpdatedAt)) {
              payload.backDPUpdatedAt = existingData.backDPUpdatedAt;
            }
          } else {
            payload.backDPUpdatedAt = serverTimestamp();
            if (existingData && isFirestoreTimestampLike(existingData.frontDPUpdatedAt)) {
              payload.frontDPUpdatedAt = existingData.frontDPUpdatedAt;
            }
          }

          if (opts.replaceDocWithoutMerge) {
            tx.set(userRef, payload);
          } else {
            tx.set(userRef, payload, { merge: true });
          }
        });
      };

      await executeWithUserProfileFallbacks(executeDpTx);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function encodeCompactDpDataUrl(
  input: Blob | string,
  kind: 'front' | 'back'
): Promise<string> {
  const maxChars =
    kind === 'front' ? MAX_FIRESTORE_FRONT_DP_CHARS : MAX_FIRESTORE_BACK_DP_CHARS;

  if (
    typeof input === 'string' &&
    input.length > 0 &&
    input.length <= maxChars &&
    input.startsWith('data:image/')
  ) {
    return input;
  }

  let sourceBlob: Blob;
  if (typeof input === 'string') {
    const res = await fetch(input);
    sourceBlob = await res.blob();
  } else {
    sourceBlob = input;
  }

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await loadHtmlImageFromUrl(objectUrl);
    let targetW = kind === 'front' ? 400 : 1024;
    let targetH = kind === 'front' ? 400 : 576;

    const srcW = Math.max(1, img.naturalWidth || img.width || targetW);
    const srcH = Math.max(1, img.naturalHeight || img.height || targetH);
    const initScale = Math.min(1, targetW / srcW, targetH / srcH);
    targetW = Math.max(96, Math.round(srcW * initScale));
    targetH = Math.max(96, Math.round(srcH * initScale));

    const encoder = new TextEncoder();
    const qualities = [0.84, 0.74, 0.64, 0.54, 0.44, 0.34];
    let lastDataUrl = '';

    for (let scalePass = 0; scalePass < 7; scalePass++) {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable');
      }

      ctx.fillStyle = '#1a1030';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const q of qualities) {
        const jpegCandidate = canvas.toDataURL('image/jpeg', q);
        const webpCandidate = canvas.toDataURL('image/webp', q);
        const candidate =
          webpCandidate.startsWith('data:image/webp') &&
          webpCandidate.length < jpegCandidate.length
            ? webpCandidate
            : jpegCandidate;
        if (!lastDataUrl || candidate.length < lastDataUrl.length) {
          lastDataUrl = candidate;
        }
        if (candidate.length <= maxChars && encoder.encode(candidate).length <= maxChars) {
          return candidate;
        }
      }

      targetW = Math.max(64, Math.round(targetW * 0.78));
      targetH = Math.max(64, Math.round(targetH * 0.78));
    }

    if (lastDataUrl.length > maxChars) {
      for (const [eW, eH, eQ] of [
        [kind === 'front' ? 160 : 400, kind === 'front' ? 160 : 225, 0.32],
        [kind === 'front' ? 120 : 320, kind === 'front' ? 120 : 180, 0.25],
        [96, kind === 'front' ? 96 : 54, 0.2],
      ] as const) {
        const emergencyCanvas = document.createElement('canvas');
        emergencyCanvas.width = eW;
        emergencyCanvas.height = eH;
        const eCtx = emergencyCanvas.getContext('2d');
        if (eCtx) {
          eCtx.fillStyle = '#1a1030';
          eCtx.fillRect(0, 0, eW, eH);
          eCtx.drawImage(img, 0, 0, eW, eH);
          const emergencyUrl = emergencyCanvas.toDataURL('image/jpeg', eQ);
          if (!lastDataUrl || emergencyUrl.length < lastDataUrl.length) {
            lastDataUrl = emergencyUrl;
          }
          if (
            emergencyUrl.length <= maxChars &&
            encoder.encode(emergencyUrl).length <= maxChars
          ) {
            return emergencyUrl;
          }
        }
      }
    }

    return lastDataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadUserDpToStorage(params: {
  fileOrBlob: Blob;
  userId: string;
  kind: 'front' | 'back';
}): Promise<string> {
  const { fileOrBlob, userId, kind } = params;
  if (!auth.currentUser) {
    throw new Error('Please sign in before uploading your DP.');
  }

  const bucketAvailable = await checkFirebaseStorageBucketAvailable();
  if (!bucketAvailable) {
    return await encodeCompactDpDataUrl(fileOrBlob, kind);
  }

  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || userId, 'user-1');
  const timestamp = Date.now();
  const objectPath =
    kind === 'back'
      ? `backDP/${safeUid}/${timestamp}.jpg`
      : `users/${safeUid}/frontDP_${timestamp}.jpg`;
  const targetRef = storageRef(storage, objectPath);

  const preCompressed = await compressImageFileBeforeUpload(
    fileOrBlob,
    kind === 'back' ? 1280 : 1080
  );
  const compressedBlob =
    preCompressed.size <= MAX_DP_IMAGE_BYTES
      ? preCompressed
      : await compressImageBlobMax500KB(preCompressed, kind, MAX_DP_IMAGE_BYTES);

  try {
    await uploadBytes(targetRef, compressedBlob, {
      contentType: 'image/jpeg',
      cacheControl: 'public,max-age=3600',
    });
    return await getDownloadURL(targetRef);
  } catch {
    return await encodeCompactDpDataUrl(compressedBlob, kind);
  }
}

export async function removeUserDpFromStorage(params: {
  userId: string;
  kind: 'front' | 'back';
  currentUrl?: string;
}): Promise<void> {
  const { userId, kind, currentUrl } = params;
  const safeUid = sanitizeFirestoreId(userId, '');
  if (!safeUid) return;

  const bucketAvailable = await checkFirebaseStorageBucketAvailable();
  if (!bucketAvailable) return;

  if (currentUrl && currentUrl.includes('firebasestorage.googleapis.com')) {
    try {
      await deleteObject(storageRef(storage, currentUrl));
    } catch {
      // Ignore if object was already deleted or unreachable
    }
  }

  const legacyPath =
    kind === 'front' ? `avatars/${safeUid}.jpg` : `banners/${safeUid}.jpg`;
  try {
    await deleteObject(storageRef(storage, legacyPath));
  } catch {
    // Ignore if legacy object was never uploaded or already removed
  }
}

async function migrateDataUriToStorageOrEmpty(
  rawValue: string,
  safeUid: string,
  kind: 'front' | 'back'
): Promise<string> {
  if (!isRawBase64DataUri(rawValue)) {
    return rawValue;
  }
  const bucketAvailable = await checkFirebaseStorageBucketAvailable();
  if (!bucketAvailable) {
    const limit =
      kind === 'front' ? MAX_FIRESTORE_FRONT_DP_CHARS : MAX_FIRESTORE_BACK_DP_CHARS;
    if (rawValue.length <= limit) {
      return rawValue;
    }
    try {
      return await encodeCompactDpDataUrl(rawValue, kind);
    } catch {
      return '';
    }
  }
  try {
    const compressedBlob = await compressImageBlobMax500KB(
      rawValue,
      kind,
      MAX_DP_IMAGE_BYTES
    );
    return await uploadUserDpToStorage({
      fileOrBlob: compressedBlob,
      userId: safeUid,
      kind,
    });
  } catch {
    return rawValue.length <=
      (kind === 'front' ? MAX_FIRESTORE_FRONT_DP_CHARS : MAX_FIRESTORE_BACK_DP_CHARS)
      ? rawValue
      : '';
  }
}

export function toPublicRoomUser(user: User, authUid: string): PublicFirestoreUser {
  const safeUid = sanitizeFirestoreId(authUid || user.uid || user.id, 'user-1');
  const rawNumeric =
    user.numericId && /^[0-9]{1,20}$/.test(user.numericId)
      ? user.numericId
      : computeDeterministicNumericId(safeUid, user.email || user.googleEmail);
  const safeName = safeNonEmptyString(user.displayName || user.name, 450, 'Google User', 480);
  const encoder = new TextEncoder();
  const rawUserPhoto = typeof user.photoURL === 'string' ? stripLoneSurrogates(user.photoURL) : '';
  const rawAuthPhoto =
    typeof auth.currentUser?.photoURL === 'string'
      ? stripLoneSurrogates(auth.currentUser.photoURL)
      : '';
  const fallbackAvatar =
    rawUserPhoto.length > 0 &&
    rawUserPhoto.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
    encoder.encode(rawUserPhoto).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
      ? rawUserPhoto
      : rawAuthPhoto.length > 0 &&
          rawAuthPhoto.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
          encoder.encode(rawAuthPhoto).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
        ? rawAuthPhoto
        : '/default-avatar.png';
  const cleanFront =
    typeof user.frontDP === 'string' ? stripLoneSurrogates(user.frontDP) : '';
  const cleanAv =
    typeof user.avatar === 'string' ? stripLoneSurrogates(user.avatar) : '';
  const preferredFront =
    cleanFront.length > 0 &&
    cleanFront.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
    encoder.encode(cleanFront).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
      ? cleanFront
      : cleanAv.length > 0 &&
          cleanAv.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
          encoder.encode(cleanAv).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
        ? cleanAv
        : fallbackAvatar;
  const safeAvatar =
    preferredFront.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
    encoder.encode(preferredFront).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
      ? preferredFront
      : '/default-avatar.png';
  const safeLevel = clampInt(user.level, 1, 999, 1);
  const safeRole: 'user' | 'admin' | 'co-host' =
    user.role === 'admin' || user.role === 'co-host' ? user.role : 'user';
  const safeCoins = clampInt(user.coins, 0, 100000000, 0);
  const normalizedPublicFrame = resolveNormalizedEquippedFrameToken(
    user.equippedFrame,
    Array.isArray(user.ownedFrames) ? user.ownedFrames : [],
    safeUid
  );
  const rawFrame = stripLoneSurrogates(normalizedPublicFrame);
  const safeFrame =
    rawFrame.length > 0 && rawFrame.length <= 128 && encoder.encode(rawFrame).length <= 128
      ? rawFrame
      : null;
  const rawBubble =
    typeof user.equippedBubble === 'string' ? stripLoneSurrogates(user.equippedBubble) : '';
  const safeBubble =
    rawBubble.length > 0 && rawBubble.length <= 128 && encoder.encode(rawBubble).length <= 128
      ? rawBubble
      : null;

  return {
    id: safeUid,
    uid: safeUid,
    numericId: rawNumeric,
    name: safeName,
    avatar: safeAvatar,
    level: safeLevel,
    role: safeRole,
    coins: safeCoins,
    equippedFrame: safeFrame,
    equippedBubble: safeBubble,
  };
}

export interface FirestoreSeatRecord {
  id: number;
  status: 'empty' | 'occupied' | 'locked';
  userId: string | null;
  numericId: string | null;
  user: PublicFirestoreUser | null;
  isSpeaking: boolean;
  isMuted: boolean;
  isLocked: boolean;
}

export function buildEmptyEightSeats(): FirestoreSeatRecord[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    id: idx + 1,
    status: 'empty',
    userId: null,
    numericId: null,
    user: null,
    isSpeaking: false,
    isMuted: false,
    isLocked: false,
  }));
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const NUMERIC_ID_REGEX = /^[0-9]{1,20}$/;

const PUBLIC_USER_REQUIRED_KEYS = [
  'id',
  'uid',
  'numericId',
  'name',
  'avatar',
  'level',
  'role',
  'coins',
] as const;

const PUBLIC_USER_ALLOWED_KEYS = [
  ...PUBLIC_USER_REQUIRED_KEYS,
  'frontDP',
  'equippedFrame',
  'equippedBubble',
] as const;

function isValidPublicFirestoreUserRecord(raw: unknown): raw is PublicFirestoreUser {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const u = raw as Record<string, unknown>;
  const keys = Object.keys(u);
  if (!PUBLIC_USER_REQUIRED_KEYS.every((k) => k in u)) return false;
  if (!keys.every((k) => (PUBLIC_USER_ALLOWED_KEYS as readonly string[]).includes(k))) return false;
  if (typeof u.id !== 'string' || !VALID_ID_REGEX.test(u.id)) return false;
  if (typeof u.uid !== 'string' || !VALID_ID_REGEX.test(u.uid)) return false;
  if (typeof u.numericId !== 'string' || !NUMERIC_ID_REGEX.test(u.numericId)) return false;
  if (typeof u.name !== 'string' || u.name.length < 1 || Array.from(u.name).length > 500) return false;
  if (typeof u.avatar !== 'string' || u.avatar.length > 250000) return false;
  if ('frontDP' in u && u.frontDP !== null && (typeof u.frontDP !== 'string' || u.frontDP.length > 250000)) {
    return false;
  }
  if (typeof u.level !== 'number' || !Number.isFinite(u.level) || u.level < 1 || u.level > 999) return false;
  if (u.role !== 'user' && u.role !== 'admin' && u.role !== 'co-host') return false;
  if (typeof u.coins !== 'number' || !Number.isFinite(u.coins) || u.coins < 0 || u.coins > 100000000) return false;
  if ('equippedFrame' in u && u.equippedFrame !== null && (typeof u.equippedFrame !== 'string' || u.equippedFrame.length > 128)) {
    return false;
  }
  if ('equippedBubble' in u && u.equippedBubble !== null && (typeof u.equippedBubble !== 'string' || u.equippedBubble.length > 128)) {
    return false;
  }
  return true;
}

function isExactFirestoreSeatRecord(raw: unknown, expectedId: number): raw is FirestoreSeatRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const s = raw as Record<string, unknown>;
  const keys = Object.keys(s);
  const required = ['id', 'status', 'userId', 'numericId', 'user', 'isSpeaking', 'isMuted', 'isLocked'];
  if (keys.length !== required.length || !required.every((k) => k in s)) return false;
  if (s.id !== expectedId) return false;
  if (typeof s.isSpeaking !== 'boolean' || typeof s.isMuted !== 'boolean' || typeof s.isLocked !== 'boolean') {
    return false;
  }
  if (s.status === 'empty' || s.status === 'locked') {
    return s.userId === null && s.numericId === null && s.user === null;
  }
  if (s.status === 'occupied') {
    if (typeof s.userId !== 'string' || !VALID_ID_REGEX.test(s.userId)) {
      return false;
    }
    if (typeof s.numericId !== 'string' || !NUMERIC_ID_REGEX.test(s.numericId)) {
      return false;
    }
    if (!isValidPublicFirestoreUserRecord(s.user)) return false;
    return s.user.id === s.userId;
  }
  return false;
}

export function serializeSeatsForFirestore(rawSeats?: unknown): FirestoreSeatRecord[] {
  const base = buildEmptyEightSeats();
  if (!Array.isArray(rawSeats)) return base;

  return base.map((emptySeat, idx) => {
    const exactAtIdx = rawSeats[idx];
    if (isExactFirestoreSeatRecord(exactAtIdx, idx + 1)) {
      return exactAtIdx;
    }

    const incoming =
      (rawSeats as Partial<Seat>[]).find((s) => s && s.id === idx + 1) ||
      (rawSeats[idx] as Partial<Seat> | undefined);
    if (!incoming) return emptySeat;

    const isLocked = Boolean(incoming.isLocked || incoming.status === 'locked');
    if (incoming.status === 'occupied' && incoming.user) {
      const occupantUid = sanitizeFirestoreId(
        incoming.userId || incoming.user.uid || incoming.user.id,
        `user-${idx + 1}`
      );
      const pubUser = toPublicRoomUser(incoming.user, occupantUid);
      return {
        id: idx + 1,
        status: 'occupied',
        userId: pubUser.id,
        numericId: pubUser.numericId,
        user: pubUser,
        isSpeaking: Boolean(incoming.isSpeaking),
        isMuted: Boolean(incoming.isMuted),
        isLocked: Boolean(incoming.isLocked),
      };
    }

    return {
      id: idx + 1,
      status: isLocked ? 'locked' : 'empty',
      userId: null,
      numericId: null,
      user: null,
      isSpeaking: false,
      isMuted: false,
      isLocked,
    };
  });
}

export function normalizeSeatsFromFirestore(rawSeats: unknown): Seat[] {
  const emptySeats: Seat[] = Array.from({ length: 8 }, (_, idx) => ({
    id: idx + 1,
    status: 'empty',
    userId: null,
    numericId: null,
    user: null,
    isSpeaking: false,
    isMuted: false,
    isLocked: false,
  }));
  if (!Array.isArray(rawSeats)) return emptySeats;

  return emptySeats.map((defaultSeat, idx): Seat => {
    const item =
      (rawSeats as Partial<FirestoreSeatRecord>[]).find((s) => s && s.id === idx + 1) ||
      (rawSeats[idx] as Partial<FirestoreSeatRecord> | undefined);

    if (!item) return defaultSeat;

    if (item.status === 'occupied' && item.user) {
      const resolvedSeatDisplayName =
        (typeof (item.user as Partial<User>).displayName === 'string' &&
        (item.user as Partial<User>).displayName!.trim().length > 0
          ? (item.user as Partial<User>).displayName!
          : item.user.name) || 'User';
      const normalizedUser: User = {
        id: item.user.id || item.userId || `seat-user-${idx + 1}`,
        uid: item.user.uid || item.user.id || item.userId || undefined,
        numericId:
          item.user.numericId ||
          item.numericId ||
          computeDeterministicNumericId(item.user.id || `seat-user-${idx + 1}`),
        name: resolvedSeatDisplayName,
        displayName: resolvedSeatDisplayName,
        avatar:
          item.user.avatar ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(resolvedSeatDisplayName || 'U')}`,
        frontDP:
          item.user.avatar ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(resolvedSeatDisplayName || 'U')}`,
        level: typeof item.user.level === 'number' ? item.user.level : 1,
        role: item.user.role || 'user',
        coins: typeof item.user.coins === 'number' ? item.user.coins : 0,
        equippedFrame: item.user.equippedFrame || undefined,
        equippedBubble: item.user.equippedBubble || undefined,
      };
      return {
        id: idx + 1,
        status: 'occupied',
        userId: normalizedUser.id,
        numericId: normalizedUser.numericId,
        user: normalizedUser,
        isSpeaking: Boolean(item.isSpeaking),
        isMuted: Boolean(item.isMuted),
        isLocked: Boolean(item.isLocked),
      };
    }

    return {
      id: idx + 1,
      status: item.status === 'locked' || item.isLocked ? 'locked' : 'empty',
      userId: null,
      numericId: null,
      user: null,
      isSpeaking: false,
      isMuted: false,
      isLocked: Boolean(item.isLocked || item.status === 'locked'),
    };
  });
}

const ROOM_REQUIRED_KEYS = [
  'id',
  'name',
  'category',
  'adminName',
  'adminPhoto',
  'hostId',
  'hostUid',
  'visibility',
  'activeUsersCount',
  'treasureProgress',
  'seats',
  'createdAt',
  'updatedAt',
] as const;

const ROOM_ALLOWED_KEYS = [
  ...ROOM_REQUIRED_KEYS,
  'roomType',
  'isPrivate',
  'adminId',
  'ownerId',
  'admins',
  'adminIds',
  'seatedUsers',
  'isLocked',
  'chatMode',
  'createdBy',
  'adminPresent',
  'openToBattle',
  'backgroundUrl',
  'roomTheme',
  'currentSong',
  'lastGiftAnimationFor',
  'lastGiftEventId',
  'lastGiftSenderName',
  'lastGiftReceiverName',
  'lastGiftIcon',
  'lastGiftName',
  'lastGiftCount',
] as const;

function resolveRoomDocAdminIds(
  data?: Record<string, unknown> | null,
  roomFallback?: Partial<Chatroom> | null
): string[] {
  const candidates = [
    data?.hostUid,
    data?.adminId,
    data?.hostId,
    data?.createdBy,
    data?.ownerId,
    roomFallback?.hostUid,
    roomFallback?.adminId,
    roomFallback?.hostId,
    roomFallback?.createdBy,
    (roomFallback as { ownerId?: string | null } | null | undefined)?.ownerId,
  ];
  const unique: string[] = [];
  for (const raw of candidates) {
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (
        trimmed.length > 0 &&
        !isMockSeedUserId(trimmed) &&
        trimmed !== 'nugget-official-host-101' &&
        trimmed !== 'host-dj-sonic' &&
        trimmed !== 'room-host' &&
        !unique.includes(trimmed)
      ) {
        unique.push(trimmed);
      }
    }
  }
  return unique;
}

function resolveRoomDocAdminId(data: Record<string, unknown>): string {
  const validOwners = resolveRoomDocAdminIds(data);
  if (validOwners.length > 0) {
    return validOwners[0];
  }
  return (
    (typeof data.adminId === 'string' && data.adminId) ||
    (typeof data.hostId === 'string' && data.hostId) ||
    (typeof data.createdBy === 'string' && data.createdBy) ||
    (typeof data.hostUid === 'string' && data.hostUid) ||
    ''
  );
}

function doesRoomBelongToUid(
  data: Record<string, unknown> | null | undefined,
  roomFallback: Partial<Chatroom> | null | undefined,
  candidateUid: string
): boolean {
  const trimmed = candidateUid.trim();
  if (!trimmed || isMockSeedUserId(trimmed)) return false;
  return resolveRoomDocAdminIds(data, roomFallback).includes(trimmed);
}

function computeAdminPresentFromSerializedSeats(
  seats: unknown[],
  adminIdOrIds: string | readonly string[],
  roomId?: string
): boolean {
  if (!Array.isArray(seats)) return false;
  const adminSet = new Set(
    (Array.isArray(adminIdOrIds) ? adminIdOrIds : [adminIdOrIds]).filter(
      (id): id is string => typeof id === 'string' && id.trim().length > 0 && !isMockSeedUserId(id)
    )
  );
  const allowDefaultSeat1Fallback =
    roomId === 'room-101' || roomId === 'room-102' || adminSet.size === 0;
  return seats.some((s, idx) => {
    if (!s || typeof s !== 'object') return false;
    const rec = s as Record<string, unknown>;
    if (rec.status !== 'occupied') return false;
    const occId =
      (typeof rec.userId === 'string' && rec.userId) ||
      (rec.user &&
      typeof rec.user === 'object' &&
      typeof (rec.user as Record<string, unknown>).uid === 'string'
        ? ((rec.user as Record<string, unknown>).uid as string)
        : '');
    if (!occId || isMockSeedUserId(occId)) return false;
    if (adminSet.has(occId)) return true;
    // Seat 1 unlocks default rooms (or unowned rooms) with any real host; custom rooms require owner match
    if ((rec.id === 1 || idx === 0) && allowDefaultSeat1Fallback) return true;
    return false;
  });
}

function isRoomDocSchemaComplete(data: Record<string, unknown>, expectedRoomId?: string): boolean {
  const keys = Object.keys(data);
  if (!ROOM_REQUIRED_KEYS.every((k) => k in data && data[k] !== undefined && data[k] !== null)) {
    return false;
  }
  if (!keys.every((k) => (ROOM_ALLOWED_KEYS as readonly string[]).includes(k))) {
    return false;
  }
  if (typeof data.id !== 'string' || !VALID_ID_REGEX.test(data.id)) return false;
  if (expectedRoomId && data.id !== expectedRoomId) return false;
  if (typeof data.name !== 'string' || data.name.length < 1 || Array.from(data.name).length > 500) return false;
  if (typeof data.category !== 'string' || data.category.length < 1 || Array.from(data.category).length > 80) return false;
  if (typeof data.adminName !== 'string' || data.adminName.length < 1 || Array.from(data.adminName).length > 500) return false;
  if (typeof data.adminPhoto !== 'string' || data.adminPhoto.length > 60000) return false;
  if (typeof data.hostId !== 'string' || !VALID_ID_REGEX.test(data.hostId)) return false;
  if (typeof data.hostUid !== 'string' || !VALID_ID_REGEX.test(data.hostUid)) return false;
  if ('adminId' in data && data.adminId !== null && (typeof data.adminId !== 'string' || !VALID_ID_REGEX.test(data.adminId))) {
    return false;
  }
  if ('createdBy' in data && data.createdBy !== null && (typeof data.createdBy !== 'string' || !VALID_ID_REGEX.test(data.createdBy))) {
    return false;
  }
  if (typeof data.adminPresent !== 'boolean') {
    return false;
  }
  if ('openToBattle' in data && data.openToBattle !== null && typeof data.openToBattle !== 'boolean') {
    return false;
  }
  if (
    'roomType' in data &&
    data.roomType !== null &&
    data.roomType !== 'treasure' &&
    data.roomType !== 'private'
  ) {
    return false;
  }
  if ('isPrivate' in data && data.isPrivate !== null && typeof data.isPrivate !== 'boolean') {
    return false;
  }
  if (data.visibility !== 'public' && data.visibility !== 'private') return false;
  if (typeof data.activeUsersCount !== 'number' || !Number.isFinite(data.activeUsersCount) || data.activeUsersCount < 0 || data.activeUsersCount > 10000) {
    return false;
  }
  if (typeof data.treasureProgress !== 'number' || !Number.isFinite(data.treasureProgress) || data.treasureProgress < 0 || data.treasureProgress > 100000) {
    return false;
  }
  if ('backgroundUrl' in data && data.backgroundUrl !== null && (typeof data.backgroundUrl !== 'string' || data.backgroundUrl.length > 120000)) {
    return false;
  }
  if ('roomTheme' in data && data.roomTheme !== null && (typeof data.roomTheme !== 'string' || data.roomTheme.length > 128)) {
    return false;
  }
  if ('currentSong' in data && data.currentSong !== null && (typeof data.currentSong !== 'string' || data.currentSong.length > 512)) {
    return false;
  }
  if ('lastGiftAnimationFor' in data && data.lastGiftAnimationFor !== null && (typeof data.lastGiftAnimationFor !== 'string' || data.lastGiftAnimationFor.length > 128)) {
    return false;
  }
  if ('lastGiftEventId' in data && data.lastGiftEventId !== null && (typeof data.lastGiftEventId !== 'string' || data.lastGiftEventId.length > 128)) {
    return false;
  }
  if ('lastGiftSenderName' in data && data.lastGiftSenderName !== null && (typeof data.lastGiftSenderName !== 'string' || Array.from(data.lastGiftSenderName).length > 500)) {
    return false;
  }
  if ('lastGiftReceiverName' in data && data.lastGiftReceiverName !== null && (typeof data.lastGiftReceiverName !== 'string' || Array.from(data.lastGiftReceiverName).length > 500)) {
    return false;
  }
  if ('lastGiftIcon' in data && data.lastGiftIcon !== null && (typeof data.lastGiftIcon !== 'string' || Array.from(data.lastGiftIcon).length > 32)) {
    return false;
  }
  if ('lastGiftName' in data && data.lastGiftName !== null && (typeof data.lastGiftName !== 'string' || Array.from(data.lastGiftName).length > 120)) {
    return false;
  }
  if ('lastGiftCount' in data && data.lastGiftCount !== null && (typeof data.lastGiftCount !== 'number' || !Number.isFinite(data.lastGiftCount) || data.lastGiftCount < 1 || data.lastGiftCount > 999)) {
    return false;
  }
  if (!(data.createdAt instanceof Timestamp) || !(data.updatedAt instanceof Timestamp)) {
    return false;
  }
  if (!Array.isArray(data.seats) || data.seats.length !== 8) {
    return false;
  }
  return data.seats.every((s, idx) => isExactFirestoreSeatRecord(s, idx + 1));
}

let inFlightDefaultRoomsSeed: Promise<void> | null = null;

export function ensureDefaultRoomsSeeded(
  authUid: string,
  authEmail?: string | null,
  providerData?: readonly { email?: string | null }[] | null
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) {
    return Promise.resolve();
  }
  if (inFlightDefaultRoomsSeed) {
    return inFlightDefaultRoomsSeed;
  }

  const runSeed = async (): Promise<void> => {
    const safeAuthUid = sanitizeFirestoreId(authUid, 'user-1');
    const isNileshAdmin = isPrimaryAdminIdentity(
      authEmail || auth.currentUser?.email,
      providerData || auth.currentUser?.providerData
    );

    const defaults = [
      {
        id: 'room-101',
        name: 'Nugget Chat Room 👑',
        category: 'Lounge',
        adminName: isNileshAdmin
          ? auth.currentUser?.displayName || 'Official Host'
          : 'Official Host',
        adminPhoto:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        hostId: isNileshAdmin ? safeAuthUid : 'nugget-official-host-101',
        hostUid: isNileshAdmin ? safeAuthUid : 'nugget-official-host-101',
        treasureProgress: 820,
        backgroundUrl:
          'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&q=80',
      },
      {
        id: 'room-102',
        name: 'Late Night Chill & Beats 🎵',
        category: 'Music',
        adminName: 'DJ Sonic',
        adminPhoto:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        hostId: 'host-dj-sonic',
        hostUid: 'host-dj-sonic',
        treasureProgress: 340,
        backgroundUrl:
          'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=400&q=80',
      },
    ];

    let tokenRefreshed = false;

    for (const def of defaults) {
      const roomRef = doc(db, 'rooms', def.id);
      let shouldWrite = false;
      let preExists = false;
      let preData: Record<string, unknown> | null = null;
      let needsHostBind = false;
      let needsHeal = false;

      try {
        let preSnap;
        try {
          preSnap = await getDocFromServer(roomRef);
        } catch (err) {
          if (isFirestoreOfflineNetworkError(err)) {
            preSnap = await getDoc(roomRef);
          } else {
            throw err;
          }
        }
        preExists = preSnap.exists();
        if (!preExists) {
          shouldWrite = true;
        } else if (isNileshAdmin) {
          const snapData = (preSnap.data() as Record<string, unknown> | undefined) ?? null;
          if (snapData) {
            preData = snapData;
            needsHostBind =
              def.id === 'room-101' &&
              (snapData.hostUid !== safeAuthUid || snapData.hostId !== safeAuthUid);
            needsHeal = !isRoomDocSchemaComplete(snapData, def.id);
            shouldWrite = needsHostBind || needsHeal;
          }
        }
      } catch (error) {
        console.warn(`ensureDefaultRoomsSeeded check failed for rooms/${def.id}:`, error);
        continue;
      }

      if (!shouldWrite) {
        continue;
      }

      if (!tokenRefreshed && auth.currentUser) {
        try {
          await auth.currentUser.getIdToken(true);
          tokenRefreshed = true;
        } catch {
          // Proceed with active token if network refresh fails
        }
      }

      if (!preExists) {
        try {
          await setDoc(roomRef, {
            id: def.id,
            name: def.name,
            category: def.category,
            adminName: def.adminName,
            adminPhoto: def.adminPhoto,
            adminId: def.hostId,
            hostId: def.hostId,
            hostUid: def.hostUid,
            createdBy: def.hostId,
            adminPresent: false,
            visibility: 'public',
            activeUsersCount: 0,
            treasureProgress: def.treasureProgress,
            seats: buildEmptyEightSeats(),
            backgroundUrl: def.backgroundUrl,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          console.warn(`ensureDefaultRoomsSeeded create failed for rooms/${def.id}:`, error);
        }
        continue;
      }

      if (isNileshAdmin && preData) {
        try {
          if (!needsHeal && needsHostBind) {
            const existingSeats = serializeSeatsForFirestore(preData.seats);
            await updateDoc(roomRef, {
              adminId: safeAuthUid,
              hostId: safeAuthUid,
              hostUid: safeAuthUid,
              createdBy: safeAuthUid,
              adminPresent: computeAdminPresentFromSerializedSeats(existingSeats, safeAuthUid),
              updatedAt: serverTimestamp(),
            });
          } else {
            const normalizedSeats = serializeSeatsForFirestore(preData.seats);
            const resolvedHostId =
              def.id === 'room-101'
                ? safeAuthUid
                : sanitizeFirestoreId(String(preData.hostId || def.hostId), def.hostId);
            const resolvedHostUid =
              def.id === 'room-101'
                ? safeAuthUid
                : sanitizeFirestoreId(String(preData.hostUid || def.hostUid), def.hostUid);
            const resolvedAdminId =
              def.id === 'room-101'
                ? safeAuthUid
                : sanitizeFirestoreId(
                    String(preData.adminId || preData.hostId || preData.createdBy || resolvedHostId),
                    resolvedHostId
                  );
            const resolvedCreatedBy =
              def.id === 'room-101'
                ? safeAuthUid
                : sanitizeFirestoreId(
                    String(preData.createdBy || preData.adminId || preData.hostId || resolvedHostId),
                    resolvedHostId
                  );

            const healedPayload: Record<string, unknown> = {
              id: def.id,
              name: safeNonEmptyString(preData.name, 450, def.name, 480),
              category: safeNonEmptyString(preData.category, 40, def.category),
              adminName: safeNonEmptyString(preData.adminName, 450, def.adminName, 480),
              adminPhoto: safeUrlString(preData.adminPhoto, 60000, def.adminPhoto),
              adminId: resolvedAdminId,
              hostId: resolvedHostId,
              hostUid: resolvedHostUid,
              createdBy: resolvedCreatedBy,
              adminPresent:
                Boolean(preData.adminPresent === true) ||
                computeAdminPresentFromSerializedSeats(
                  normalizedSeats,
                  resolvedAdminId
                ),
              visibility: preData.visibility === 'private' ? 'private' : 'public',
              activeUsersCount: clampInt(preData.activeUsersCount, 0, 10000, 0),
              treasureProgress: clampInt(
                preData.treasureProgress,
                0,
                100000,
                def.treasureProgress
              ),
              seats: normalizedSeats,
              backgroundUrl: preData.backgroundUrl
                ? safeUrlString(preData.backgroundUrl, 120000, def.backgroundUrl)
                : def.backgroundUrl,
              createdAt:
                preData.createdAt instanceof Timestamp
                  ? preData.createdAt
                  : serverTimestamp(),
              updatedAt: serverTimestamp(),
            };

            if (preData.roomType === 'private' || preData.roomType === 'treasure') {
              healedPayload.roomType = preData.roomType;
            }
            if (typeof preData.isPrivate === 'boolean') {
              healedPayload.isPrivate = preData.isPrivate;
            }
            if (typeof preData.openToBattle === 'boolean') {
              healedPayload.openToBattle = preData.openToBattle;
            }
            if (typeof preData.roomTheme === 'string' && resolveActiveRoomThemeToken(preData.roomTheme)) {
              healedPayload.roomTheme = preData.roomTheme.slice(0, 128);
            }
            if (typeof preData.currentSong === 'string' && preData.currentSong) {
              healedPayload.currentSong = truncateUnicodeSafe(preData.currentSong, 200, 500);
            }
            if (typeof preData.lastGiftAnimationFor === 'string' && preData.lastGiftAnimationFor) {
              healedPayload.lastGiftAnimationFor = preData.lastGiftAnimationFor.slice(0, 128);
            }
            if (typeof preData.lastGiftEventId === 'string' && preData.lastGiftEventId) {
              healedPayload.lastGiftEventId = preData.lastGiftEventId.slice(0, 128);
            }
            if (typeof preData.lastGiftSenderName === 'string' && preData.lastGiftSenderName) {
              healedPayload.lastGiftSenderName = safeNonEmptyString(preData.lastGiftSenderName, 450, 'Member', 480);
            }
            if (typeof preData.lastGiftReceiverName === 'string' && preData.lastGiftReceiverName) {
              healedPayload.lastGiftReceiverName = safeNonEmptyString(preData.lastGiftReceiverName, 450, 'User', 480);
            }
            if (typeof preData.lastGiftIcon === 'string' && preData.lastGiftIcon) {
              healedPayload.lastGiftIcon = safeNonEmptyString(preData.lastGiftIcon, 16, '🎁');
            }
            if (typeof preData.lastGiftName === 'string' && preData.lastGiftName) {
              healedPayload.lastGiftName = safeNonEmptyString(preData.lastGiftName, 80, 'Gift');
            }
            if (typeof preData.lastGiftCount === 'number' && Number.isFinite(preData.lastGiftCount)) {
              healedPayload.lastGiftCount = clampInt(preData.lastGiftCount, 1, 999, 1);
            }

            await setDoc(roomRef, healedPayload);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `rooms/${def.id}`);
        }
      }
    }
  };

  inFlightDefaultRoomsSeed = runSeed().finally(() => {
    inFlightDefaultRoomsSeed = null;
  });
  return inFlightDefaultRoomsSeed;
}

export const LIVE_ROOM_STALE_MS = 180_000;
export const LIVE_ROOM_ADMIN_STALE_MS = 15 * 60 * 1000;

let observedServerClockOffsetMs = 0;
let hasObservedServerClock = false;

export function updateServerClockOffsetFromDoc(
  serverMs: number,
  clientMs: number,
  fromPendingWrites = false
): void {
  if (fromPendingWrites) return;
  if (
    Number.isFinite(serverMs) &&
    Number.isFinite(clientMs) &&
    serverMs > 0 &&
    clientMs > 0 &&
    Math.abs(Date.now() - clientMs) <= 120_000
  ) {
    observedServerClockOffsetMs = serverMs - clientMs;
    hasObservedServerClock = true;
  }
}

export function hasCalibratedServerClock(): boolean {
  return hasObservedServerClock;
}

export function getEstimatedServerNowMs(): number {
  return hasObservedServerClock ? Date.now() + observedServerClockOffsetMs : Date.now();
}

export function isTimestampFreshAgainstServerOrClient(params: {
  serverMs?: number;
  clientMs?: number;
  resolvedMs?: number;
  staleWindowMs?: number;
}): boolean {
  const {
    serverMs = 0,
    clientMs = 0,
    resolvedMs = 0,
    staleWindowMs = LIVE_ROOM_STALE_MS,
  } = params;
  const estServerNow = getEstimatedServerNowMs();
  const localNow = Date.now();

  if (hasObservedServerClock && serverMs > 0) {
    return estServerNow - serverMs <= staleWindowMs;
  }
  if (serverMs > 0 && estServerNow - serverMs <= staleWindowMs) {
    return true;
  }
  if (clientMs > 0 && Math.abs(localNow - clientMs) <= staleWindowMs) {
    return true;
  }
  const ts = resolvedMs || serverMs || clientMs;
  if (ts <= 0) return false;
  const effectiveWindow = hasObservedServerClock
    ? staleWindowMs
    : Math.max(staleWindowMs, 15 * 60 * 1000);
  return estServerNow - ts <= effectiveWindow;
}

const MOCK_SEED_USER_IDS = new Set([
  'user-1',
  'user-2',
  'user-3',
  'user-4',
  'user-5',
  'user-admin-1',
  'host-2',
  'guest-logged-out',
]);

export function isMockSeedUserId(rawId?: string | null): boolean {
  if (!rawId) return false;
  return MOCK_SEED_USER_IDS.has(rawId);
}

export function buildRoomSeatDocId(seatNumber: number): string {
  const clamped = Math.min(8, Math.max(1, Math.floor(seatNumber)));
  return `seat-${clamped}`;
}

export interface HydratedRoomSeat extends Seat {
  updatedAtMs?: number;
  serverUpdatedAtMs?: number;
  clientUpdatedAtMs?: number;
}

export function normalizeSeatSubcollectionDoc(
  raw: Record<string, unknown>,
  fromPendingWrites = false
): HydratedRoomSeat | null {
  const seatNumber = Number(raw.seatNumber);
  if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 8) {
    return null;
  }
  const serverMs =
    raw.updatedAt instanceof Timestamp ? raw.updatedAt.toMillis() : 0;
  const clientMs = typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : 0;
  if (serverMs > 0 && clientMs > 0) {
    updateServerClockOffsetFromDoc(serverMs, clientMs, fromPendingWrites);
  }
  const resolvedMs = serverMs > 0 ? serverMs : clientMs;

  if (raw.status === 'occupied' && raw.user && typeof raw.user === 'object') {
    const u = raw.user as Record<string, unknown>;
    const uid =
      (typeof u.uid === 'string' && u.uid) ||
      (typeof u.id === 'string' && u.id) ||
      (typeof raw.userId === 'string' && raw.userId) ||
      `seat-user-${seatNumber}`;
    const name =
      typeof u.displayName === 'string' && u.displayName.trim()
        ? u.displayName
        : typeof u.name === 'string' && u.name.trim()
          ? u.name
          : 'User';
    const fallbackAv = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;
    const avatar =
      typeof u.avatar === 'string' && u.avatar.length > 0 ? u.avatar : fallbackAv;
    const numericId =
      (typeof u.numericId === 'string' && u.numericId) ||
      (typeof raw.numericId === 'string' && raw.numericId) ||
      computeDeterministicNumericId(uid);

    const normalizedUser: User = {
      id: uid,
      uid,
      numericId,
      name,
      displayName: name,
      avatar,
      frontDP: avatar,
      level: typeof u.level === 'number' ? u.level : 1,
      role:
        u.role === 'admin' || u.role === 'co-host' || u.role === 'user'
          ? u.role
          : 'user',
      coins: typeof u.coins === 'number' ? u.coins : 0,
      equippedFrame:
        typeof u.equippedFrame === 'string' && u.equippedFrame
          ? u.equippedFrame
          : undefined,
      equippedBubble:
        typeof u.equippedBubble === 'string' && u.equippedBubble
          ? u.equippedBubble
          : undefined,
    };

    return {
      id: seatNumber,
      status: 'occupied',
      userId: uid,
      numericId,
      user: normalizedUser,
      isSpeaking: Boolean(raw.isSpeaking),
      isMuted: Boolean(raw.isMuted),
      isLocked: seatNumber === 1 ? false : Boolean(raw.isLocked),
      updatedAtMs: resolvedMs,
      serverUpdatedAtMs: serverMs,
      clientUpdatedAtMs: clientMs,
    };
  }

  const isLocked =
    seatNumber === 1 ? false : Boolean(raw.isLocked || raw.status === 'locked');
  return {
    id: seatNumber,
    status: isLocked ? 'locked' : 'empty',
    userId: null,
    numericId: null,
    user: null,
    isSpeaking: false,
    isMuted: false,
    isLocked,
    updatedAtMs: resolvedMs,
    serverUpdatedAtMs: serverMs,
    clientUpdatedAtMs: clientMs,
  };
}

async function writeRoomSeatSlotInFirestore(params: {
  roomId: string;
  seatNumber: number;
  status: 'empty' | 'occupied' | 'locked';
  pubUser: PublicFirestoreUser | null;
  isSpeaking: boolean;
  isMuted: boolean;
  isLocked: boolean;
}): Promise<void> {
  const { roomId, seatNumber, status, pubUser, isSpeaking, isMuted, isLocked } = params;
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const clampedSeat = Math.min(8, Math.max(1, Math.floor(seatNumber)));
  const seatDocId = buildRoomSeatDocId(clampedSeat);
  const seatPath = `rooms/${safeRoomId}/seats/${seatDocId}`;
  const isOccupied = status === 'occupied' && pubUser !== null;
  const safeLocked = clampedSeat === 1 ? false : isOccupied ? false : Boolean(isLocked);

  const buildPayload = (includeBubble: boolean) => {
    let userField: Record<string, unknown> | null = null;
    if (isOccupied && pubUser) {
      if (includeBubble) {
        userField = { ...pubUser };
      } else {
        const { equippedBubble: _omittedBubble, ...legacyPub } = pubUser;
        void _omittedBubble;
        userField = legacyPub;
      }
    }
    return {
      id: seatDocId,
      seatNumber: clampedSeat,
      roomId: safeRoomId,
      visibility: 'public',
      status: isOccupied ? 'occupied' : safeLocked ? 'locked' : 'empty',
      userId: isOccupied ? pubUser.id : null,
      numericId: isOccupied ? pubUser.numericId : null,
      user: userField,
      isSpeaking: isOccupied ? Boolean(isSpeaking) : false,
      isMuted: isOccupied ? Boolean(isMuted) : false,
      isLocked: safeLocked,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    };
  };

  try {
    await setDoc(doc(db, 'rooms', safeRoomId, 'seats', seatDocId), buildPayload(true));
  } catch {
    try {
      if (auth.currentUser) {
        await auth.currentUser.getIdToken(true).catch(() => {});
      }
      await setDoc(doc(db, 'rooms', safeRoomId, 'seats', seatDocId), buildPayload(true));
    } catch {
      try {
        await setDoc(doc(db, 'rooms', safeRoomId, 'seats', seatDocId), buildPayload(false));
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.WRITE, seatPath);
      }
    }
  }
}

export async function refreshOwnSeatHeartbeatInFirestore(params: {
  roomId: string;
  seatNumber: number;
  user: User;
  authUid: string;
  isMuted: boolean;
}): Promise<void> {
  const { roomId, seatNumber, user, authUid, isMuted } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const clampedSeat = Math.min(8, Math.max(1, Math.floor(seatNumber)));
  const pubUser = toPublicRoomUser(user, authUid);
  await writeRoomSeatSlotInFirestore({
    roomId: safeRoomId,
    seatNumber: clampedSeat,
    status: 'occupied',
    pubUser,
    isSpeaking: !isMuted,
    isMuted,
    isLocked: false,
  });
}

async function syncParentRoomSummaryBestEffort(
  safeRoomId: string,
  authUid: string,
  mutator: (currentSeats: unknown[], data: Record<string, unknown>) => unknown[] | null,
  options?: { allowModeratorOfflineSync?: boolean }
): Promise<void> {
  const roomRef = doc(db, 'rooms', safeRoomId);
  const safeCallerUid = sanitizeFirestoreId(auth.currentUser?.uid || authUid, '');
  const isNileshCaller = isPrimaryAdminIdentity(
    auth.currentUser?.email,
    auth.currentUser?.providerData
  );
  let fallbackPatch = null as Record<string, unknown> | null;
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const data = snap.data() as Record<string, unknown>;
      const rawSeats = serializeSeatsForFirestore(data.seats);
      const nextRawSeats = mutator(rawSeats, data);
      if (!nextRawSeats) return;
      const nextSeats = serializeSeatsForFirestore(nextRawSeats);

      const ownerIds = resolveRoomDocAdminIds(data);
      const docAdminId = ownerIds[0] || resolveRoomDocAdminId(data);
      const isRoomAdminOrPrimary =
        doesRoomBelongToUid(data, null, safeCallerUid) || isNileshCaller;
      const isConfiguredRoomAdmin = Boolean(
        safeCallerUid &&
          ((Array.isArray(data.admins) && data.admins.includes(safeCallerUid)) ||
            (Array.isArray(data.adminIds) && data.adminIds.includes(safeCallerUid)))
      );
      const effectiveAdminIds =
        safeRoomId === 'room-101' && isNileshCaller && safeCallerUid
          ? Array.from(new Set([safeCallerUid, ...ownerIds]))
          : ownerIds;

      if (
        !isRoomAdminOrPrimary &&
        !isConfiguredRoomAdmin &&
        !options?.allowModeratorOfflineSync &&
        data.adminPresent !== true &&
        !computeAdminPresentFromSerializedSeats(rawSeats, effectiveAdminIds, safeRoomId)
      ) {
        return;
      }

      const occupiedCount = nextSeats.filter(
        (s) => s.status === 'occupied'
      ).length;
      const seatedUsersList = Array.from(
        new Set(
          nextSeats
            .filter((s) => s.status === 'occupied' && typeof s.userId === 'string' && s.userId.length > 0 && !isMockSeedUserId(s.userId))
            .map((s) => s.userId as string)
        )
      ).slice(0, 8);
      const prevCount = clampInt(data.activeUsersCount, 0, 10000, 1);
      const nextActiveCount = Math.max(occupiedCount, prevCount > 0 ? prevCount : 1);

      const updatePayload: Record<string, unknown> = {
        seats: nextSeats,
        seatedUsers: seatedUsersList,
        activeUsersCount: nextActiveCount,
        updatedAt: serverTimestamp(),
      };

      if (isRoomAdminOrPrimary) {
        const nextAdminPresent = computeAdminPresentFromSerializedSeats(
          nextSeats,
          effectiveAdminIds,
          safeRoomId
        );
        updatePayload.adminPresent = nextAdminPresent;
        if (!nextAdminPresent && data.openToBattle === true) {
          updatePayload.openToBattle = false;
        }
        if (safeRoomId === 'room-101' && isNileshCaller && safeCallerUid && docAdminId !== safeCallerUid) {
          updatePayload.adminId = safeCallerUid;
          updatePayload.hostId = safeCallerUid;
          updatePayload.hostUid = safeCallerUid;
          updatePayload.createdBy = safeCallerUid;
        }
        fallbackPatch = { ...updatePayload };
      }

      tx.update(roomRef, updatePayload);
    });
  } catch {
    if (fallbackPatch !== null) {
      try {
        await updateDoc(roomRef, {
          ...fallbackPatch,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal: per-slot /rooms/{roomId}/seats subcollection is the live source of truth
      }
    }
  }
}

export async function upsertRoomPresenceInFirestore(
  roomId: string,
  user: User,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const pub = toPublicRoomUser(user, authUid);
  const presencePath = `rooms/${safeRoomId}/presence/${pub.uid}`;
  const presenceRef = doc(db, 'rooms', safeRoomId, 'presence', pub.uid);
  const basePresence = {
    id: pub.id,
    uid: pub.uid,
    roomId: safeRoomId,
    visibility: 'public',
    numericId: pub.numericId,
    name: pub.name,
    avatar: pub.avatar,
    level: pub.level,
    role: pub.role,
    coins: pub.coins,
    equippedFrame: pub.equippedFrame,
  };
  const calibrateFromPresenceDoc = () => {
    if (hasObservedServerClock) return;
    void getDocFromServer(presenceRef)
      .then((snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const sMs = d?.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : 0;
        const cMs = typeof d?.updatedAtMs === 'number' ? d.updatedAtMs : 0;
        if (sMs > 0 && cMs > 0) {
          updateServerClockOffsetFromDoc(sMs, cMs, false);
        }
      })
      .catch(() => {});
  };
  try {
    await setDoc(presenceRef, {
      ...basePresence,
      equippedBubble: pub.equippedBubble,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    calibrateFromPresenceDoc();
  } catch {
    try {
      await setDoc(presenceRef, {
        ...basePresence,
        updatedAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      });
      calibrateFromPresenceDoc();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, presencePath);
    }
  }
}

export async function joinOrClaimSeatInFirestore(params: {
  roomId: string;
  roomFallback?: Chatroom;
  user: User;
  authUid: string;
  preferredSeatId?: number;
  autoAssignIfUnseated?: boolean;
  initialMuted?: boolean;
}): Promise<number | null> {
  const {
    roomId,
    roomFallback,
    user,
    authUid,
    preferredSeatId,
    autoAssignIfUnseated = true,
    initialMuted = false,
  } = params;

  // Wait briefly on cold mobile start if Firebase Auth session is still hydrating
  if (!auth.currentUser && authUid) {
    for (let attempt = 0; attempt < 14; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      if (auth.currentUser) break;
    }
  }

  const effectiveAuthUid = auth.currentUser?.uid || authUid;
  if (!auth.currentUser || !effectiveAuthUid) {
    return null;
  }

  if (inFlightDefaultRoomsSeed) {
    await inFlightDefaultRoomsSeed.catch(() => {});
  }

  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const pendingRoomCreate = inFlightRoomCreations.get(safeRoomId);
  if (pendingRoomCreate) {
    await pendingRoomCreate.catch(() => null);
  }
  const roomRef = doc(db, 'rooms', safeRoomId);
  const pubUser = toPublicRoomUser(user, effectiveAuthUid);
  const isNileshAdmin = isPrimaryAdminIdentity(
    user.email || user.googleEmail || auth.currentUser?.email,
    auth.currentUser?.providerData
  );

  let roomData: Record<string, unknown> | null = null;
  try {
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) {
      if (roomFallback) {
        const defaultHostId =
          safeRoomId === 'room-101'
            ? isNileshAdmin
              ? pubUser.uid
              : 'nugget-official-host-101'
            : safeRoomId === 'room-102'
              ? 'host-dj-sonic'
              : pubUser.uid;
        const fallbackIsPrivate = Boolean(
          roomFallback.isPrivate || roomFallback.roomType === 'private'
        );
        await setDoc(roomRef, {
          id: safeRoomId,
          name: safeNonEmptyString(roomFallback.name, 450, 'Live Voice Room', 480),
          roomType: fallbackIsPrivate ? 'private' : 'treasure',
          isPrivate: fallbackIsPrivate,
          category: safeNonEmptyString(roomFallback.category, 40, 'Lounge'),
          adminName: safeNonEmptyString(roomFallback.adminName, 450, pubUser.name, 480),
          adminPhoto: safeUrlString(roomFallback.adminPhoto, 60000, pubUser.avatar),
          adminId: defaultHostId,
          hostId: defaultHostId,
          hostUid: defaultHostId,
          createdBy: defaultHostId,
          adminPresent: false,
          visibility: 'public',
          activeUsersCount: 1,
          treasureProgress: fallbackIsPrivate
            ? 0
            : clampInt(roomFallback.treasureProgress, 0, 100000, 0),
          seats: buildEmptyEightSeats(),
          backgroundUrl: safeUrlString(
            roomFallback.backgroundUrl,
            120000,
            'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&q=80'
          ),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      roomData = roomSnap.data() as Record<string, unknown>;
    }
  } catch {
    // Proceed using roomFallback if room doc read encountered a transient error
  }

  // 1. Register user's online room presence (strictly non-blocking so presence never aborts seat claim)
  try {
    await upsertRoomPresenceInFirestore(safeRoomId, user, effectiveAuthUid);
  } catch {
    // Non-fatal: seat claim below proceeds independently
  }

  // 2. Read current per-slot seat documents (/rooms/{roomId}/seats)
  const slotMap = new Map<number, HydratedRoomSeat>();
  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const parsed = normalizeSeatSubcollectionDoc(
        sDoc.data() as Record<string, unknown>,
        sDoc.metadata.hasPendingWrites
      );
      if (parsed) {
        slotMap.set(parsed.id, parsed);
      }
    }
  } catch {
    // Proceed even if initial seats list query failed transiently
  }

  const currentUserId = auth.currentUser?.uid || effectiveAuthUid; // jo app chala raha hai
  const isRoomHost =
    doesRoomBelongToUid(roomData, roomFallback, currentUserId) ||
    doesRoomBelongToUid(roomData, roomFallback, pubUser.id) ||
    (user.id ? doesRoomBelongToUid(roomData, roomFallback, user.id) : false) ||
    (safeRoomId === 'room-101' && isNileshAdmin);

  // Normal users NEVER claim empty seats directly — only Room Admin/Host auto-sits or directly claims a seat.
  // Regular users must request a seat via requestSeatInFirestore and wait for Admin approval.
  if (!isRoomHost) {
    return null;
  }

  const isSlotFresh = (slot: HydratedRoomSeat): boolean =>
    isTimestampFreshAgainstServerOrClient({
      serverMs: slot.serverUpdatedAtMs,
      clientMs: slot.clientUpdatedAtMs,
      resolvedMs: slot.updatedAtMs,
    });

  const isSlotTakenByOtherActiveUser = (seatNum: number): boolean => {
    // Seat 1 is strictly the Room Admin's dedicated Host Seat — NEVER block the verified Room Admin from Seat 1!
    if (seatNum === 1) {
      return false;
    }
    const slot = slotMap.get(seatNum);
    if (!slot) return false;
    if (slot.isLocked) return true;
    if (slot.status !== 'occupied' || !slot.userId) return false;
    if (slot.userId === pubUser.id || slot.userId === currentUserId) return false;
    if (isMockSeedUserId(slot.userId)) return false;
    if (!isSlotFresh(slot)) {
      return false;
    }
    return true;
  };

  const ownOccupiedSeatNums: number[] = [];
  for (const [seatNum, slot] of slotMap.entries()) {
    if (
      slot.status === 'occupied' &&
      (slot.userId === pubUser.id || slot.userId === currentUserId)
    ) {
      ownOccupiedSeatNums.push(seatNum);
    }
  }
  const existingOwnSeatNum = ownOccupiedSeatNums[0] ?? null;

  let chosenSeatId: number | null = null;
  if (typeof preferredSeatId === 'number' && preferredSeatId >= 1 && preferredSeatId <= 8) {
    if (!isSlotTakenByOtherActiveUser(preferredSeatId)) {
      chosenSeatId = preferredSeatId;
    }
  } else if (existingOwnSeatNum !== null) {
    chosenSeatId = existingOwnSeatNum;
  } else if (autoAssignIfUnseated) {
    chosenSeatId = 1;
  }

  if (chosenSeatId !== null) {
    // Write chosen Admin seat FIRST so live listeners unlock the room immediately with zero latency
    await writeRoomSeatSlotInFirestore({
      roomId: safeRoomId,
      seatNumber: chosenSeatId,
      status: 'occupied',
      pubUser,
      isSpeaking: !initialMuted,
      isMuted: initialMuted,
      isLocked: false,
    });

    // Vacate ALL other seats previously occupied by this Admin (e.g. if previously on Seat 3)
    for (const prevSeatNum of ownOccupiedSeatNums) {
      if (prevSeatNum !== chosenSeatId) {
        try {
          await writeRoomSeatSlotInFirestore({
            roomId: safeRoomId,
            seatNumber: prevSeatNum,
            status: 'empty',
            pubUser: null,
            isSpeaking: false,
            isMuted: false,
            isLocked: false,
          });
          slotMap.delete(prevSeatNum);
        } catch {
          // Non-fatal cleanup
        }
      }
    }

    // As Room Host/Admin, proactively vacate any stale/mock non-admin seats (2..8) in Firestore
    for (const [seatNum, slot] of slotMap.entries()) {
      if (seatNum >= 2 && seatNum !== chosenSeatId && slot.status === 'occupied') {
        const isStaleOrMock =
          !slot.userId || isMockSeedUserId(slot.userId) || !isSlotFresh(slot);
        if (isStaleOrMock) {
          try {
            await writeRoomSeatSlotInFirestore({
              roomId: safeRoomId,
              seatNumber: seatNum,
              status: 'empty',
              pubUser: null,
              isSpeaking: false,
              isMuted: false,
              isLocked: Boolean(slot.isLocked),
            });
            slotMap.delete(seatNum);
          } catch {
            // Non-fatal cleanup
          }
        }
      }
    }

    const finalChosen = chosenSeatId;
    await syncParentRoomSummaryBestEffort(safeRoomId, effectiveAuthUid, (rawSeats) => {
      const next = [...rawSeats];
      for (let i = 0; i < 8; i++) {
        const seatNum = i + 1;
        if (seatNum === finalChosen) continue;
        const cur = next[i] as Record<string, unknown> | undefined;
        const liveSlot = slotMap.get(seatNum);
        const liveSlotFreshOccupied = Boolean(
          liveSlot &&
            liveSlot.status === 'occupied' &&
            liveSlot.userId &&
            liveSlot.userId !== pubUser.id &&
            liveSlot.userId !== currentUserId &&
            !isMockSeedUserId(liveSlot.userId) &&
            isSlotFresh(liveSlot)
        );
        if (!liveSlotFreshOccupied && cur && cur.status === 'occupied') {
          next[i] = {
            id: seatNum,
            status: 'empty',
            userId: null,
            numericId: null,
            user: null,
            isSpeaking: false,
            isMuted: false,
            isLocked: seatNum === 1 ? false : Boolean(liveSlot?.isLocked ?? cur.isLocked),
          };
        }
      }
      next[finalChosen - 1] = {
        id: finalChosen,
        status: 'occupied',
        userId: pubUser.id,
        numericId: pubUser.numericId,
        user: pubUser,
        isSpeaking: !initialMuted,
        isMuted: initialMuted,
        isLocked: false,
      };
      return next;
    });
  }

  return chosenSeatId;
}

export async function clearOwnSeatsOnRoomEntryInFirestore(
  roomId: string,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');

  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const d = sDoc.data();
      if (d.status === 'occupied' && d.userId === safeUid && typeof d.seatNumber === 'number') {
        await writeRoomSeatSlotInFirestore({
          roomId: safeRoomId,
          seatNumber: d.seatNumber,
          status: 'empty',
          pubUser: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(d.isLocked),
        });
      }
    }
  } catch {
    // Non-fatal if offline or seat already empty
  }

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeUid));
  } catch {
    // Ignore if no leftover seat request existed
  }

  await syncParentRoomSummaryBestEffort(safeRoomId, safeUid, (rawSeats) => {
    let changed = false;
    const next = rawSeats.map((s, idx) => {
      const cur = s as Record<string, unknown> | undefined;
      if (cur && cur.userId === safeUid) {
        changed = true;
        return {
          id: idx + 1,
          status: 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(cur.isLocked),
        };
      }
      return s;
    });
    return changed ? next : null;
  });
}

function isFirestoreOfflineNetworkError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('failed to get document') ||
    msg.includes('network')
  );
}

export async function checkLiveRoomAdminSeatedInFirestore(
  roomId: string,
  roomFallback?: Chatroom | null
): Promise<{
  adminId: string;
  isAdminInRoom: boolean;
  isRoomLocked: boolean;
}> {
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  let roomData: Record<string, unknown> | null = null;
  let roomDocExists = false;
  const slotMap = new Map<number, HydratedRoomSeat>();

  if (auth.currentUser) {
    const roomRef = doc(db, 'rooms', safeRoomId);
    const seatsQuery = query(
      collection(db, 'rooms', safeRoomId, 'seats'),
      where('roomId', '==', safeRoomId),
      where('visibility', '==', 'public')
    );

    const fetchFreshRoomDoc = async () => {
      try {
        const snap = await getDocFromServer(roomRef);
        roomDocExists = snap.exists();
        if (roomDocExists) {
          roomData = snap.data() as Record<string, unknown>;
        }
      } catch (err) {
        if (isFirestoreOfflineNetworkError(err)) {
          try {
            const cachedSnap = await getDoc(roomRef);
            roomDocExists = cachedSnap.exists();
            if (roomDocExists) {
              roomData = cachedSnap.data() as Record<string, unknown>;
            }
          } catch (fallbackErr) {
            handleFirestoreError(fallbackErr, OperationType.GET, `rooms/${safeRoomId}`);
          }
        } else {
          handleFirestoreError(err, OperationType.GET, `rooms/${safeRoomId}`);
        }
      }
    };

    const fetchFreshRoomSeats = async () => {
      try {
        const seatsSnap = await getDocsFromServer(seatsQuery);
        for (const sDoc of seatsSnap.docs) {
          const parsed = normalizeSeatSubcollectionDoc(
            sDoc.data() as Record<string, unknown>,
            sDoc.metadata.hasPendingWrites
          );
          if (parsed) {
            slotMap.set(parsed.id, parsed);
          }
        }
      } catch (err) {
        if (isFirestoreOfflineNetworkError(err)) {
          try {
            const cachedSeats = await getDocs(seatsQuery);
            for (const sDoc of cachedSeats.docs) {
              const parsed = normalizeSeatSubcollectionDoc(
                sDoc.data() as Record<string, unknown>,
                sDoc.metadata.hasPendingWrites
              );
              if (parsed) {
                slotMap.set(parsed.id, parsed);
              }
            }
          } catch (fallbackErr) {
            handleFirestoreError(fallbackErr, OperationType.LIST, `rooms/${safeRoomId}/seats`);
          }
        } else {
          handleFirestoreError(err, OperationType.LIST, `rooms/${safeRoomId}/seats`);
        }
      }
    };

    await Promise.all([fetchFreshRoomDoc(), fetchFreshRoomSeats()]);

    if (!roomDocExists) {
      return { adminId: '', isAdminInRoom: false, isRoomLocked: true };
    }
  }

  // Room ka data se Admin ke sabhi valid IDs nikal
  const currentRoomRecord = roomData as Record<string, unknown> | null;
  const ownerIds = resolveRoomDocAdminIds(currentRoomRecord, roomFallback);
  const ownerSet = new Set(ownerIds);
  const adminId =
    ownerIds[0] ||
    (typeof currentRoomRecord?.adminId === 'string' && currentRoomRecord.adminId) ||
    (typeof currentRoomRecord?.hostId === 'string' && currentRoomRecord.hostId) ||
    (typeof currentRoomRecord?.createdBy === 'string' && currentRoomRecord.createdBy) ||
    (typeof currentRoomRecord?.hostUid === 'string' && currentRoomRecord.hostUid) ||
    roomFallback?.adminId ||
    roomFallback?.hostId ||
    roomFallback?.createdBy ||
    roomFallback?.hostUid ||
    '';

  if (!adminId && safeRoomId !== 'room-101' && safeRoomId !== 'room-102') {
    return { adminId: '', isAdminInRoom: false, isRoomLocked: true };
  }

  const explicitAdminAbsent =
    currentRoomRecord !== null &&
    typeof currentRoomRecord.adminPresent === 'boolean' &&
    currentRoomRecord.adminPresent === false;
  const allowSeat1FallbackUnlock =
    safeRoomId === 'room-101' || safeRoomId === 'room-102' || ownerSet.size === 0;

  const docSeats = normalizeSeatsFromFirestore(
    currentRoomRecord?.seats || roomFallback?.seats
  );
  const currentSeats = Array.from({ length: 8 }, (_, idx) => {
    const seatNum = idx + 1;
    const liveSlot = slotMap.get(seatNum);
    if (liveSlot) {
      const isAdminSeatOrOwner =
        seatNum === 1 || Boolean(liveSlot.userId && ownerSet.has(liveSlot.userId));
      // Match firestore.rules isSeat1LiveAdmin 24h (86400s) window for Seat 1 / Room Owner
      const seatStaleWindow = isAdminSeatOrOwner ? 86_400_000 : LIVE_ROOM_STALE_MS;
      const isFresh =
        !liveSlot.updatedAtMs ||
        isTimestampFreshAgainstServerOrClient({
          serverMs: liveSlot.serverUpdatedAtMs,
          clientMs: liveSlot.clientUpdatedAtMs,
          resolvedMs: liveSlot.updatedAtMs,
          staleWindowMs: seatStaleWindow,
        });
      if (liveSlot.status === 'occupied' && liveSlot.userId && isFresh) {
        return { userId: liveSlot.userId };
      }
      return { userId: null };
    }
    if (explicitAdminAbsent) {
      return { userId: null };
    }
    const fallbackSeat = docSeats[idx];
    if (fallbackSeat && fallbackSeat.status === 'occupied') {
      const occId =
        fallbackSeat.userId || fallbackSeat.user?.uid || fallbackSeat.user?.id || null;
      return { userId: occId && !isMockSeedUserId(occId) ? occId : null };
    }
    return { userId: null };
  });

  // Check: Kya Admin abhi kisi bhi sit pe hai (ya default rooms me Seat 1 par real Host baitha hai)?
  const isSeat1OccupiedByRealHost = Boolean(
    allowSeat1FallbackUnlock &&
      currentSeats[0]?.userId &&
      !isMockSeedUserId(currentSeats[0].userId)
  );
  const isAdminInRoom =
    currentSeats.some((seat) => Boolean(seat?.userId && ownerSet.has(seat.userId))) ||
    isSeat1OccupiedByRealHost ||
    Boolean(
      currentRoomRecord?.adminPresent === true &&
        (!slotMap.has(1) || slotMap.get(1)?.status === 'occupied')
    );

  // Agar Admin nahi hai to Room Locked
  const isRoomLocked = !isAdminInRoom;

  return { adminId, isAdminInRoom, isRoomLocked };
}

export async function checkAdminInRoom(
  roomId: string,
  roomFallback?: Chatroom | null
): Promise<boolean> {
  const { isAdminInRoom } = await checkLiveRoomAdminSeatedInFirestore(roomId, roomFallback);
  return isAdminInRoom;
}

export async function leaveSeatInFirestore(
  roomId: string,
  seatId: number,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');

  await writeRoomSeatSlotInFirestore({
    roomId: safeRoomId,
    seatNumber: seatId,
    status: 'empty',
    pubUser: null,
    isSpeaking: false,
    isMuted: false,
    isLocked: false,
  });

  await syncParentRoomSummaryBestEffort(safeRoomId, safeUid, (rawSeats, data) => {
    const idx = seatId - 1;
    if (idx < 0 || idx >= 8) return null;
    const cur = rawSeats[idx] as Record<string, unknown> | undefined;
    const isAdminLeaving = doesRoomBelongToUid(data, null, safeUid);
    if ((!cur || cur.userId !== safeUid) && !(isAdminLeaving && data.adminPresent === true)) {
      return null;
    }
    const next = [...rawSeats];
    if (cur && cur.userId === safeUid) {
      next[idx] = {
        id: seatId,
        status: 'empty',
        userId: null,
        numericId: null,
        user: null,
        isSpeaking: false,
        isMuted: false,
        isLocked: seatId === 1 ? false : Boolean(cur.isLocked),
      };
    }
    return next;
  });
}

export async function toggleMuteSeatInFirestore(
  roomId: string,
  seatId: number,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const seatDocId = buildRoomSeatDocId(seatId);
  try {
    const seatSnap = await getDoc(doc(db, 'rooms', safeRoomId, 'seats', seatDocId));
    if (seatSnap.exists()) {
      const d = seatSnap.data();
      if (d.status === 'occupied' && d.userId === safeUid && d.user) {
        const nextMuted = !d.isMuted;
        await setSeatMutedInFirestore(safeRoomId, seatId, safeUid, nextMuted);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rooms/${safeRoomId}/seats/${seatDocId}`);
  }
}

export async function leaveRoomCompletelyInFirestore(
  roomId: string,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');

  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const d = sDoc.data();
      if (d.status === 'occupied' && d.userId === safeUid && typeof d.seatNumber === 'number') {
        await writeRoomSeatSlotInFirestore({
          roomId: safeRoomId,
          seatNumber: d.seatNumber,
          status: 'empty',
          pubUser: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: false,
        });
      }
    }
  } catch {
    // Ignore cleanup errors on tab unload
  }

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'presence', safeUid));
  } catch {
    // Ignore if presence record was already removed
  }

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeUid));
  } catch {
    // Ignore if no pending seat request existed
  }

  await syncParentRoomSummaryBestEffort(safeRoomId, safeUid, (rawSeats, data) => {
    let changed = false;
    const next = rawSeats.map((s, idx) => {
      const cur = s as Record<string, unknown> | undefined;
      if (cur && cur.userId === safeUid) {
        changed = true;
        return {
          id: idx + 1,
          status: 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(cur.isLocked),
        };
      }
      return s;
    });
    const isAdminLeaving = doesRoomBelongToUid(data, null, safeUid);
    return changed || (isAdminLeaving && data.adminPresent === true) ? next : null;
  });
}

const inFlightRoomCreations = new Map<string, Promise<Chatroom | null>>();

export async function createRoomInFirestore(params: {
  roomId: string;
  name: string;
  category: string;
  isPrivate?: boolean;
  hostUser: User;
  authUid: string;
}): Promise<Chatroom> {
  const { roomId, name, category, isPrivate = false, hostUser, authUid } = params;
  const activeAuthUid = auth.currentUser?.uid || authUid || hostUser.uid || hostUser.id;
  const safeRoomId = sanitizeFirestoreId(roomId, `room-${Date.now()}`);

  const runCreate = async (): Promise<Chatroom> => {
    const pubHost = toPublicRoomUser(hostUser, activeAuthUid);
    const seats = buildEmptyEightSeats();
    seats[0] = {
      id: 1,
      status: 'occupied',
      userId: pubHost.id,
      numericId: pubHost.numericId,
      user: pubHost,
      isSpeaking: true,
      isMuted: false,
      isLocked: false,
    };

    let privateMode = Boolean(isPrivate);
    if (!privateMode && auth.currentUser) {
      try {
        const existingSnap = await getDocs(
          query(collection(db, 'rooms'), where('visibility', '==', 'public'))
        );
        const existingRooms = existingSnap.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            adminId: typeof d.adminId === 'string' ? d.adminId : null,
            hostId: typeof d.hostId === 'string' ? d.hostId : null,
            hostUid: typeof d.hostUid === 'string' ? d.hostUid : null,
            createdBy: typeof d.createdBy === 'string' ? d.createdBy : null,
            ownerId: typeof d.ownerId === 'string' ? d.ownerId : null,
            isPrivate: typeof d.isPrivate === 'boolean' ? d.isPrivate : null,
            roomType: typeof d.roomType === 'string' ? d.roomType : null,
            visibility: typeof d.visibility === 'string' ? d.visibility : null,
            category: typeof d.category === 'string' ? d.category : null,
          };
        });
        if (
          hasUserCreatedPublicRoom(existingRooms, pubHost.uid) ||
          (pubHost.id !== pubHost.uid &&
            hasUserCreatedPublicRoom(existingRooms, pubHost.id))
        ) {
          privateMode = true;
        }
      } catch {
        // Proceed with requested mode if offline
      }
    }

    const safeRoomName = safeNonEmptyString(name, 450, 'My Voice Room', 480);
    const safeRoomCategory = privateMode
      ? 'Private Couple'
      : safeNonEmptyString(category, 40, 'Lounge');
    const defaultBgUrl =
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&q=80';

    const roomDoc = {
      id: safeRoomId,
      name: safeRoomName,
      roomType: privateMode ? ('private' as const) : ('treasure' as const),
      isPrivate: privateMode,
      category: safeRoomCategory,
      adminName: pubHost.name,
      adminPhoto: pubHost.avatar,
      adminId: pubHost.uid,
      hostId: pubHost.id,
      hostUid: pubHost.uid,
      createdBy: pubHost.uid,
      adminPresent: true,
      visibility: 'public' as const,
      activeUsersCount: 1,
      treasureProgress: 0,
      seats,
      backgroundUrl: defaultBgUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (auth.currentUser) {
      try {
        const tokenRes = await auth.currentUser.getIdTokenResult();
        if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
          await auth.currentUser.getIdToken(true);
        }
      } catch {
        // Proceed with active session token if offline
      }
    }

    try {
      try {
        await setDoc(doc(db, 'rooms', safeRoomId), roomDoc);
      } catch {
        if (auth.currentUser) {
          await auth.currentUser.getIdToken(true).catch(() => {});
        }
        try {
          await setDoc(doc(db, 'rooms', safeRoomId), roomDoc);
        } catch {
          const compatibleRoomDoc = {
            id: safeRoomId,
            name: safeRoomName,
            roomType: privateMode ? ('private' as const) : ('treasure' as const),
            isPrivate: privateMode,
            category: safeRoomCategory,
            adminName: pubHost.name,
            adminPhoto: pubHost.avatar,
            adminId: pubHost.uid,
            hostId: pubHost.id,
            hostUid: pubHost.uid,
            createdBy: pubHost.uid,
            adminPresent: true,
            visibility: 'public' as const,
            activeUsersCount: 1,
            treasureProgress: 0,
            seats,
            backgroundUrl: defaultBgUrl,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'rooms', safeRoomId), compatibleRoomDoc);
        }
      }
      await writeRoomSeatSlotInFirestore({
        roomId: safeRoomId,
        seatNumber: 1,
        status: 'occupied',
        pubUser: pubHost,
        isSpeaking: true,
        isMuted: false,
        isLocked: false,
      });
      await upsertRoomPresenceInFirestore(safeRoomId, hostUser, pubHost.uid);
      return {
        ...roomDoc,
        seats: normalizeSeatsFromFirestore(seats),
        onlineUsers: [hostUser],
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${safeRoomId}`);
    }
  };

  const trackedPromise = runCreate();
  inFlightRoomCreations.set(
    safeRoomId,
    trackedPromise.catch(() => null)
  );
  try {
    return await trackedPromise;
  } finally {
    inFlightRoomCreations.delete(safeRoomId);
  }
}

export const ROOM_MESSAGE_TTL_MS = 24 * 60 * 60 * 1000;

export type SendRoomMessageFailureReason =
  | 'auth'
  | 'invalid'
  | 'private_gift'
  | 'not_found'
  | 'blocked'
  | 'locked'
  | 'permission'
  | 'network'
  | 'unknown';

export interface SendRoomMessageResult {
  ok: boolean;
  reason?: SendRoomMessageFailureReason;
  code?: string;
  detail?: string;
}

const inFlightRoomMessageWrites = new Map<string, Promise<SendRoomMessageResult>>();

export async function sendRoomMessageDetailedInFirestore(params: {
  roomId: string;
  msg: Message;
  senderUser: User;
  authUid: string;
  isPrivateRoom?: boolean;
  roomFallback?: Chatroom | null;
  isRoomAdminHint?: boolean;
}): Promise<SendRoomMessageResult> {
  const {
    roomId,
    msg,
    senderUser,
    authUid,
    isPrivateRoom = false,
    roomFallback = null,
    isRoomAdminHint = false,
  } = params;

  // Wait briefly on cold mobile start if Firebase Auth session is still hydrating
  if (!auth.currentUser && authUid) {
    for (let attempt = 0; attempt < 8; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (auth.currentUser) break;
    }
  }

  const activeUser = auth.currentUser;
  if (!activeUser) {
    return {
      ok: false,
      reason: 'auth',
      code: 'auth/no-current-user',
      detail: 'No active Firebase Auth session',
    };
  }
  const effectiveUid = sanitizeFirestoreId(activeUser.uid || authUid, '');
  if (!effectiveUid) {
    return {
      ok: false,
      reason: 'auth',
      code: 'auth/invalid-uid',
      detail: 'Empty authenticated UID',
    };
  }

  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeMsgId = sanitizeFirestoreId(msg.id, `msg-${Date.now()}`);
  const inFlightKey = `${safeRoomId}::${safeMsgId}`;
  const existingInFlight = inFlightRoomMessageWrites.get(inFlightKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const writePromise = (async (): Promise<SendRoomMessageResult> => {
    const pubSender = toPublicRoomUser(senderUser, effectiveUid);
    const rawTextCandidate = (msg.message || msg.text || msg.stickerUrl || '').trim();
    const safeText =
      truncateUnicodeSafe(rawTextCandidate, 600, 1800) ||
      (msg.type === 'sticker' ? (msg.stickerUrl || 'sticker') : '');
    if (!safeText) {
      return {
        ok: false,
        reason: 'invalid',
        code: 'invalid-argument',
        detail: 'Empty message payload',
      };
    }

    const stableClientCreatedMs =
      typeof msg.createdAtMs === 'number' &&
      Number.isFinite(msg.createdAtMs) &&
      msg.createdAtMs > 0
        ? Math.floor(msg.createdAtMs)
        : Date.now();

    const payload: Record<string, unknown> = {
      id: safeMsgId,
      roomId: safeRoomId,
      visibility: 'public',
      senderUid: pubSender.uid,
      user: pubSender,
      message: safeText,
      time: safeNonEmptyString(msg.time || 'now', 24, 'now', 30),
      createdAtMs: stableClientCreatedMs,
      createdAt: serverTimestamp(),
    };

    if (msg.type === 'sticker' || msg.type === 'text' || msg.type === 'gift') {
      payload.type = msg.type;
    } else if (msg.giftData) {
      payload.type = 'gift';
    }
    if (typeof msg.stickerUrl === 'string' && msg.stickerUrl.trim().length > 0) {
      const cleanStickerUrl = truncateUnicodeSafe(msg.stickerUrl.trim(), 1500, 1800);
      if (cleanStickerUrl.length > 0) {
        payload.stickerUrl = cleanStickerUrl;
      }
    }
    if (typeof msg.text === 'string' && msg.text.length > 0) {
      const cleanText = truncateUnicodeSafe(msg.text, 600, 1800);
      if (cleanText.length > 0) {
        payload.text = cleanText;
      }
    }

    if (msg.giftData) {
      if (isPrivateRoom) {
        return {
          ok: false,
          reason: 'private_gift',
          code: 'gift/private-room',
          detail: 'Gifts are disabled in private couple rooms',
        };
      }
      const safeReceiverId = msg.giftData.receiverId
        ? sanitizeFirestoreId(msg.giftData.receiverId, '')
        : '';
      // Anti-self-gifting guard at Firestore SDK boundary
      if (!safeReceiverId || safeReceiverId === pubSender.uid) {
        return {
          ok: false,
          reason: 'invalid',
          code: 'gift/invalid-receiver',
          detail: 'Invalid gift receiver',
        };
      }
      const validAnimTypes = new Set(['sparkle', 'rocket', 'heart', 'crown', 'dragon']);
      const safeAnimType =
        msg.giftData.animationType && validAnimTypes.has(msg.giftData.animationType)
          ? msg.giftData.animationType
          : null;
      const safeRecipientSeatId =
        typeof msg.giftData.recipientSeatId === 'number' &&
        Number.isInteger(msg.giftData.recipientSeatId) &&
        msg.giftData.recipientSeatId >= 1 &&
        msg.giftData.recipientSeatId <= 8
          ? msg.giftData.recipientSeatId
          : null;
      const safeUnitCost =
        typeof msg.giftData.cost === 'number' && Number.isFinite(msg.giftData.cost)
          ? clampInt(msg.giftData.cost, 1, 100000, 10)
          : null;
      const trimmedPreviewEmoji = msg.giftData.previewEmoji
        ? truncateUnicodeSafe(msg.giftData.previewEmoji, 16, 30).trim()
        : '';

      payload.giftData = {
        giftId: msg.giftData.giftId
          ? safeNonEmptyString(msg.giftData.giftId, 60, 'gift', 62)
          : null,
        giftName: safeNonEmptyString(msg.giftData.giftName, 80, 'Gift', 116),
        giftIcon: safeNonEmptyString(msg.giftData.giftIcon, 16, '🎁', 30),
        count: clampInt(msg.giftData.count, 1, 999, 1),
        receiverName: safeNonEmptyString(msg.giftData.receiverName, 450, 'User', 480),
        receiverId: safeReceiverId,
        recipientSeatId: safeRecipientSeatId,
        cost: safeUnitCost,
        animationType: safeAnimType,
        previewEmoji: trimmedPreviewEmoji.length > 0 ? trimmedPreviewEmoji : null,
      };
    }

    try {
      const tokenRes = await activeUser.getIdTokenResult();
      if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
        await activeUser.getIdToken(true);
      }
    } catch {
      // Proceed with active session token if offline
    }

    const roomRef = doc(db, 'rooms', safeRoomId);
    const isNileshCaller =
      effectiveUid === 'Clk11cT9GfYHFpJflA7adElb1k23' ||
      isPrimaryAdminIdentity(activeUser.email, activeUser.providerData);
    const fallbackBelongsToCaller = Boolean(
      roomFallback &&
        doesRoomBelongToUid(
          roomFallback as unknown as Record<string, unknown>,
          null,
          effectiveUid
        )
    );
    const callerMayRecoverRoom = Boolean(
      isRoomAdminHint || fallbackBelongsToCaller || isNileshCaller
    );

    const isSeatLiveFresh = (updatedAtMs?: number | null): boolean => {
      if (!updatedAtMs || !hasCalibratedServerClock()) {
        // Without a calibrated server clock, let Firestore server rules evaluate request.time vs updatedAt
        return true;
      }
      return getEstimatedServerNowMs() - updatedAtMs <= 86_400_000;
    };

    const checkRoomLockAndBlockState = async (
      roomData: Record<string, unknown>
    ): Promise<{ isOwnerOrPrimary: boolean; isBlocked: boolean; isUnlocked: boolean }> => {
      if (!isNileshCaller) {
        const blockedSnap = await getDocFromServer(
          doc(db, 'rooms', safeRoomId, 'blockedUsers', effectiveUid)
        ).catch(() => null);
        if (blockedSnap && blockedSnap.exists()) {
          return { isOwnerOrPrimary: false, isBlocked: true, isUnlocked: false };
        }
      }
      const ownerIds = resolveRoomDocAdminIds(roomData, roomFallback);
      const ownerSet = new Set(ownerIds);
      const configuredAdminList = [
        ...(Array.isArray(roomData.admins) ? roomData.admins : []),
        ...(Array.isArray(roomData.adminIds) ? roomData.adminIds : []),
      ].filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
      const isRoomOrRoleAdmin =
        senderUser.role === 'admin' ||
        configuredAdminList.includes(effectiveUid);
      const isOwnerOrPrimary =
        doesRoomBelongToUid(roomData, null, effectiveUid) ||
        ownerSet.has(effectiveUid) ||
        isNileshCaller ||
        isRoomOrRoleAdmin;
      if (isOwnerOrPrimary) {
        return { isOwnerOrPrimary: true, isBlocked: false, isUnlocked: true };
      }

      const coHostSnap = await getDocFromServer(
        doc(db, 'rooms', safeRoomId, 'coHosts', effectiveUid)
      ).catch(() => getDoc(doc(db, 'rooms', safeRoomId, 'coHosts', effectiveUid)).catch(() => null));
      if (coHostSnap && coHostSnap.exists()) {
        return { isOwnerOrPrimary: true, isBlocked: false, isUnlocked: true };
      }

      if (roomData.chatMode === 'owner-only') {
        return { isOwnerOrPrimary: false, isBlocked: false, isUnlocked: false };
      }

      const serializedRoomSeats = serializeSeatsForFirestore(roomData.seats);
      const isCallerInSeatedUsers =
        Array.isArray(roomData.seatedUsers) && roomData.seatedUsers.includes(effectiveUid);
      const isCallerSeatedInParent =
        isCallerInSeatedUsers ||
        serializedRoomSeats.some((s) => s.status === 'occupied' && s.userId === effectiveUid);
      if (isCallerSeatedInParent) {
        return { isOwnerOrPrimary: false, isBlocked: false, isUnlocked: true };
      }

      const isExplicitSeatOnlyOrLocked =
        roomData.chatMode === 'seat-only' || roomData.isLocked === true;
      if (roomData.chatMode === 'everyone' && !isExplicitSeatOnlyOrLocked) {
        return { isOwnerOrPrimary: false, isBlocked: false, isUnlocked: true };
      }

      let adminOk =
        !isExplicitSeatOnlyOrLocked &&
        (roomData.adminPresent === true ||
          computeAdminPresentFromSerializedSeats(
            serializedRoomSeats,
            [...ownerIds, ...configuredAdminList],
            safeRoomId
          ));
      if (!adminOk && !isExplicitSeatOnlyOrLocked) {
        const seat1Snap = await getDocFromServer(
          doc(db, 'rooms', safeRoomId, 'seats', 'seat-1')
        ).catch(() => getDoc(doc(db, 'rooms', safeRoomId, 'seats', 'seat-1')).catch(() => null));
        if (seat1Snap && seat1Snap.exists()) {
          const parsedSeat1 = normalizeSeatSubcollectionDoc(
            seat1Snap.data() as Record<string, unknown>
          );
          if (
            parsedSeat1 &&
            parsedSeat1.status === 'occupied' &&
            parsedSeat1.userId &&
            !isMockSeedUserId(parsedSeat1.userId) &&
            (ownerSet.has(parsedSeat1.userId) ||
              configuredAdminList.includes(parsedSeat1.userId) ||
              safeRoomId === 'room-101' ||
              safeRoomId === 'room-102') &&
            isSeatLiveFresh(parsedSeat1.updatedAtMs)
          ) {
            adminOk = true;
          }
        }
      }
      if (!adminOk) {
        const seatsQ = query(
          collection(db, 'rooms', safeRoomId, 'seats'),
          where('roomId', '==', safeRoomId),
          where('visibility', '==', 'public')
        );
        const seatsSnap = await getDocsFromServer(seatsQ).catch(() =>
          getDocs(seatsQ).catch(() => null)
        );
        if (seatsSnap) {
          for (const sDoc of seatsSnap.docs) {
            const parsedSeat = normalizeSeatSubcollectionDoc(
              sDoc.data() as Record<string, unknown>
            );
            if (
              parsedSeat &&
              parsedSeat.status === 'occupied' &&
              parsedSeat.userId &&
              !isMockSeedUserId(parsedSeat.userId) &&
              (parsedSeat.userId === effectiveUid ||
                (!isExplicitSeatOnlyOrLocked &&
                  (ownerSet.has(parsedSeat.userId) ||
                    (parsedSeat.id === 1 &&
                      (safeRoomId === 'room-101' ||
                        safeRoomId === 'room-102' ||
                        ownerIds.length === 0))) &&
                  isSeatLiveFresh(parsedSeat.updatedAtMs)))
            ) {
              adminOk = true;
              break;
            }
          }
        }
      }
      return { isOwnerOrPrimary: false, isBlocked: false, isUnlocked: adminOk };
    };

    let knownOwnerOrPrimary = callerMayRecoverRoom;
    const canUseDirectMessageFastPath =
      Boolean(roomFallback) &&
      !inFlightRoomCreations.has(safeRoomId) &&
      ((Boolean(msg.giftData) && !isPrivateRoom && !isPrivateCoupleRoom(roomFallback)) ||
        isRoomAdminHint ||
        isNileshCaller ||
        (!roomFallback?.isLocked &&
          roomFallback?.chatMode !== 'owner-only' &&
          roomFallback?.chatMode !== 'seat-only'));

    // Verify parent room document & lock state before gift writes (and on chat error/missing-room fallback)
    if (!canUseDirectMessageFastPath) {
      try {
        const pendingCreate = inFlightRoomCreations.get(safeRoomId);
        if (pendingCreate) {
          await pendingCreate.catch(() => null);
        }
        let roomSnap = await getDocFromServer(roomRef).catch(async (err) => {
          if (isFirestoreOfflineNetworkError(err)) {
            return await getDoc(roomRef);
          }
          throw err;
        });
        if (!roomSnap.exists() && (safeRoomId === 'room-101' || safeRoomId === 'room-102')) {
          await ensureDefaultRoomsSeeded(effectiveUid, activeUser.email, activeUser.providerData).catch(
            () => {}
          );
          roomSnap = await getDocFromServer(roomRef).catch(async (err) => {
            if (isFirestoreOfflineNetworkError(err)) {
              return await getDoc(roomRef);
            }
            throw err;
          });
        }
        if (!roomSnap.exists() && callerMayRecoverRoom && roomFallback) {
          await createRoomInFirestore({
            roomId: safeRoomId,
            name: roomFallback.name || 'My Voice Room',
            category: roomFallback.category || 'Lounge',
            isPrivate: isPrivateCoupleRoom(roomFallback) || isPrivateRoom,
            hostUser: senderUser,
            authUid: effectiveUid,
          }).catch(() => null);
          roomSnap = await getDocFromServer(roomRef).catch(async (err) => {
            if (isFirestoreOfflineNetworkError(err)) {
              return await getDoc(roomRef);
            }
            throw err;
          });
        }
        if (!roomSnap.exists()) {
          return {
            ok: false,
            reason: 'not_found',
            code: 'not-found',
            detail: 'Room document missing',
          };
        }
        const roomData = roomSnap.data() as Record<string, unknown>;
        if (msg.giftData && isPrivateCoupleRoom(roomData)) {
          return {
            ok: false,
            reason: 'private_gift',
            code: 'gift/private-room',
            detail: 'Gifts are disabled in private couple rooms',
          };
        }
        const stateCheck = await checkRoomLockAndBlockState(roomData);
        knownOwnerOrPrimary = stateCheck.isOwnerOrPrimary || isNileshCaller || isRoomAdminHint;
        if (stateCheck.isBlocked) {
          return {
            ok: false,
            reason: 'blocked',
            code: 'permission-denied',
            detail: 'Blocked in this room',
          };
        }
        const isExplicitRoomLockRule =
          roomData.chatMode === 'owner-only' ||
          roomData.chatMode === 'seat-only' ||
          roomData.isLocked === true;
        if (
          !msg.giftData &&
          isExplicitRoomLockRule &&
          !knownOwnerOrPrimary &&
          !stateCheck.isUnlocked
        ) {
          return {
            ok: false,
            reason: 'locked',
            code: 'permission-denied',
            detail: 'Room chat is locked',
          };
        }
      } catch (preCheckErr) {
        if (!isFirestoreOfflineNetworkError(preCheckErr)) {
          const cachedRoomSnap = await getDoc(roomRef).catch(() => null);
          if (cachedRoomSnap && !cachedRoomSnap.exists() && !callerMayRecoverRoom) {
            return {
              ok: false,
              reason: 'not_found',
              code: 'not-found',
              detail: 'Room document missing',
            };
          }
          if (cachedRoomSnap && cachedRoomSnap.exists()) {
            const cachedData = cachedRoomSnap.data() as Record<string, unknown>;
            if (msg.giftData && isPrivateCoupleRoom(cachedData)) {
              return {
                ok: false,
                reason: 'private_gift',
                code: 'gift/private-room',
                detail: 'Gifts are disabled in private couple rooms',
              };
            }
          }
        }
      }
    }

    const msgRef = doc(db, 'rooms', safeRoomId, 'messages', safeMsgId);
    try {
      try {
        await setDoc(msgRef, payload);
      } catch (firstErr) {
        if (auth.currentUser) {
          await auth.currentUser.getIdToken(true).catch(() => {});
        }
        const afterFirstSnap = await getDocFromServer(msgRef).catch(() =>
          getDoc(msgRef).catch(() => null)
        );
        if (afterFirstSnap && afterFirstSnap.exists()) {
          return { ok: true };
        }
        let latestRoomSnap = await getDocFromServer(roomRef).catch(() =>
          getDoc(roomRef).catch(() => null)
        );
        if (
          (!latestRoomSnap || !latestRoomSnap.exists()) &&
          (safeRoomId === 'room-101' || safeRoomId === 'room-102')
        ) {
          await ensureDefaultRoomsSeeded(
            effectiveUid,
            activeUser.email,
            activeUser.providerData
          ).catch(() => {});
          latestRoomSnap = await getDocFromServer(roomRef).catch(() =>
            getDoc(roomRef).catch(() => null)
          );
        }
        if ((!latestRoomSnap || !latestRoomSnap.exists()) && callerMayRecoverRoom && roomFallback) {
          await createRoomInFirestore({
            roomId: safeRoomId,
            name: roomFallback.name || 'My Voice Room',
            category: roomFallback.category || 'Lounge',
            isPrivate: isPrivateCoupleRoom(roomFallback) || isPrivateRoom,
            hostUser: senderUser,
            authUid: effectiveUid,
          }).catch(() => null);
          latestRoomSnap = await getDocFromServer(roomRef).catch(() =>
            getDoc(roomRef).catch(() => null)
          );
        }
        if (latestRoomSnap && !latestRoomSnap.exists()) {
          return {
            ok: false,
            reason: 'not_found',
            code: 'not-found',
            detail: 'Room document missing',
          };
        }
        if (
          latestRoomSnap &&
          latestRoomSnap.exists() &&
          msg.giftData &&
          isPrivateCoupleRoom(latestRoomSnap.data() as Record<string, unknown>)
        ) {
          return {
            ok: false,
            reason: 'private_gift',
            code: 'gift/private-room',
            detail: 'Gifts are disabled in private couple rooms',
          };
        }
        // Single idempotent retry using the exact same deterministic message ID & timestamp
        try {
          await setDoc(msgRef, {
            ...payload,
            createdAt: serverTimestamp(),
          });
        } catch (retryErr) {
          const errSnap = await getDocFromServer(msgRef).catch(() => null);
          if (errSnap && errSnap.exists()) {
            return { ok: true };
          }
          const finalErr = retryErr || firstErr;
          const errCode = (finalErr as { code?: string } | null)?.code || '';
          const errDetail =
            finalErr instanceof Error ? finalErr.message : String(finalErr);
          if (msg.giftData) {
            console.error('GIFT ERROR CODE:', errCode || 'unknown');
            console.error('GIFT ERROR MSG:', errDetail);
          }
          console.error('sendRoomMessageDetailedInFirestore write error:', {
            roomId: safeRoomId,
            msgId: safeMsgId,
            senderUid: pubSender.uid,
            senderRole: pubSender.role,
            isNileshCaller,
            code: errCode,
            detail: errDetail,
            isOwnerOrPrimary: knownOwnerOrPrimary,
          });
          if (isFirestoreOfflineNetworkError(finalErr)) {
            return {
              ok: false,
              reason: 'network',
              code: errCode || 'unavailable',
              detail: errDetail,
            };
          }
          if (
            errCode === 'permission-denied' ||
            errDetail.toLowerCase().includes('permission') ||
            errDetail.toLowerCase().includes('insufficient permissions')
          ) {
            if (latestRoomSnap && latestRoomSnap.exists()) {
              const postCheck = await checkRoomLockAndBlockState(
                latestRoomSnap.data() as Record<string, unknown>
              ).catch(() => null);
              if (postCheck?.isBlocked) {
                return {
                  ok: false,
                  reason: 'blocked',
                  code: errCode || 'permission-denied',
                  detail: 'You are blocked from sending in this room.',
                };
              }
              if (!msg.giftData && postCheck && !postCheck.isOwnerOrPrimary && !postCheck.isUnlocked) {
                return {
                  ok: false,
                  reason: 'locked',
                  code: errCode || 'permission-denied',
                  detail: errDetail,
                };
              }
            }
            if (msg.giftData) {
              console.error('GIFT PERMISSION DIAGNOSTIC:', {
                roomId: safeRoomId,
                roomExists: Boolean(latestRoomSnap && latestRoomSnap.exists()),
                isPrivateRoomDoc: latestRoomSnap?.exists()
                  ? isPrivateCoupleRoom(latestRoomSnap.data() as Record<string, unknown>)
                  : null,
                senderUid: pubSender.uid,
                authUid: activeUser.uid,
                receiverId: (payload.giftData as { receiverId?: string } | undefined)?.receiverId,
                nameLen: pubSender.name.length,
                avatarLen: pubSender.avatar.length,
                frameLen: pubSender.equippedFrame?.length || 0,
                bubbleLen: pubSender.equippedBubble?.length || 0,
              });
            }
            return {
              ok: false,
              reason: msg.giftData || knownOwnerOrPrimary ? 'permission' : 'locked',
              code: errCode || 'permission-denied',
              detail: errDetail,
            };
          }
          return {
            ok: false,
            reason: 'unknown',
            code: errCode || 'unknown',
            detail: errDetail,
          };
        }
      }
      return { ok: true };
    } catch (error) {
      const errCode = (error as { code?: string } | null)?.code || '';
      const errDetail = error instanceof Error ? error.message : String(error);
      if (msg.giftData) {
        console.error('GIFT ERROR CODE:', errCode || 'unknown');
        console.error('GIFT ERROR MSG:', errDetail);
      }
      console.error('sendRoomMessageDetailedInFirestore unexpected error:', {
        roomId: safeRoomId,
        msgId: safeMsgId,
        code: errCode,
        detail: errDetail,
      });
      return {
        ok: false,
        reason: isFirestoreOfflineNetworkError(error) ? 'network' : 'unknown',
        code: errCode || (isFirestoreOfflineNetworkError(error) ? 'unavailable' : 'unknown'),
        detail: errDetail,
      };
    }
  })();

  inFlightRoomMessageWrites.set(inFlightKey, writePromise);
  try {
    return await writePromise;
  } finally {
    inFlightRoomMessageWrites.delete(inFlightKey);
  }
}

export async function sendRoomMessageInFirestore(params: {
  roomId: string;
  msg: Message;
  senderUser: User;
  authUid: string;
  isPrivateRoom?: boolean;
  roomFallback?: Chatroom | null;
  isRoomAdminHint?: boolean;
}): Promise<boolean> {
  const result = await sendRoomMessageDetailedInFirestore(params);
  return result.ok;
}

export async function sendGiftMessageOnlyInFirestore(params: {
  roomId: string;
  msg: Message;
  senderUser: User;
  authUid: string;
  roomFallback?: Chatroom | null;
  isRoomAdminHint?: boolean;
}): Promise<{ ok: boolean; code?: string; detail?: string }> {
  const {
    roomId,
    msg,
    senderUser,
    authUid,
    roomFallback = null,
    isRoomAdminHint = false,
  } = params;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');

  // Wait briefly on cold mobile start if Firebase Auth session is still hydrating
  if (!auth.currentUser && authUid) {
    for (let attempt = 0; attempt < 8; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (auth.currentUser) break;
    }
  }

  const activeUser = auth.currentUser;
  if (!activeUser) {
    console.log('Gift Write Path:', `rooms/${safeRoomId}/messages`, 'Error:', 'auth/no-current-user');
    return { ok: false, code: 'auth/no-current-user', detail: 'No active auth user' };
  }

  const effectiveUid = sanitizeFirestoreId(activeUser.uid || authUid, '');
  if (!effectiveUid) {
    console.log('Gift Write Path:', `rooms/${safeRoomId}/messages`, 'Error:', 'auth/invalid-uid');
    return { ok: false, code: 'auth/invalid-uid', detail: 'Empty authenticated UID' };
  }

  const safeMsgId = sanitizeFirestoreId(msg.id, `gift-msg-${Date.now()}`);
  const pubSender = toPublicRoomUser(senderUser, effectiveUid);
  const safeText =
    truncateUnicodeSafe((msg.message || msg.text || 'Gift').trim(), 600, 1800) || 'Gift';
  const stableClientCreatedMs =
    typeof msg.createdAtMs === 'number' &&
    Number.isFinite(msg.createdAtMs) &&
    msg.createdAtMs > 0
      ? Math.floor(msg.createdAtMs)
      : Date.now();

  const payload: Record<string, unknown> = {
    id: safeMsgId,
    roomId: safeRoomId,
    visibility: 'public',
    senderUid: pubSender.uid,
    user: pubSender,
    type: 'gift',
    message: safeText,
    time: safeNonEmptyString(msg.time || 'now', 24, 'now', 30),
    createdAtMs: stableClientCreatedMs,
    createdAt: serverTimestamp(),
  };

  if (typeof msg.text === 'string' && msg.text.length > 0) {
    const cleanText = truncateUnicodeSafe(msg.text, 600, 1800);
    if (cleanText.length > 0) {
      payload.text = cleanText;
    }
  }

  const withWriteTimeout = async <T,>(
    promise: Promise<T>,
    timeoutMs: number,
    timeoutCode: string,
    timeoutDetail: string
  ): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => {
            const err = new Error(timeoutDetail) as Error & { code?: string };
            err.code = timeoutCode;
            reject(err);
          }, timeoutMs);
        }),
      ]);
    } finally {
      if (timer !== null) {
        clearTimeout(timer);
      }
    }
  };

  if (msg.giftData) {
    const safeReceiverId = msg.giftData.receiverId
      ? sanitizeFirestoreId(msg.giftData.receiverId, '')
      : '';
    if (!safeReceiverId || safeReceiverId === pubSender.uid || isMockSeedUserId(safeReceiverId)) {
      console.log('Gift Write Path:', `rooms/${safeRoomId}/messages`, 'Error:', 'gift/invalid-receiver');
      return { ok: false, code: 'gift/invalid-receiver', detail: 'Invalid gift receiver' };
    }
    const validAnimTypes = new Set(['sparkle', 'rocket', 'heart', 'crown', 'dragon']);
    const safeAnimType =
      msg.giftData.animationType && validAnimTypes.has(msg.giftData.animationType)
        ? msg.giftData.animationType
        : null;
    const safeRecipientSeatId =
      typeof msg.giftData.recipientSeatId === 'number' &&
      Number.isInteger(msg.giftData.recipientSeatId) &&
      msg.giftData.recipientSeatId >= 1 &&
      msg.giftData.recipientSeatId <= 8
        ? msg.giftData.recipientSeatId
        : null;
    const safeUnitCost =
      typeof msg.giftData.cost === 'number' && Number.isFinite(msg.giftData.cost)
        ? clampInt(msg.giftData.cost, 1, 100000, 10)
        : null;
    const trimmedPreviewEmoji = msg.giftData.previewEmoji
      ? truncateUnicodeSafe(msg.giftData.previewEmoji, 16, 30).trim()
      : '';

    const giftPayload: Record<string, unknown> = {
      giftName: safeNonEmptyString(msg.giftData.giftName, 80, 'Gift', 116),
      giftIcon: safeNonEmptyString(msg.giftData.giftIcon, 16, '🎁', 30),
      count: clampInt(msg.giftData.count, 1, 999, 1),
      receiverName: safeNonEmptyString(msg.giftData.receiverName, 450, 'User', 480),
      receiverId: safeReceiverId,
    };
    if (msg.giftData.giftId) {
      giftPayload.giftId = safeNonEmptyString(msg.giftData.giftId, 60, 'gift', 62);
    }
    if (typeof msg.giftData.giftImage === 'string' && msg.giftData.giftImage.trim().length > 0) {
      const cleanGiftImage = truncateUnicodeSafe(msg.giftData.giftImage.trim(), 1900, 3800);
      if (cleanGiftImage.length > 0) {
        giftPayload.giftImage = cleanGiftImage;
      }
    }
    if (safeRecipientSeatId !== null) {
      giftPayload.recipientSeatId = safeRecipientSeatId;
    }
    if (safeUnitCost !== null) {
      giftPayload.cost = safeUnitCost;
    }
    if (safeAnimType !== null) {
      giftPayload.animationType = safeAnimType;
    }
    if (trimmedPreviewEmoji.length > 0) {
      giftPayload.previewEmoji = trimmedPreviewEmoji;
    }
    payload.giftData = giftPayload;
  }

  const pendingRoomCreate = inFlightRoomCreations.get(safeRoomId);
  if (pendingRoomCreate) {
    await withWriteTimeout(
      pendingRoomCreate,
      1500,
      'room/create-timeout',
      'Pending room creation timed out'
    ).catch(() => null);
  }

  const msgRef = doc(db, 'rooms', safeRoomId, 'messages', safeMsgId);
  try {
    await withWriteTimeout(
      setDoc(msgRef, payload),
      5000,
      'unavailable',
      'Gift write timed out waiting for server'
    );
    return { ok: true };
  } catch (firstErr: unknown) {
    const firstErrCode = (firstErr as { code?: string } | null)?.code || 'unknown';
    console.log('Gift Write Path:', `rooms/${safeRoomId}/messages`, 'Error:', firstErrCode);

    if (firstErrCode === 'unavailable' || firstErrCode === 'deadline-exceeded') {
      const alreadyWrittenSnap = await withWriteTimeout(
        getDocFromServer(msgRef),
        1800,
        'unavailable',
        'Server check timed out'
      ).catch(() => null);
      if (alreadyWrittenSnap && alreadyWrittenSnap.exists()) {
        return { ok: true };
      }
    }

    if (
      auth.currentUser &&
      (firstErrCode.startsWith('auth/') || firstErrCode === 'permission-denied')
    ) {
      await withWriteTimeout(
        auth.currentUser.getIdToken(true),
        1500,
        'auth/refresh-timeout',
        'Token refresh timed out'
      ).catch(() => {});
    }

    // Cache-first room check to avoid redundant server latency if room doc is already local
    const roomRef = doc(db, 'rooms', safeRoomId);
    let roomSnap = await getDoc(roomRef).catch(() => null);
    if (!roomSnap || !roomSnap.exists()) {
      roomSnap = await withWriteTimeout(
        getDocFromServer(roomRef),
        2000,
        'unavailable',
        'Room lookup timed out'
      ).catch(() => null);
    }
    const isNileshCaller =
      effectiveUid === 'Clk11cT9GfYHFpJflA7adElb1k23' ||
      isPrimaryAdminIdentity(activeUser.email, activeUser.providerData);
    const fallbackBelongsToCaller = Boolean(
      roomFallback &&
        doesRoomBelongToUid(
          roomFallback as unknown as Record<string, unknown>,
          null,
          effectiveUid
        )
    );
    const callerMayRecoverRoom = Boolean(
      isRoomAdminHint || fallbackBelongsToCaller || isNileshCaller
    );

    if ((!roomSnap || !roomSnap.exists()) && (safeRoomId === 'room-101' || safeRoomId === 'room-102')) {
      await withWriteTimeout(
        ensureDefaultRoomsSeeded(
          effectiveUid,
          activeUser.email,
          activeUser.providerData
        ),
        3000,
        'unavailable',
        'Default room seed timed out'
      ).catch(() => {});
    } else if ((!roomSnap || !roomSnap.exists()) && callerMayRecoverRoom && roomFallback) {
      await withWriteTimeout(
        createRoomInFirestore({
          roomId: safeRoomId,
          name: roomFallback.name || 'My Voice Room',
          category: roomFallback.category || 'Lounge',
          isPrivate: isPrivateCoupleRoom(roomFallback),
          hostUser: senderUser,
          authUid: effectiveUid,
        }),
        3000,
        'unavailable',
        'Room recovery timed out'
      ).catch(() => null);
    }

    if (roomSnap?.exists() && isPrivateCoupleRoom(roomSnap.data() as Record<string, unknown>)) {
      return {
        ok: false,
        code: 'gift/private-room',
        detail: 'Gifts are disabled in private couple rooms',
      };
    }

    const rData = roomSnap?.exists()
      ? (roomSnap.data() as Record<string, unknown>)
      : null;
    if (!isNileshCaller && roomSnap?.exists() && firstErrCode === 'permission-denied') {
      const blockedSnap = await withWriteTimeout(
        getDoc(doc(db, 'rooms', safeRoomId, 'blockedUsers', effectiveUid)),
        1200,
        'unavailable',
        'Block check timed out'
      ).catch(() => null);
      if (blockedSnap && blockedSnap.exists()) {
        return {
          ok: false,
          code: 'gift/blocked-in-room',
          detail: 'You are blocked from sending gifts in this room',
        };
      }
    }

    const tryWriteGiftDoc = async (
      targetRef: ReturnType<typeof doc>,
      docData: Record<string, unknown>,
      label: string
    ): Promise<{ ok: boolean; err: unknown; code: string }> => {
      try {
        await withWriteTimeout(
          setDoc(targetRef, {
            ...docData,
            createdAt: serverTimestamp(),
          }),
          3500,
          'unavailable',
          `${label} timed out waiting for server`
        );
        return { ok: true, err: null, code: '' };
      } catch (err: unknown) {
        const code = (err as { code?: string } | null)?.code || '';
        if (
          code === 'unavailable' ||
          code === 'deadline-exceeded' ||
          code === 'already-exists'
        ) {
          const checkSnap = await withWriteTimeout(
            getDocFromServer(targetRef),
            1800,
            'unavailable',
            'Server confirmation timed out'
          ).catch(() => null);
          if (checkSnap && checkSnap.exists()) {
            const existingData = checkSnap.data() as Record<string, unknown> | undefined;
            if (
              existingData?.senderUid === effectiveUid ||
              existingData?.senderId === effectiveUid
            ) {
              return { ok: true, err: null, code: '' };
            }
          }
        }
        return { ok: false, err, code };
      }
    };

    let lastAttemptStage = 'full-retry';
    let lastAttemptResult = await tryWriteGiftDoc(msgRef, payload, 'Gift retry');

    if (
      !lastAttemptResult.ok &&
      lastAttemptResult.code === 'permission-denied' &&
      payload.giftData
    ) {
      // Compatibility Fallback 1: Legacy RoomMessage without optional type/text keys (preserves full giftData)
      const legacyNoTypeTextPayload: Record<string, unknown> = {
        id: payload.id,
        roomId: payload.roomId,
        visibility: payload.visibility,
        senderUid: payload.senderUid,
        user: payload.user,
        message: payload.message,
        time: payload.time,
        createdAtMs: payload.createdAtMs,
        createdAt: payload.createdAt,
        giftData: payload.giftData,
      };
      lastAttemptStage = 'legacy-no-type-text';
      lastAttemptResult = await tryWriteGiftDoc(
        msgRef,
        legacyNoTypeTextPayload,
        'Gift legacy message retry'
      );

      if (
        !lastAttemptResult.ok &&
        lastAttemptResult.code === 'permission-denied'
      ) {
        // Compatibility Fallback 2: Core 5-key giftData (giftName, giftIcon, count, receiverName, receiverId)
        const fullGiftData = payload.giftData as Record<string, unknown>;
        const coreGiftData: Record<string, unknown> = {
          giftName: fullGiftData.giftName,
          giftIcon: fullGiftData.giftIcon,
          count: fullGiftData.count,
          receiverName: fullGiftData.receiverName,
          receiverId: fullGiftData.receiverId,
        };
        lastAttemptStage = 'legacy-core-gift';
        lastAttemptResult = await tryWriteGiftDoc(
          msgRef,
          {
            ...legacyNoTypeTextPayload,
            giftData: coreGiftData,
          },
          'Gift core metadata retry'
        );

        if (
          !lastAttemptResult.ok &&
          lastAttemptResult.code === 'permission-denied'
        ) {
          // Compatibility Fallback 3: Write /rooms/{roomId}/gifts/{giftId} + base 9-key RoomMessage (exact entryMsg schema)
          const giftCount = clampInt(fullGiftData.count, 1, 999, 1);
          const unitCost =
            typeof fullGiftData.cost === 'number' && Number.isFinite(fullGiftData.cost)
              ? clampInt(fullGiftData.cost, 0, 1000000, 10)
              : 10;
          const giftDocRef = doc(db, 'rooms', safeRoomId, 'gifts', safeMsgId);
          const giftRecordPayload: Record<string, unknown> = {
            id: safeMsgId,
            roomId: safeRoomId,
            visibility: 'public',
            giftId:
              typeof fullGiftData.giftId === 'string' && fullGiftData.giftId
                ? fullGiftData.giftId
                : 'gift',
            giftName: fullGiftData.giftName,
            giftIcon: fullGiftData.giftIcon,
            senderId: pubSender.uid,
            senderName: pubSender.name,
            receiverId: fullGiftData.receiverId,
            receiverName: fullGiftData.receiverName,
            price: Math.max(0, Math.min(10000000, unitCost * giftCount)),
            count: giftCount,
            createdAt: serverTimestamp(),
          };
          const baseNineKeyMsgPayload: Record<string, unknown> = {
            id: payload.id,
            roomId: payload.roomId,
            visibility: payload.visibility,
            senderUid: payload.senderUid,
            user: payload.user,
            message: payload.message,
            time: payload.time,
            createdAtMs: payload.createdAtMs,
            createdAt: payload.createdAt,
          };
          lastAttemptStage = 'gifts-subcollection-and-base-msg';
          const [giftSubRes, baseMsgRes] = await Promise.all([
            tryWriteGiftDoc(giftDocRef, giftRecordPayload, 'Gift subcollection write'),
            tryWriteGiftDoc(msgRef, baseNineKeyMsgPayload, 'Gift base message write'),
          ]);
          if (giftSubRes.ok || baseMsgRes.ok) {
            return { ok: true };
          }
          lastAttemptResult = baseMsgRes;
        }
      }
    }

    if (lastAttemptResult.ok) {
      return { ok: true };
    }

    const retryErr = lastAttemptResult.err;
    const retryErrCode = lastAttemptResult.code;
    const errCode = retryErrCode || firstErrCode || 'unknown';
    const errDetail = retryErr instanceof Error ? retryErr.message : String(retryErr);
    if (errCode === 'permission-denied') {
      console.error('GIFT PERMISSION DIAGNOSTIC:', {
        roomId: safeRoomId,
        msgId: safeMsgId,
        stage: lastAttemptStage,
        firstErrCode,
        errDetail,
        roomExists: Boolean(roomSnap && roomSnap.exists()),
        roomVisibility: rData?.visibility ?? null,
        roomIsPrivate: rData?.isPrivate ?? null,
        roomType: rData?.roomType ?? null,
        roomCategory: rData?.category ?? null,
        roomDocKeys: rData ? Object.keys(rData) : [],
        senderUid: pubSender.uid,
        authUid: activeUser.uid,
        messageLen: typeof payload.message === 'string' ? payload.message.length : 0,
        textLen: typeof payload.text === 'string' ? payload.text.length : 0,
        time: payload.time ?? null,
        senderSummary: {
          numericId: pubSender.numericId,
          nameLen: pubSender.name.length,
          avatarLen: pubSender.avatar.length,
          level: pubSender.level,
          role: pubSender.role,
          coins: pubSender.coins,
          equippedFrame: pubSender.equippedFrame,
          equippedBubble: pubSender.equippedBubble,
        },
        giftData: payload.giftData ?? null,
        payloadKeys: Object.keys(payload),
      });
    }
    console.log('Gift Write Path:', `rooms/${safeRoomId}/messages`, 'Error:', errCode);
    return { ok: false, code: errCode, detail: errDetail };
  }
}

export async function deleteExpiredRoomMessagesInFirestore(
  roomId: string,
  expiredMessageIds: string[]
): Promise<number> {
  if (!auth.currentUser || expiredMessageIds.length === 0) return 0;
  const safeRoomId = sanitizeFirestoreId(roomId, '');
  if (!safeRoomId) return 0;

  const uniqueIds = Array.from(
    new Set(
      expiredMessageIds
        .map((id) => sanitizeFirestoreId(id, ''))
        .filter((id) => Boolean(id))
    )
  );
  if (uniqueIds.length === 0) return 0;

  if (!hasObservedServerClock) {
    try {
      const selfPresenceRef = doc(db, 'rooms', safeRoomId, 'presence', auth.currentUser.uid);
      const presenceSnap = await getDocFromServer(selfPresenceRef).catch(() => null);
      if (presenceSnap && presenceSnap.exists()) {
        const pData = presenceSnap.data();
        const sMs = pData?.updatedAt instanceof Timestamp ? pData.updatedAt.toMillis() : 0;
        const cMs = typeof pData?.updatedAtMs === 'number' ? pData.updatedAtMs : 0;
        if (sMs > 0 && cMs > 0) {
          updateServerClockOffsetFromDoc(sMs, cMs, false);
        }
      }
    } catch {
      // Skip deletion until server clock is calibrated
    }
  }

  if (!hasObservedServerClock) {
    return 0;
  }

  let deletedCount = 0;
  for (const msgId of uniqueIds) {
    const msgRef = doc(db, 'rooms', safeRoomId, 'messages', msgId);
    try {
      const serverSnap = await getDocFromServer(msgRef).catch((err) => {
        if (isFirestoreOfflineNetworkError(err)) return null;
        return null;
      });
      if (!serverSnap) continue;
      if (!serverSnap.exists()) {
        // Already deleted concurrently by another client; avoid resource != null PERMISSION_DENIED
        deletedCount += 1;
        continue;
      }
      const serverData = serverSnap.data();
      if (!(serverData?.createdAt instanceof Timestamp)) {
        // Legacy doc without server Timestamp cannot pass strict 24h timestamp rule
        continue;
      }
      const serverCreatedMs = serverData.createdAt.toMillis();
      if (getEstimatedServerNowMs() - serverCreatedMs < ROOM_MESSAGE_TTL_MS + 15_000) {
        continue;
      }
      await deleteDoc(msgRef);
      deletedCount += 1;
    } catch (error) {
      // Background 24h TTL cleanup is opportunistic; ignore concurrent/clock-boundary rejections cleanly
      const code = (error as { code?: string })?.code || '';
      if (
        code === 'permission-denied' ||
        code === 'not-found' ||
        isFirestoreOfflineNetworkError(error)
      ) {
        continue;
      }
    }
  }
  return deletedCount;
}

export async function updateRoomGiftAndTreasureInFirestore(params: {
  roomId: string;
  nextTreasureProgress: number;
  giftEvent?: {
    eventId: string;
    receiverId: string | null;
    senderName: string;
    receiverName: string;
    giftIcon: string;
    giftName: string;
    count: number;
  };
}): Promise<void> {
  const { roomId, nextTreasureProgress, giftEvent } = params;
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const roomRef = doc(db, 'rooms', safeRoomId);
  const seat1Ref = doc(db, 'rooms', safeRoomId, 'seats', 'seat-1');

  const safeCallerUid = sanitizeFirestoreId(auth.currentUser.uid, '');
  const isNileshCaller = isPrimaryAdminIdentity(
    auth.currentUser.email,
    auth.currentUser.providerData
  );

  try {
    const tokenRes = await auth.currentUser.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await auth.currentUser.getIdToken(true);
    }
  } catch {
    // Proceed with current session token if offline
  }

  const clampedTreasureProgress = clampInt(nextTreasureProgress, 0, 100000, 0);

  const executeGiftAndTreasureTx = async (): Promise<void> => {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const data = snap.data() as Record<string, unknown>;
      if (isPrivateCoupleRoom(data)) {
        return;
      }
      const updatePayload: Record<string, unknown> = {
        treasureProgress: clampedTreasureProgress,
        updatedAt: serverTimestamp(),
      };
      if (giftEvent) {
        const sanitizedReceiverId = giftEvent.receiverId
          ? sanitizeFirestoreId(giftEvent.receiverId, '')
          : '';
        // Never persist a self-gift animation target
        if (sanitizedReceiverId && sanitizedReceiverId === safeCallerUid) {
          return;
        }
        updatePayload.lastGiftEventId = sanitizeFirestoreId(
          giftEvent.eventId,
          `gift-${Date.now()}`
        );
        updatePayload.lastGiftAnimationFor = sanitizedReceiverId || null;
        updatePayload.lastGiftSenderName = safeNonEmptyString(
          giftEvent.senderName,
          450,
          'Member',
          480
        );
        updatePayload.lastGiftReceiverName = safeNonEmptyString(
          giftEvent.receiverName,
          450,
          'User',
          480
        );
        updatePayload.lastGiftIcon = safeNonEmptyString(giftEvent.giftIcon, 16, '🎁', 30);
        updatePayload.lastGiftName = safeNonEmptyString(giftEvent.giftName, 80, 'Gift', 116);
        updatePayload.lastGiftCount = clampInt(giftEvent.count, 1, 999, 1);
      }
      tx.update(roomRef, updatePayload);
    });
  };

  try {
    try {
      await executeGiftAndTreasureTx();
    } catch (firstErr) {
      if (auth.currentUser) {
        await auth.currentUser.getIdToken(true).catch(() => {});
      }
      try {
        await executeGiftAndTreasureTx();
      } catch (retryErr) {
        const preSnap = await getDoc(roomRef).catch(() => null);
        const preData = preSnap?.exists()
          ? (preSnap.data() as Record<string, unknown>)
          : null;
        const docAdminId = preData ? resolveRoomDocAdminId(preData) : '';
        const canHealRoom =
          Boolean(
            preData &&
              ((safeCallerUid && docAdminId && safeCallerUid === docAdminId) ||
                isNileshCaller)
          );
        if (!canHealRoom || !preData || isPrivateCoupleRoom(preData)) {
          throw retryErr;
        }
        const normalizedSeats = serializeSeatsForFirestore(preData.seats);
        const resolvedHostId =
          safeRoomId === 'room-101' && isNileshCaller && safeCallerUid
            ? safeCallerUid
            : sanitizeFirestoreId(String(preData.hostId || safeCallerUid), safeCallerUid);
        const resolvedHostUid =
          safeRoomId === 'room-101' && isNileshCaller && safeCallerUid
            ? safeCallerUid
            : sanitizeFirestoreId(String(preData.hostUid || resolvedHostId), resolvedHostId);
        const resolvedAdminId =
          safeRoomId === 'room-101' && isNileshCaller && safeCallerUid
            ? safeCallerUid
            : sanitizeFirestoreId(
                String(preData.adminId || preData.hostId || preData.createdBy || resolvedHostId),
                resolvedHostId
              );
        const healedPayload: Record<string, unknown> = {
          id: safeRoomId,
          name: safeNonEmptyString(preData.name, 450, 'Live Voice Room', 480),
          roomType: 'treasure',
          isPrivate: false,
          category: safeNonEmptyString(preData.category, 40, 'Lounge'),
          adminName: safeNonEmptyString(preData.adminName, 450, 'Admin', 480),
          adminPhoto: safeUrlString(
            preData.adminPhoto,
            60000,
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
          ),
          adminId: resolvedAdminId,
          hostId: resolvedHostId,
          hostUid: resolvedHostUid,
          createdBy: resolvedAdminId,
          adminPresent: computeAdminPresentFromSerializedSeats(
            normalizedSeats,
            resolvedAdminId
          ),
          visibility: 'public',
          activeUsersCount: clampInt(preData.activeUsersCount, 0, 10000, 1),
          treasureProgress: clampedTreasureProgress,
          seats: normalizedSeats,
          backgroundUrl: safeUrlString(
            preData.backgroundUrl,
            120000,
            'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&q=80'
          ),
          createdAt:
            preData.createdAt instanceof Timestamp
              ? preData.createdAt
              : serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof preData.openToBattle === 'boolean') {
          healedPayload.openToBattle = preData.openToBattle;
        }
        if (typeof preData.roomTheme === 'string' && resolveActiveRoomThemeToken(preData.roomTheme)) {
          healedPayload.roomTheme = preData.roomTheme.slice(0, 128);
        }
        if (typeof preData.currentSong === 'string' && preData.currentSong) {
          healedPayload.currentSong = truncateUnicodeSafe(preData.currentSong, 200, 500);
        }
        if (giftEvent) {
          healedPayload.lastGiftEventId = sanitizeFirestoreId(
            giftEvent.eventId,
            `gift-${Date.now()}`
          );
          healedPayload.lastGiftAnimationFor = giftEvent.receiverId
            ? sanitizeFirestoreId(giftEvent.receiverId)
            : null;
        } else {
          if (typeof preData.lastGiftAnimationFor === 'string' && preData.lastGiftAnimationFor) {
            healedPayload.lastGiftAnimationFor = preData.lastGiftAnimationFor.slice(0, 128);
          }
          if (typeof preData.lastGiftEventId === 'string' && preData.lastGiftEventId) {
            healedPayload.lastGiftEventId = preData.lastGiftEventId.slice(0, 128);
          }
        }
        await setDoc(roomRef, healedPayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${safeRoomId}`);
  }
}

export async function updateRoomThemeInFirestore(params: {
  roomId: string;
  authUid: string;
  roomThemeToken: string | null;
}): Promise<boolean> {
  const { roomId, authUid, roomThemeToken } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return false;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const roomRef = doc(db, 'rooms', safeRoomId);

  const validToken =
    roomThemeToken && resolveActiveRoomThemeToken(roomThemeToken)
      ? roomThemeToken.slice(0, 128)
      : null;

  try {
    await updateDoc(roomRef, {
      roomTheme: validToken,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export function parseFirestoreUserDoc(
  d: Record<string, unknown>,
  safeUid: string
): Partial<User> {
  const rawFront =
    typeof d.frontDP === 'string' && d.frontDP.length <= 250000
      ? d.frontDP
      : typeof d.avatar === 'string' && d.avatar.length <= 250000
        ? d.avatar
        : undefined;
  const rawAvatar =
    typeof d.avatar === 'string' && d.avatar.length > 0 && d.avatar.length <= 250000
      ? d.avatar
      : rawFront;
  const rawBack =
    typeof d.backDP === 'string' && d.backDP.length <= 280000
      ? d.backDP
      : typeof d.coverPhoto === 'string' && d.coverPhoto.length <= 280000
        ? d.coverPhoto
        : undefined;

  const cachedBubbles = loadLocalUserBubbleState(safeUid);
  const remoteEquippedBubble =
    typeof d.equippedBubble === 'string' && d.equippedBubble.length > 0
      ? d.equippedBubble
      : cachedBubbles?.equippedBubble;
  const remoteOwnedBubbles = Array.isArray(d.ownedBubbles)
    ? Array.from(
        new Set(
          (d.ownedBubbles as unknown[]).filter(
            (item): item is string =>
              typeof item === 'string' && item.length > 0 && item.length <= 64
          )
        )
      ).slice(0, 60)
    : cachedBubbles?.ownedBubbles;

  const resolvedParsedDisplayName =
    typeof d.displayName === 'string' && d.displayName.trim().length > 0
      ? d.displayName
      : typeof d.name === 'string' && d.name.trim().length > 0
        ? d.name
        : undefined;

  return {
    id: (d.id as string) || safeUid,
    uid: (d.uid as string) || safeUid,
    numericId: typeof d.numericId === 'string' ? d.numericId : undefined,
    name: resolvedParsedDisplayName,
    ...(resolvedParsedDisplayName
      ? { displayName: resolvedParsedDisplayName }
      : {}),
    ...(typeof d.username === 'string' && d.username.length > 0
      ? { username: d.username.replace(/^@+/, '') }
      : typeof d.handle === 'string' && d.handle.length > 0
        ? { username: d.handle.replace(/^@+/, '') }
        : {}),
    ...(typeof d.handle === 'string' && d.handle.length > 0
      ? { handle: d.handle.replace(/^@+/, '') }
      : typeof d.username === 'string' && d.username.length > 0
        ? { handle: d.username.replace(/^@+/, '') }
        : {}),
    avatar: rawAvatar,
    frontDP: rawFront,
    backDP: rawBack,
    coverPhoto: rawBack,
    bio: typeof d.bio === 'string' ? d.bio : undefined,
    gender:
      d.gender === 'male' || d.gender === 'female' || d.gender === 'secret'
        ? d.gender
        : undefined,
    age: typeof d.age === 'number' ? d.age : undefined,
    country: typeof d.country === 'string' ? d.country : undefined,
    countryFlag: typeof d.countryFlag === 'string' ? d.countryFlag : undefined,
    language: typeof d.language === 'string' ? d.language : undefined,
    level: typeof d.level === 'number' ? d.level : undefined,
    role:
      d.role === 'admin' || d.role === 'co-host' || d.role === 'user'
        ? d.role
        : undefined,
    coins: typeof d.coins === 'number' ? d.coins : undefined,
    birthday: typeof d.birthday === 'string' ? d.birthday : undefined,
    lastLoginDate:
      typeof d.lastLoginDate === 'string' && d.lastLoginDate.length > 0
        ? d.lastLoginDate
        : undefined,
    loginStreak:
      typeof d.loginStreak === 'number' && Number.isFinite(d.loginStreak)
        ? clampInt(d.loginStreak, 1, 7, 1)
        : undefined,
    ...(() => {
      const normFrames = normalizeUserFrames24h({
        uid: safeUid,
        ownedFrames: Array.isArray(d.ownedFrames) ? (d.ownedFrames as unknown[]) : [],
        equippedFrame: d.equippedFrame,
      });
      return {
        equippedFrame: normFrames.equippedFrame,
        ownedFrames: normFrames.ownedFrames,
      };
    })(),
    equippedBubble: remoteEquippedBubble || undefined,
    ...(Array.isArray(remoteOwnedBubbles) && remoteOwnedBubbles.length > 0
      ? { ownedBubbles: remoteOwnedBubbles }
      : {}),
    ...(() => {
      const cachedThemes = loadLocalUserThemeState(safeUid);
      const mergedRawOwned = [
        ...(Array.isArray(d.ownedThemes) ? (d.ownedThemes as unknown[]) : []),
        ...(Array.isArray(cachedThemes?.ownedThemes) ? cachedThemes.ownedThemes : []),
      ];
      const normThemes = normalizeUserThemes24h({
        uid: safeUid,
        ownedThemes: mergedRawOwned,
        equippedTheme:
          typeof d.equippedTheme === 'string' && d.equippedTheme.length > 0
            ? d.equippedTheme
            : cachedThemes?.equippedTheme,
      });
      return {
        equippedTheme: normThemes.equippedTheme,
        ownedThemes: normThemes.ownedThemes,
      };
    })(),
  };
}

const migratedLegacyBase64Uids = new Set<string>();

export function hasLegacyBase64DpInDoc(d: Record<string, unknown>): boolean {
  return (
    isRawBase64DataUri(d.frontDP) ||
    isRawBase64DataUri(d.avatar) ||
    isRawBase64DataUri(d.backDP) ||
    isRawBase64DataUri(d.coverPhoto)
  );
}

/**
 * Automatically detects any legacy base64 frontDP/backDP in users/{uid},
 * and when a Firebase Storage bucket is provisioned, uploads to Storage and saves the HTTPS URL.
 */
export async function migrateLegacyBase64UserDpsInFirestore(params: {
  rawDoc: Record<string, unknown>;
  currentUser: User;
  authUid: string;
  activeRoomId?: string | null;
}): Promise<Partial<User> | null> {
  const { rawDoc, currentUser, authUid, activeRoomId } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return null;
  const safeUid = sanitizeFirestoreId(authUid, '');
  if (!safeUid || migratedLegacyBase64Uids.has(safeUid)) return null;
  if (!hasLegacyBase64DpInDoc(rawDoc)) return null;
  const bucketAvailable = await checkFirebaseStorageBucketAvailable();
  const hasOversizedBase64 =
    (typeof rawDoc.frontDP === 'string' && rawDoc.frontDP.length > MAX_FIRESTORE_FRONT_DP_CHARS) ||
    (typeof rawDoc.avatar === 'string' && rawDoc.avatar.length > MAX_FIRESTORE_FRONT_DP_CHARS) ||
    (typeof rawDoc.backDP === 'string' && rawDoc.backDP.length > MAX_FIRESTORE_BACK_DP_CHARS) ||
    (typeof rawDoc.coverPhoto === 'string' &&
      rawDoc.coverPhoto.length > MAX_FIRESTORE_BACK_DP_CHARS);
  if (!bucketAvailable && !hasOversizedBase64) return null;

  migratedLegacyBase64Uids.add(safeUid);

  try {
    let nextFrontUrl: string | undefined;
    let nextBackUrl: string | undefined;

    const rawFrontCandidate = isRawBase64DataUri(rawDoc.frontDP)
      ? (rawDoc.frontDP as string)
      : isRawBase64DataUri(rawDoc.avatar)
        ? (rawDoc.avatar as string)
        : null;

    if (rawFrontCandidate) {
      const uploadedFront = await migrateDataUriToStorageOrEmpty(
        rawFrontCandidate,
        safeUid,
        'front'
      );
      if (uploadedFront) {
        nextFrontUrl = uploadedFront;
      }
    }

    const rawBackCandidate = isRawBase64DataUri(rawDoc.backDP)
      ? (rawDoc.backDP as string)
      : isRawBase64DataUri(rawDoc.coverPhoto)
        ? (rawDoc.coverPhoto as string)
        : null;

    if (rawBackCandidate) {
      const uploadedBack = await migrateDataUriToStorageOrEmpty(
        rawBackCandidate,
        safeUid,
        'back'
      );
      if (uploadedBack) {
        nextBackUrl = uploadedBack;
      }
    }

    if (!nextFrontUrl && !nextBackUrl) {
      migratedLegacyBase64Uids.delete(safeUid);
      return null;
    }

    const updatedUser: User = {
      ...currentUser,
      id: safeUid,
      uid: safeUid,
      ...(nextFrontUrl ? { frontDP: nextFrontUrl, avatar: nextFrontUrl } : {}),
      ...(nextBackUrl ? { backDP: nextBackUrl, coverPhoto: nextBackUrl } : {}),
    };

    await upsertUserProfileInFirestore(updatedUser, authUid);
    await syncUserDpInRoomsFirestore({
      user: updatedUser,
      authUid,
      activeRoomId,
    });

    return {
      ...(nextFrontUrl ? { frontDP: nextFrontUrl, avatar: nextFrontUrl } : {}),
      ...(nextBackUrl ? { backDP: nextBackUrl, coverPhoto: nextBackUrl } : {}),
    };
  } catch {
    migratedLegacyBase64Uids.delete(safeUid);
    return null;
  }
}

export async function fetchUserProfileFromFirestore(
  targetUserId: string
): Promise<Partial<User> | null> {
  if (!auth.currentUser) return null;
  const safeUid = sanitizeFirestoreId(targetUserId, '');
  if (!safeUid) return null;
  const userPath = `users/${safeUid}`;

  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    return parseFirestoreUserDoc(snap.data() as Record<string, unknown>, safeUid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

const USER_PROFILE_REQUIRED_KEYS = [
  'id',
  'uid',
  'numericId',
  'name',
  'avatar',
  'frontDP',
  'backDP',
  'level',
  'role',
  'coins',
  'visibility',
  'createdAt',
  'updatedAt',
] as const;

const USER_PROFILE_ALLOWED_KEYS = [
  ...USER_PROFILE_REQUIRED_KEYS,
  'coverPhoto',
  'bio',
  'gender',
  'age',
  'birthday',
  'country',
  'countryFlag',
  'language',
  'equippedFrame',
  'equippedBubble',
  'equippedTheme',
  'ownedFrames',
  'ownedBubbles',
  'ownedThemes',
  'frontDPUpdatedAt',
  'backDPUpdatedAt',
] as const;

function isFirestoreTimestampLike(val: unknown): val is Timestamp {
  return (
    val instanceof Timestamp ||
    (Boolean(val) &&
      typeof val === 'object' &&
      typeof (val as { seconds?: unknown }).seconds === 'number' &&
      typeof (val as { nanoseconds?: unknown }).nanoseconds === 'number' &&
      typeof (val as { toDate?: unknown }).toDate === 'function')
  );
}

function sanitizeOptId64(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const cleaned = stripLoneSurrogates(val).trim();
  if (!cleaned || cleaned.length > 128) return null;
  if (new TextEncoder().encode(cleaned).length > 128) return null;
  return cleaned;
}

function sanitizeIdArray60(items: readonly unknown[]): string[] {
  const encoder = new TextEncoder();
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    if (typeof raw !== 'string') continue;
    const cleaned = stripLoneSurrogates(raw).trim();
    if (!cleaned || cleaned.length > 128) continue;
    if (encoder.encode(cleaned).length > 128) continue;
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
      if (out.length >= 100) break;
    }
  }
  return out;
}

function saveLocalUserBubbleState(
  safeUid: string,
  equippedBubble: string | null,
  ownedBubbles: string[]
): void {
  if (!safeUid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `nugget_user_bubbles_${safeUid}`,
      JSON.stringify({
        equippedBubble: equippedBubble || undefined,
        ownedBubbles,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalUserBubbleState(
  safeUid: string
): { equippedBubble?: string; ownedBubbles?: string[] } | null {
  if (!safeUid || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`nugget_user_bubbles_${safeUid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const equippedBubble =
      typeof parsed.equippedBubble === 'string' &&
      parsed.equippedBubble.length > 0 &&
      parsed.equippedBubble.length <= 128
        ? parsed.equippedBubble
        : undefined;
    const ownedBubbles = Array.isArray(parsed.ownedBubbles)
      ? sanitizeIdArray60(parsed.ownedBubbles)
      : undefined;
    return { equippedBubble, ownedBubbles };
  } catch {
    return null;
  }
}

export function saveLocalUserThemeState(
  safeUid: string,
  equippedTheme: string | null,
  ownedThemes: string[]
): void {
  if (!safeUid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `nugget_user_themes_${safeUid}`,
      JSON.stringify({
        equippedTheme: equippedTheme || undefined,
        ownedThemes,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalUserThemeState(
  safeUid: string
): { equippedTheme?: string; ownedThemes?: string[] } | null {
  if (!safeUid || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`nugget_user_themes_${safeUid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const equippedTheme =
      typeof parsed.equippedTheme === 'string' &&
      parsed.equippedTheme.length > 0 &&
      parsed.equippedTheme.length <= 128
        ? parsed.equippedTheme
        : undefined;
    const ownedThemes = Array.isArray(parsed.ownedThemes)
      ? sanitizeIdArray60(parsed.ownedThemes)
      : undefined;
    return { equippedTheme, ownedThemes };
  } catch {
    return null;
  }
}

function isValidStrictIdArray60(val: unknown): boolean {
  if (!Array.isArray(val) || val.length > 100) return false;
  const encoder = new TextEncoder();
  for (const item of val) {
    if (typeof item !== 'string' || item.length < 1 || item.length > 128) return false;
    if (encoder.encode(item).length > 128) return false;
  }
  return true;
}

function isCleanExistingUserProfileDoc(
  d: Record<string, unknown>,
  expectedUid: string,
  allowBubbleKeys = true
): boolean {
  const keys = Object.keys(d);
  if (!USER_PROFILE_REQUIRED_KEYS.every((k) => k in d)) return false;
  if (!keys.every((k) => (USER_PROFILE_ALLOWED_KEYS as readonly string[]).includes(k))) {
    return false;
  }
  if (!allowBubbleKeys && ('equippedBubble' in d || 'ownedBubbles' in d)) {
    return false;
  }
  const encoder = new TextEncoder();
  if (d.id !== expectedUid || d.uid !== expectedUid) return false;
  if (typeof d.numericId !== 'string' || !NUMERIC_ID_REGEX.test(d.numericId)) return false;
  if (typeof d.name !== 'string' || d.name.length < 1 || encoder.encode(d.name).length > 500) {
    return false;
  }
  if (typeof d.avatar !== 'string' || d.avatar.length > 250000 || encoder.encode(d.avatar).length > 250000) {
    return false;
  }
  if (typeof d.frontDP !== 'string' || d.frontDP.length > 250000 || encoder.encode(d.frontDP).length > 250000) {
    return false;
  }
  if (typeof d.backDP !== 'string' || d.backDP.length > 280000 || encoder.encode(d.backDP).length > 280000) {
    return false;
  }
  if (
    'coverPhoto' in d &&
    d.coverPhoto !== null &&
    (typeof d.coverPhoto !== 'string' ||
      d.coverPhoto.length > 280000 ||
      encoder.encode(d.coverPhoto).length > 280000)
  ) {
    return false;
  }
  if (
    'bio' in d &&
    d.bio !== null &&
    (typeof d.bio !== 'string' || d.bio.length > 600 || encoder.encode(d.bio).length > 600)
  ) {
    return false;
  }
  if (
    'gender' in d &&
    d.gender !== null &&
    d.gender !== 'male' &&
    d.gender !== 'female' &&
    d.gender !== 'secret'
  ) {
    return false;
  }
  if (
    'age' in d &&
    d.age !== null &&
    (typeof d.age !== 'number' || !Number.isFinite(d.age) || d.age < 13 || d.age > 120)
  ) {
    return false;
  }
  if (
    'birthday' in d &&
    d.birthday !== null &&
    (typeof d.birthday !== 'string' ||
      d.birthday.length > 64 ||
      encoder.encode(d.birthday).length > 64)
  ) {
    return false;
  }
  if (
    'country' in d &&
    d.country !== null &&
    (typeof d.country !== 'string' ||
      d.country.length > 60 ||
      encoder.encode(d.country).length > 60)
  ) {
    return false;
  }
  if (
    'countryFlag' in d &&
    d.countryFlag !== null &&
    (typeof d.countryFlag !== 'string' ||
      d.countryFlag.length > 32 ||
      encoder.encode(d.countryFlag).length > 32)
  ) {
    return false;
  }
  if (
    'language' in d &&
    d.language !== null &&
    (typeof d.language !== 'string' ||
      d.language.length > 60 ||
      encoder.encode(d.language).length > 60)
  ) {
    return false;
  }
  if (typeof d.level !== 'number' || !Number.isFinite(d.level) || d.level < 1 || d.level > 999) {
    return false;
  }
  if (d.role !== 'user' && d.role !== 'admin' && d.role !== 'co-host') {
    return false;
  }
  if (
    typeof d.coins !== 'number' ||
    !Number.isFinite(d.coins) ||
    d.coins < 0 ||
    d.coins > 100000000
  ) {
    return false;
  }
  if (
    'equippedFrame' in d &&
    d.equippedFrame !== null &&
    (typeof d.equippedFrame !== 'string' ||
      d.equippedFrame.length > 128 ||
      encoder.encode(d.equippedFrame).length > 128)
  ) {
    return false;
  }
  if (
    'equippedBubble' in d &&
    d.equippedBubble !== null &&
    (typeof d.equippedBubble !== 'string' ||
      d.equippedBubble.length > 128 ||
      encoder.encode(d.equippedBubble).length > 128)
  ) {
    return false;
  }
  if ('ownedFrames' in d && d.ownedFrames !== null && !isValidStrictIdArray60(d.ownedFrames)) {
    return false;
  }
  if ('ownedBubbles' in d && d.ownedBubbles !== null && !isValidStrictIdArray60(d.ownedBubbles)) {
    return false;
  }
  if (
    'equippedTheme' in d &&
    d.equippedTheme !== null &&
    (typeof d.equippedTheme !== 'string' ||
      d.equippedTheme.length > 128 ||
      encoder.encode(d.equippedTheme).length > 128)
  ) {
    return false;
  }
  if ('ownedThemes' in d && d.ownedThemes !== null && !isValidStrictIdArray60(d.ownedThemes)) {
    return false;
  }
  if (d.visibility !== 'public') return false;
  if (!isFirestoreTimestampLike(d.createdAt) || !isFirestoreTimestampLike(d.updatedAt)) {
    return false;
  }
  if (
    'frontDPUpdatedAt' in d &&
    d.frontDPUpdatedAt !== null &&
    !isFirestoreTimestampLike(d.frontDPUpdatedAt)
  ) {
    return false;
  }
  if (
    'backDPUpdatedAt' in d &&
    d.backDPUpdatedAt !== null &&
    !isFirestoreTimestampLike(d.backDPUpdatedAt)
  ) {
    return false;
  }
  return true;
}

function canUseScopedUserProfileUpdate(
  d: Record<string, unknown>,
  expectedUid: string
): boolean {
  if ('id' in d && d.id !== expectedUid) return false;
  if ('uid' in d && d.uid !== expectedUid) return false;
  if (
    'frontDPUpdatedAt' in d &&
    d.frontDPUpdatedAt !== null &&
    !isFirestoreTimestampLike(d.frontDPUpdatedAt) &&
    !(typeof d.frontDPUpdatedAt === 'number' && Number.isFinite(d.frontDPUpdatedAt) && d.frontDPUpdatedAt >= 0)
  ) {
    return false;
  }
  if (
    'backDPUpdatedAt' in d &&
    d.backDPUpdatedAt !== null &&
    !isFirestoreTimestampLike(d.backDPUpdatedAt) &&
    !(typeof d.backDPUpdatedAt === 'number' && Number.isFinite(d.backDPUpdatedAt) && d.backDPUpdatedAt >= 0)
  ) {
    return false;
  }
  return true;
}

const userProfileWriteQueues = new Map<string, Promise<void>>();

function enqueueUserProfileWrite(uid: string, task: () => Promise<void>): Promise<void> {
  const prev = userProfileWriteQueues.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(task);
  userProfileWriteQueues.set(uid, next);
  void next.finally(() => {
    if (userProfileWriteQueues.get(uid) === next) {
      userProfileWriteQueues.delete(uid);
    }
  });
  return next;
}

function isFirestorePermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

async function executeWithUserProfileFallbacks(
  op: (opts: {
    includeBubbles: boolean;
    forceUserRoleOnCreate: boolean;
    allowPartialFastPath: boolean;
    replaceDocWithoutMerge?: boolean;
  }) => Promise<void>
): Promise<void> {
  try {
    await op({
      includeBubbles: true,
      forceUserRoleOnCreate: false,
      allowPartialFastPath: true,
      replaceDocWithoutMerge: false,
    });
    return;
  } catch (err1) {
    if (!auth.currentUser || !isFirestorePermissionError(err1)) {
      throw err1;
    }
    await auth.currentUser.getIdToken(true).catch(() => {});
  }

  try {
    await op({
      includeBubbles: true,
      forceUserRoleOnCreate: false,
      allowPartialFastPath: false,
      replaceDocWithoutMerge: false,
    });
    return;
  } catch (err2) {
    if (!isFirestorePermissionError(err2)) {
      throw err2;
    }
  }

  try {
    await op({
      includeBubbles: false,
      forceUserRoleOnCreate: false,
      allowPartialFastPath: false,
      replaceDocWithoutMerge: false,
    });
    return;
  } catch (err3) {
    if (!isFirestorePermissionError(err3)) {
      throw err3;
    }
  }

  try {
    await op({
      includeBubbles: false,
      forceUserRoleOnCreate: true,
      allowPartialFastPath: false,
      replaceDocWithoutMerge: false,
    });
    return;
  } catch (err4) {
    if (!isFirestorePermissionError(err4)) {
      throw err4;
    }
  }

  await op({
    includeBubbles: false,
    forceUserRoleOnCreate: true,
    allowPartialFastPath: false,
    replaceDocWithoutMerge: true,
  });
}

export async function upsertUserProfileInFirestore(
  user: User,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const userRef = doc(db, 'users', safeUid);
  const userPath = `users/${safeUid}`;

  const encoder = new TextEncoder();
  const canonicalIncomingName =
    typeof user.displayName === 'string' && user.displayName.trim().length > 0
      ? user.displayName
      : user.name;
  const safeName = safeNonEmptyString(canonicalIncomingName, 450, 'Google User', 480);
  const fallbackAvatar = user.photoURL || auth.currentUser?.photoURL || '/default-avatar.png';
  const rawNumeric =
    user.numericId && NUMERIC_ID_REGEX.test(user.numericId)
      ? user.numericId
      : computeDeterministicNumericId(
          safeUid,
          user.email || user.googleEmail || auth.currentUser.email,
          auth.currentUser.providerData
        );

  const candidateFront = stripLoneSurrogates(
    typeof user.frontDP === 'string' && user.frontDP.length > 0
      ? user.frontDP
      : typeof user.avatar === 'string' && user.avatar.length > 0
        ? user.avatar
        : fallbackAvatar
  );
  const migratedFront = stripLoneSurrogates(
    isRawBase64DataUri(candidateFront)
      ? await migrateDataUriToStorageOrEmpty(candidateFront, safeUid, 'front')
      : candidateFront
  );
  const safeFront =
    migratedFront.length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT &&
    encoder.encode(migratedFront).length <= MAX_FIRESTORE_FRONT_DP_RULE_LIMIT
      ? migratedFront
      : fallbackAvatar;
  const safeAvatar = safeFront.length > 0 ? safeFront : fallbackAvatar;

  const candidateBack = stripLoneSurrogates(
    typeof user.backDP === 'string'
      ? user.backDP
      : typeof user.coverPhoto === 'string'
        ? user.coverPhoto
        : ''
  );
  const migratedBack = stripLoneSurrogates(
    isRawBase64DataUri(candidateBack)
      ? await migrateDataUriToStorageOrEmpty(candidateBack, safeUid, 'back')
      : candidateBack
  );
  const safeBack =
    migratedBack.length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT &&
    encoder.encode(migratedBack).length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT
      ? migratedBack
      : '';

  const isNileshAdmin = isPrimaryAdminIdentity(
    user.email || user.googleEmail || auth.currentUser.email,
    auth.currentUser.providerData
  );

  let tokenEmailVerified = auth.currentUser.emailVerified === true;
  try {
    const tokenRes = await auth.currentUser.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      const refreshed = await auth.currentUser.getIdTokenResult(true);
      if (!hasVerifiedOrGoogleProviderToken(refreshed)) return;
      tokenEmailVerified = refreshed.claims?.email_verified === true;
    } else {
      tokenEmailVerified = tokenRes.claims?.email_verified === true;
    }
  } catch {
    // Continue with current session token if offline
  }

  try {
    await enqueueUserProfileWrite(safeUid, async () => {
      const executeUpsertTx = async (opts: {
        includeBubbles: boolean;
        forceUserRoleOnCreate: boolean;
        allowPartialFastPath: boolean;
        replaceDocWithoutMerge?: boolean;
      }) => {
        await runTransaction(db, async (tx) => {
          const existingSnap = await tx.get(userRef);
          const existingData = existingSnap.exists()
            ? (existingSnap.data() as Record<string, unknown>)
            : null;

          const resolvedBio =
            typeof user.bio === 'string'
              ? truncateUnicodeSafe(user.bio, 200, 550)
              : typeof existingData?.bio === 'string'
                ? truncateUnicodeSafe(existingData.bio, 200, 550)
                : '';
          const resolvedGender: 'male' | 'female' | 'secret' =
            user.gender === 'male' || user.gender === 'female' || user.gender === 'secret'
              ? user.gender
              : existingData?.gender === 'male' ||
                  existingData?.gender === 'female' ||
                  existingData?.gender === 'secret'
                ? existingData.gender
                : 'secret';
          const resolvedAge =
            typeof user.age === 'number' && Number.isFinite(user.age)
              ? clampInt(user.age, 13, 120, 22)
              : typeof existingData?.age === 'number' && Number.isFinite(existingData.age)
                ? clampInt(existingData.age, 13, 120, 22)
                : 22;
          const resolvedBirthday =
            typeof user.birthday === 'string' && user.birthday.length > 0
              ? truncateUnicodeSafe(user.birthday, 64, 64)
              : typeof existingData?.birthday === 'string' && existingData.birthday.length > 0
                ? truncateUnicodeSafe(existingData.birthday, 64, 64)
                : '';
          const resolvedCountry =
            truncateUnicodeSafe(
              typeof user.country === 'string' && user.country.length > 0
                ? user.country
                : typeof existingData?.country === 'string' && existingData.country.length > 0
                  ? existingData.country
                  : 'India',
              50,
              56
            ) || 'India';
          const resolvedFlag =
            truncateUnicodeSafe(
              typeof user.countryFlag === 'string' && user.countryFlag.length > 0
                ? user.countryFlag
                : typeof existingData?.countryFlag === 'string' &&
                    existingData.countryFlag.length > 0
                  ? existingData.countryFlag
                  : '🇮🇳',
              12,
              28
            ) || '🇮🇳';
          const resolvedLang =
            truncateUnicodeSafe(
              typeof user.language === 'string' && user.language.length > 0
                ? user.language
                : typeof existingData?.language === 'string' && existingData.language.length > 0
                  ? existingData.language
                  : 'Hindi (हिन्दी)',
              45,
              56
            ) || 'Hindi (हिन्दी)';
          const resolvedLevel = clampInt(user.level, 1, 999, 1);
          const resolvedCoins = clampInt(user.coins, 0, 100000000, 0);
          const resolvedOwnedFrames = sanitizeIdArray60(
            mergeAndPruneOwnedFrames24h(
              Array.isArray(existingData?.ownedFrames)
                ? (existingData.ownedFrames as unknown[])
                : [],
              Array.isArray(user.ownedFrames) ? user.ownedFrames : [],
              safeUid
            )
          );
          const resolvedFrame = sanitizeOptId64(
            resolveNormalizedEquippedFrameToken(
              user.equippedFrame,
              resolvedOwnedFrames,
              safeUid
            )
          );
          const cachedBubbles = loadLocalUserBubbleState(safeUid);
          const resolvedBubble =
            sanitizeOptId64(user.equippedBubble) ??
            sanitizeOptId64(existingData?.equippedBubble) ??
            sanitizeOptId64(cachedBubbles?.equippedBubble);
          const resolvedOwnedBubbles = sanitizeIdArray60([
            ...(Array.isArray(cachedBubbles?.ownedBubbles) ? cachedBubbles.ownedBubbles : []),
            ...(Array.isArray(existingData?.ownedBubbles)
              ? (existingData.ownedBubbles as unknown[])
              : []),
            ...(Array.isArray(user.ownedBubbles) ? user.ownedBubbles : []),
          ]);
          saveLocalUserBubbleState(safeUid, resolvedBubble, resolvedOwnedBubbles);
          const cachedThemes = loadLocalUserThemeState(safeUid);
          const resolvedOwnedThemes = sanitizeIdArray60(
            mergeAndPruneOwnedThemes24h(
              Array.isArray(cachedThemes?.ownedThemes) ? cachedThemes.ownedThemes : [],
              [
                ...(Array.isArray(existingData?.ownedThemes)
                  ? (existingData.ownedThemes as unknown[])
                  : []),
                ...(Array.isArray(user.ownedThemes) ? user.ownedThemes : []),
              ],
              safeUid
            )
          );
          const candidateTheme =
            typeof user.equippedTheme === 'string' && user.equippedTheme.length > 0
              ? user.equippedTheme
              : typeof existingData?.equippedTheme === 'string' && existingData.equippedTheme.length > 0
                ? existingData.equippedTheme
                : cachedThemes?.equippedTheme;
          const resolvedTheme = sanitizeOptId64(
            resolveNormalizedEquippedThemeToken(
              candidateTheme,
              resolvedOwnedThemes,
              safeUid
            )
          );
          saveLocalUserThemeState(safeUid, resolvedTheme, resolvedOwnedThemes);

          const resolvedDisplayName = safeName;
          const rawIncomingUsername =
            typeof user.username === 'string'
              ? stripLoneSurrogates(user.username).replace(/^@+/, '')
              : typeof user.handle === 'string'
                ? stripLoneSurrogates(user.handle).replace(/^@+/, '')
                : undefined;
          const rawExistingUsername =
            typeof existingData?.username === 'string'
              ? stripLoneSurrogates(existingData.username).replace(/^@+/, '')
              : typeof existingData?.handle === 'string'
                ? stripLoneSurrogates(existingData.handle).replace(/^@+/, '')
                : undefined;
          const resolvedUsername =
            rawIncomingUsername !== undefined && rawIncomingUsername.length > 0
              ? truncateUnicodeSafe(rawIncomingUsername, 80, 120)
              : rawExistingUsername !== undefined && rawExistingUsername.length > 0
                ? truncateUnicodeSafe(rawExistingUsername, 80, 120)
                : undefined;

          if (
            opts.allowPartialFastPath &&
            existingData &&
            (isCleanExistingUserProfileDoc(existingData, safeUid, opts.includeBubbles) ||
              canUseScopedUserProfileUpdate(existingData, safeUid))
          ) {
            const resolvedLastLoginDate =
              typeof user.lastLoginDate === 'string' &&
              /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(user.lastLoginDate)
                ? user.lastLoginDate
                : typeof existingData?.lastLoginDate === 'string' &&
                    /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(existingData.lastLoginDate)
                  ? existingData.lastLoginDate
                  : undefined;
            const resolvedLoginStreak =
              typeof user.loginStreak === 'number' && Number.isFinite(user.loginStreak)
                ? clampInt(user.loginStreak, 1, 7, 1)
                : typeof existingData?.loginStreak === 'number' &&
                    Number.isFinite(existingData.loginStreak)
                  ? clampInt(existingData.loginStreak, 1, 7, 1)
                  : undefined;
            const updatePatch: Record<string, unknown> = {
              numericId: rawNumeric,
              name: safeName,
              avatar: safeAvatar,
              frontDP: safeFront,
              backDP: safeBack,
              coverPhoto: safeBack,
              bio: resolvedBio,
              gender: resolvedGender,
              age: resolvedAge,
              country: resolvedCountry,
              countryFlag: resolvedFlag,
              language: resolvedLang,
              level: resolvedLevel,
              coins: resolvedCoins,
              equippedFrame: resolvedFrame,
              ownedFrames: resolvedOwnedFrames,
              updatedAt: serverTimestamp(),
            };
            if (resolvedDisplayName !== undefined) {
              updatePatch.displayName = resolvedDisplayName;
            }
            if (resolvedUsername !== undefined) {
              updatePatch.username = resolvedUsername;
            }
            if (resolvedBirthday) {
              updatePatch.birthday = resolvedBirthday;
            }
            if (resolvedLastLoginDate) {
              updatePatch.lastLoginDate = resolvedLastLoginDate;
            }
            if (resolvedLoginStreak !== undefined) {
              updatePatch.loginStreak = resolvedLoginStreak;
            }
            if (opts.includeBubbles) {
              updatePatch.equippedBubble = resolvedBubble;
              updatePatch.ownedBubbles = resolvedOwnedBubbles;
              updatePatch.equippedTheme = resolvedTheme;
              updatePatch.ownedThemes = resolvedOwnedThemes;
            }
            tx.update(userRef, updatePatch);
            return;
          }

          const resolvedRole: 'user' | 'admin' | 'co-host' = existingData
            ? existingData.role === 'admin' || existingData.role === 'co-host'
              ? existingData.role
              : 'user'
            : !opts.forceUserRoleOnCreate && isNileshAdmin && tokenEmailVerified
              ? 'admin'
              : 'user';

          const payload: Record<string, unknown> = {
            id: safeUid,
            uid: safeUid,
            numericId: rawNumeric,
            name: safeName,
            avatar: safeAvatar,
            frontDP: safeFront,
            backDP: safeBack,
            coverPhoto: safeBack,
            bio: resolvedBio,
            gender: resolvedGender,
            age: resolvedAge,
            country: resolvedCountry,
            countryFlag: resolvedFlag,
            language: resolvedLang,
            level: resolvedLevel,
            role: resolvedRole,
            coins: resolvedCoins,
            equippedFrame: resolvedFrame,
            ownedFrames: resolvedOwnedFrames,
            visibility: 'public',
            createdAt:
              existingData?.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          if (resolvedDisplayName !== undefined) {
            payload.displayName = resolvedDisplayName;
          }
          if (resolvedUsername !== undefined) {
            payload.username = resolvedUsername;
          }
          if (resolvedBirthday) {
            payload.birthday = resolvedBirthday;
          }
          const payloadLastLoginDate =
            typeof user.lastLoginDate === 'string' &&
            /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(user.lastLoginDate)
              ? user.lastLoginDate
              : typeof existingData?.lastLoginDate === 'string' &&
                  /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(existingData.lastLoginDate)
                ? existingData.lastLoginDate
                : undefined;
          if (payloadLastLoginDate) {
            payload.lastLoginDate = payloadLastLoginDate;
          }
          const payloadLoginStreak =
            typeof user.loginStreak === 'number' && Number.isFinite(user.loginStreak)
              ? clampInt(user.loginStreak, 1, 7, 1)
              : typeof existingData?.loginStreak === 'number' &&
                  Number.isFinite(existingData.loginStreak)
                ? clampInt(existingData.loginStreak, 1, 7, 1)
                : undefined;
          if (payloadLoginStreak !== undefined) {
            payload.loginStreak = payloadLoginStreak;
          }

          if (opts.includeBubbles) {
            payload.equippedBubble = resolvedBubble;
            payload.ownedBubbles = resolvedOwnedBubbles;
            payload.equippedTheme = resolvedTheme;
            payload.ownedThemes = resolvedOwnedThemes;
          }

          if (existingData && isFirestoreTimestampLike(existingData.frontDPUpdatedAt)) {
            payload.frontDPUpdatedAt = existingData.frontDPUpdatedAt;
          }
          if (existingData && isFirestoreTimestampLike(existingData.backDPUpdatedAt)) {
            payload.backDPUpdatedAt = existingData.backDPUpdatedAt;
          }

          if (opts.replaceDocWithoutMerge) {
            tx.set(userRef, payload);
          } else {
            tx.set(userRef, payload, { merge: true });
          }
        });
      };

      await executeWithUserProfileFallbacks(executeUpsertTx);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function syncUserDpInRoomsFirestore(params: {
  user: User;
  authUid: string;
  activeRoomId?: string | null;
}): Promise<void> {
  const { user, authUid, activeRoomId } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const pubUser = toPublicRoomUser(user, safeUid);
  const rawBack =
    typeof user.backDP === 'string'
      ? user.backDP
      : typeof user.coverPhoto === 'string'
        ? user.coverPhoto
        : null;
  const safeBackUrl =
    rawBack !== null && rawBack.length <= MAX_FIRESTORE_BACK_DP_RULE_LIMIT ? rawBack : null;
  const isNileshAdmin = isPrimaryAdminIdentity(
    user.email || user.googleEmail || auth.currentUser.email,
    auth.currentUser.providerData
  );

  let targetRoomIds: string[] = [];
  if (activeRoomId) {
    targetRoomIds.push(sanitizeFirestoreId(activeRoomId, 'room-101'));
  }

  try {
    const publicRoomsSnap = await getDocs(
      query(collection(db, 'rooms'), where('visibility', '==', 'public'))
    );
    for (const rDoc of publicRoomsSnap.docs) {
      const d = rDoc.data();
      const seatsArr = Array.isArray(d.seats) ? (d.seats as Array<Record<string, unknown>>) : [];
      const isSeatedHere = seatsArr.some(
        (s) =>
          s &&
          s.status === 'occupied' &&
          (s.userId === safeUid ||
            (s.user && typeof s.user === 'object' && (s.user as Record<string, unknown>).id === safeUid))
      );
      const docAdminId =
        (typeof d.adminId === 'string' && d.adminId) ||
        (typeof d.hostId === 'string' && d.hostId) ||
        (typeof d.createdBy === 'string' && d.createdBy) ||
        (typeof d.hostUid === 'string' && d.hostUid) ||
        '';
      const isHostHere =
        docAdminId === safeUid ||
        d.hostUid === safeUid ||
        d.hostId === safeUid ||
        (rDoc.id === 'room-101' && isNileshAdmin);

      if ((isSeatedHere || isHostHere) && !targetRoomIds.includes(rDoc.id)) {
        targetRoomIds.push(rDoc.id);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }

  const sanitizedActiveRoomId = activeRoomId
    ? sanitizeFirestoreId(activeRoomId, 'room-101')
    : null;
  const nowMs = Date.now();

  for (const roomId of targetRoomIds) {
    // 1. Update occupied seat in /rooms/{roomId}/seats ONLY if currently inside that active room and seat is fresh
    if (sanitizedActiveRoomId && roomId === sanitizedActiveRoomId) {
      try {
        const seatsSnap = await getDocs(
          query(
            collection(db, 'rooms', roomId, 'seats'),
            where('roomId', '==', roomId),
            where('visibility', '==', 'public')
          )
        );
        for (const sDoc of seatsSnap.docs) {
          const sd = sDoc.data();
          const serverMs = sd.updatedAt instanceof Timestamp ? sd.updatedAt.toMillis() : 0;
          const clientMs = typeof sd.updatedAtMs === 'number' ? sd.updatedAtMs : 0;
          const resolvedMs = serverMs > 0 ? serverMs : clientMs;
          const isSlotFresh = resolvedMs > 0 && nowMs - resolvedMs <= LIVE_ROOM_STALE_MS;
          if (
            sd.status === 'occupied' &&
            sd.userId === safeUid &&
            typeof sd.seatNumber === 'number' &&
            isSlotFresh
          ) {
            await writeRoomSeatSlotInFirestore({
              roomId,
              seatNumber: sd.seatNumber,
              status: 'occupied',
              pubUser,
              isSpeaking: Boolean(sd.isSpeaking),
              isMuted: Boolean(sd.isMuted),
              isLocked: false,
            });
          }
        }
      } catch {
        // Ignore if room has no subcollection seats yet
      }

      await upsertRoomPresenceInFirestore(roomId, user, safeUid);
    }

    // 2. Best-effort sync of parent /rooms/{roomId} summary & host banner
    const roomRef = doc(db, 'rooms', roomId);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const data = snap.data();
        const rawSeats = Array.isArray(data.seats) && data.seats.length === 8
          ? [...data.seats]
          : serializeSeatsForFirestore(data.seats);
        let seatsChanged = false;

        const nextSeats = rawSeats.map((s, idx) => {
          const cur = s as Record<string, unknown> | undefined;
          if (cur && cur.status === 'occupied' && cur.userId === safeUid) {
            seatsChanged = true;
            return {
              id: idx + 1,
              status: 'occupied',
              userId: pubUser.id,
              numericId: pubUser.numericId,
              user: pubUser,
              isSpeaking: Boolean(cur.isSpeaking),
              isMuted: Boolean(cur.isMuted),
              isLocked: Boolean(cur.isLocked),
            };
          }
          return s;
        });

        const txAdminId =
          (typeof data.adminId === 'string' && data.adminId) ||
          (typeof data.hostId === 'string' && data.hostId) ||
          (typeof data.createdBy === 'string' && data.createdBy) ||
          (typeof data.hostUid === 'string' && data.hostUid) ||
          '';
        const isHost =
          txAdminId === safeUid ||
          data.hostUid === safeUid ||
          (roomId === 'room-101' && isNileshAdmin);

        if (!seatsChanged && !isHost) return;

        const updatePayload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (seatsChanged) {
          updatePayload.seats = nextSeats;
        }
        if (isHost) {
          updatePayload.adminName = pubUser.name;
          updatePayload.adminPhoto = pubUser.avatar;
          if (safeBackUrl !== null) {
            updatePayload.backgroundUrl =
              safeBackUrl.length > 0
                ? safeBackUrl
                : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&q=80';
          }
        }
        tx.update(roomRef, updatePayload);
      });
    } catch {
      // Non-fatal summary sync
    }
  }
}

export async function setSeatMutedInFirestore(
  roomId: string,
  seatId: number,
  authUid: string,
  muted: boolean
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const seatDocId = buildRoomSeatDocId(seatId);
  const seatPath = `rooms/${safeRoomId}/seats/${seatDocId}`;

  try {
    const snap = await getDoc(doc(db, 'rooms', safeRoomId, 'seats', seatDocId));
    if (snap.exists()) {
      const d = snap.data();
      if (d.status === 'occupied' && d.userId === safeUid && d.user) {
        const existingUser = d.user as User;
        const pubUser = toPublicRoomUser(existingUser, safeUid);
        await writeRoomSeatSlotInFirestore({
          roomId: safeRoomId,
          seatNumber: seatId,
          status: 'occupied',
          pubUser,
          isSpeaking: !muted,
          isMuted: muted,
          isLocked: false,
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, seatPath);
  }

  void syncParentRoomSummaryBestEffort(safeRoomId, safeUid, (rawSeats) => {
    const idx = seatId - 1;
    if (idx < 0 || idx >= 8) return null;
    const cur = rawSeats[idx] as Record<string, unknown> | undefined;
    if (!cur || cur.userId !== safeUid) return null;
    const next = [...rawSeats];
    next[idx] = {
      ...cur,
      isMuted: muted,
      isSpeaking: !muted,
    };
    return next;
  });
}

export interface RoomMusicFirestoreState {
  id: 'music';
  roomId: string;
  visibility: 'public';
  djUid: string;
  djName: string;
  trackId: string;
  title: string;
  artist: string;
  isPlaying: boolean;
  isLoop: boolean;
  volume: number;
  positionSec: number;
  startedAtMs: number;
}

export async function upsertRoomMusicStateInFirestore(params: {
  roomId: string;
  authUid: string;
  djName: string;
  trackId: string;
  title: string;
  artist: string;
  isPlaying: boolean;
  isLoop: boolean;
  volume: number;
  positionSec: number;
}): Promise<void> {
  const {
    roomId,
    authUid,
    djName,
    trackId,
    title,
    artist,
    isPlaying,
    isLoop,
    volume,
    positionSec,
  } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;

  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const safePos = Math.max(0, Math.min(86400, Number.isFinite(positionSec) ? positionSec : 0));
  const safeVol = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.8));
  const startedAtMs = Math.max(1, Math.floor(Date.now() - safePos * 1000));
  const statePath = `rooms/${safeRoomId}/audioState/music`;

  try {
    await setDoc(doc(db, 'rooms', safeRoomId, 'audioState', 'music'), {
      id: 'music',
      roomId: safeRoomId,
      visibility: 'public',
      djUid: safeUid,
      djName: safeNonEmptyString(djName, 180, 'Room DJ'),
      trackId: safeNonEmptyString(trackId, 180, 'builtin-chill-lounge'),
      title: safeNonEmptyString(title, 100, 'Room Music'),
      artist: safeNonEmptyString(artist, 80, 'Nugget Studio'),
      isPlaying: Boolean(isPlaying),
      isLoop: Boolean(isLoop),
      volume: safeVol,
      positionSec: safePos,
      startedAtMs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, statePath);
  }
}

export async function stopRoomMusicIfOwnerInFirestore(
  roomId: string,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const musicRef = doc(db, 'rooms', safeRoomId, 'audioState', 'music');
  const statePath = `rooms/${safeRoomId}/audioState/music`;

  try {
    const snap = await getDoc(musicRef);
    if (!snap.exists()) return;
    const d = snap.data();
    if (d.djUid === safeUid && d.isPlaying === true) {
      await setDoc(musicRef, {
        id: 'music',
        roomId: safeRoomId,
        visibility: 'public',
        djUid: safeUid,
        djName: safeNonEmptyString(d.djName, 180, 'Room DJ'),
        trackId: safeNonEmptyString(d.trackId, 180, 'builtin-chill-lounge'),
        title: safeNonEmptyString(d.title, 100, 'Room Music'),
        artist: safeNonEmptyString(d.artist, 80, 'Nugget Studio'),
        isPlaying: false,
        isLoop: Boolean(d.isLoop),
        volume: clampInt((Number(d.volume) || 0.8) * 100, 0, 100, 80) / 100,
        positionSec: Math.max(0, Math.min(86400, Number(d.positionSec) || 0)),
        startedAtMs: Math.max(1, Math.floor(Number(d.startedAtMs) || Date.now())),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, statePath);
  }
}


export function buildRtcSignalDocId(fromUid: string, toUid: string): string {
  const f = sanitizeFirestoreId(fromUid, 'u1').slice(0, 56);
  const t = sanitizeFirestoreId(toUid, 'u2').slice(0, 56);
  return sanitizeFirestoreId(`sig_${f}_${t}`, `sig-${Date.now()}`);
}

export async function writeRtcSignalInFirestore(params: {
  roomId: string;
  fromUid: string;
  toUid: string;
  type: 'offer' | 'answer' | 'hello';
  sdp: string | null;
  sessionId: string;
}): Promise<void> {
  const { roomId, fromUid, toUid, type, sdp, sessionId } = params;
  if (!auth.currentUser || auth.currentUser.uid !== fromUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeFrom = sanitizeFirestoreId(fromUid, 'u1');
  const safeTo = sanitizeFirestoreId(toUid, 'u2');
  if (safeFrom === safeTo) return;

  const signalId = buildRtcSignalDocId(safeFrom, safeTo);
  const signalPath = `rooms/${safeRoomId}/signals/${signalId}`;

  const payload: Record<string, unknown> = {
    id: signalId,
    roomId: safeRoomId,
    fromUid: safeFrom,
    toUid: safeTo,
    type,
    sdp: typeof sdp === 'string' && sdp.length > 0 ? sdp.slice(0, 24000) : null,
    sessionId: safeNonEmptyString(sessionId, 64, `s-${Date.now()}`),
    createdAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', safeRoomId, 'signals', signalId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, signalPath);
  }
}

export async function deleteRtcSignalInFirestore(
  roomId: string,
  signalId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeSignalId = sanitizeFirestoreId(signalId, '');
  if (!safeSignalId) return;
  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'signals', safeSignalId));
  } catch {
    // Ignore already-deleted signal cleanup
  }
}

export async function fetchRoomByIdFromFirestore(
  rawRoomId: string
): Promise<Chatroom | null> {
  if (!auth.currentUser || !rawRoomId) return null;
  const candidates = getRoomIdCandidateList(rawRoomId);
  for (const candidate of candidates) {
    const safeCandidate = sanitizeFirestoreId(candidate, '');
    if (!safeCandidate) continue;
    try {
      const snap = await getDoc(doc(db, 'rooms', safeCandidate));
      if (snap.exists()) {
        const d = snap.data();
        const cleanedSeats = normalizeSeatsFromFirestore(d.seats).map((s): Seat => {
          const occId = s.user?.uid || s.userId || s.user?.id || '';
          if (s.status === 'occupied' && isMockSeedUserId(occId)) {
            return {
              id: s.id,
              status: 'empty',
              userId: null,
              numericId: null,
              user: null,
              isSpeaking: false,
              isMuted: false,
              isLocked: false,
            };
          }
          return s;
        });
        return {
          ...(d as Partial<Chatroom>),
          id: snap.id,
          name: (d.name as string) || 'Live Room',
          category: (d.category as string) || 'Lounge',
          seats: cleanedSeats,
        } as Chatroom;
      }
    } catch {
      // Try next candidate if private/missing
    }
  }
  return null;
}

export function hydratePublicUserFromFirestore(
  raw: Record<string, unknown>,
  fallbackId: string
): User {
  const safeName =
    typeof raw.displayName === 'string' && raw.displayName.trim()
      ? raw.displayName
      : typeof raw.name === 'string' && raw.name
        ? raw.name
        : 'User';
  const safeAv =
    typeof raw.avatar === 'string' && raw.avatar && raw.avatar.length <= 60000
      ? raw.avatar
      : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(safeName)}`;
  const safeFront =
    typeof raw.frontDP === 'string' && raw.frontDP && raw.frontDP.length <= 60000
      ? raw.frontDP
      : safeAv;
  return {
    id: (typeof raw.id === 'string' && raw.id) || fallbackId,
    uid: (typeof raw.uid === 'string' && raw.uid) || fallbackId,
    numericId:
      typeof raw.numericId === 'string' && raw.numericId
        ? raw.numericId
        : computeDeterministicNumericId(fallbackId),
    name: safeName,
    displayName: safeName,
    avatar: safeAv,
    frontDP: safeFront,
    level: typeof raw.level === 'number' ? raw.level : 1,
    role:
      raw.role === 'admin' || raw.role === 'co-host' || raw.role === 'user'
        ? raw.role
        : 'user',
    coins: typeof raw.coins === 'number' ? raw.coins : 0,
    equippedFrame: typeof raw.equippedFrame === 'string' ? raw.equippedFrame : undefined,
    equippedBubble: typeof raw.equippedBubble === 'string' ? raw.equippedBubble : undefined,
  };
}

export function parseFirestoreDirectMessageDoc(
  d: Record<string, unknown>,
  docId: string
): { dm: DirectMessage; senderUser: User; receiverUser: User } | null {
  const senderUid = typeof d.senderUid === 'string' ? d.senderUid : '';
  const receiverUid = typeof d.receiverUid === 'string' ? d.receiverUid : '';
  const message = typeof d.message === 'string' ? d.message : '';
  if (!senderUid || !receiverUid || !message) return null;

  const rawSender = (d.senderUser || {}) as Record<string, unknown>;
  const rawReceiver = (d.receiverUser || {}) as Record<string, unknown>;

  const senderUser = hydratePublicUserFromFirestore(rawSender, senderUid);
  const receiverUser = hydratePublicUserFromFirestore(rawReceiver, receiverUid);
  const ts =
    typeof d.createdAtMs === 'number' && d.createdAtMs > 0
      ? d.createdAtMs
      : d.createdAt instanceof Timestamp
        ? d.createdAt.toMillis()
        : Date.now();

  const rawType = typeof d.type === 'string' ? d.type : '';
  const dmType: DirectMessage['type'] =
    rawType === 'room_invite' ||
    rawType === 'photo' ||
    rawType === 'gift' ||
    rawType === 'gif'
      ? rawType
      : rawType === 'text'
        ? 'text'
        : undefined;

  const imageUrl =
    typeof d.imageUrl === 'string' && d.imageUrl.trim().length > 0
      ? d.imageUrl.trim()
      : undefined;

  let giftData: DirectMessage['giftData'] | undefined;
  if (d.giftData && typeof d.giftData === 'object') {
    const rawGift = d.giftData as Record<string, unknown>;
    const giftName = typeof rawGift.giftName === 'string' ? rawGift.giftName : '';
    const giftIcon = typeof rawGift.giftIcon === 'string' ? rawGift.giftIcon : '';
    const count =
      typeof rawGift.count === 'number' && Number.isFinite(rawGift.count)
        ? rawGift.count
        : 0;
    const receiverName =
      typeof rawGift.receiverName === 'string' ? rawGift.receiverName : '';
    if (giftName && giftIcon && count > 0 && receiverName) {
      const anim = rawGift.animationType;
      giftData = {
        ...(typeof rawGift.giftId === 'string' ? { giftId: rawGift.giftId } : {}),
        giftName,
        giftIcon,
        count,
        receiverName,
        ...(typeof rawGift.receiverId === 'string' ? { receiverId: rawGift.receiverId } : {}),
        ...(typeof rawGift.recipientSeatId === 'number'
          ? { recipientSeatId: rawGift.recipientSeatId }
          : {}),
        ...(typeof rawGift.cost === 'number' ? { cost: rawGift.cost } : {}),
        ...(anim === 'sparkle' ||
        anim === 'rocket' ||
        anim === 'heart' ||
        anim === 'crown' ||
        anim === 'dragon'
          ? { animationType: anim }
          : {}),
        ...(typeof rawGift.previewEmoji === 'string'
          ? { previewEmoji: rawGift.previewEmoji }
          : {}),
      };
    }
  }

  return {
    dm: {
      id: (typeof d.id === 'string' && d.id) || docId,
      firestoreDocId: docId,
      senderId: senderUid,
      receiverId: receiverUid,
      message,
      timestamp: ts,
      isRead: Boolean(d.isRead),
      ...(dmType ? { type: dmType } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      ...(giftData ? { giftData } : {}),
    },
    senderUser,
    receiverUser,
  };
}

export function buildDeterministicChatId(uidA: string, uidB: string): string {
  const safeA = sanitizeFirestoreId(uidA, '');
  const safeB = sanitizeFirestoreId(uidB, '');
  const [first, second] = [safeA, safeB].sort();
  const joined = `${first}_${second}`;
  if (joined.length <= 120) return joined;
  return `${first.slice(0, 56)}_${second.slice(0, 56)}`;
}

export async function sendDirectMessageInFirestore(params: {
  dmId?: string;
  senderUser: User;
  receiverUser: User;
  text: string;
  authUid: string;
  type?: 'text' | 'room_invite' | 'photo' | 'gift' | 'gif';
  roomId?: string | null;
  imageUrl?: string | null;
  giftData?: DirectMessage['giftData'] | null;
}): Promise<DirectMessage | null> {
  const {
    dmId,
    senderUser,
    receiverUser,
    text,
    authUid,
    type = 'text',
    roomId = null,
    imageUrl = null,
    giftData = null,
  } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return null;

  const safeSenderUid = sanitizeFirestoreId(authUid, '');
  const rawReceiverId = receiverUser.uid || receiverUser.id;
  const safeReceiverUid = sanitizeFirestoreId(rawReceiverId, '');
  if (!safeSenderUid || !safeReceiverUid || safeSenderUid === safeReceiverUid) return null;

  const resolvedType: 'text' | 'room_invite' | 'photo' | 'gift' | 'gif' =
    type === 'room_invite' ||
    type === 'photo' ||
    type === 'gift' ||
    type === 'gif'
      ? type
      : 'text';

  const trimmedImageUrl =
    typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (
    (resolvedType === 'photo' || resolvedType === 'gif') &&
    (!trimmedImageUrl || trimmedImageUrl.length > 180000)
  ) {
    return null;
  }

  let cleanGiftData: DirectMessage['giftData'] | null = null;
  if (giftData && giftData.giftName && giftData.giftIcon && giftData.count > 0 && giftData.receiverName) {
    const safeGiftReceiverId = giftData.receiverId
      ? sanitizeFirestoreId(giftData.receiverId, safeReceiverUid)
      : safeReceiverUid;
    if (safeGiftReceiverId === safeSenderUid) return null;
    cleanGiftData = {
      ...(giftData.giftId ? { giftId: String(giftData.giftId).slice(0, 64) } : {}),
      giftName: truncateUnicodeSafe(giftData.giftName.trim(), 40, 120) || 'Gift',
      giftIcon: String(giftData.giftIcon).slice(0, 32),
      count: Math.max(1, Math.min(999, Math.round(giftData.count))),
      receiverName: truncateUnicodeSafe(giftData.receiverName.trim(), 60, 500) || 'Friend',
      receiverId: safeGiftReceiverId,
      ...(typeof giftData.cost === 'number' && giftData.cost >= 1
        ? { cost: Math.min(100000, Math.round(giftData.cost)) }
        : {}),
      ...(giftData.animationType ? { animationType: giftData.animationType } : {}),
      ...(giftData.previewEmoji
        ? { previewEmoji: String(giftData.previewEmoji).slice(0, 32) }
        : {}),
    };
  }
  if (resolvedType === 'gift' && !cleanGiftData) return null;

  const fallbackText =
    resolvedType === 'photo'
      ? '📷 Photo'
      : resolvedType === 'gif'
        ? '🎞️ GIF'
        : resolvedType === 'gift' && cleanGiftData
          ? `🎁 Sent ${cleanGiftData.giftName} x${cleanGiftData.count}`
          : '';
  const safeText = truncateUnicodeSafe((text || fallbackText).trim(), 700, 1850);
  if (!safeText) return null;

  const threadPreviewText =
    resolvedType === 'photo'
      ? safeText === '📷 Photo' || safeText.startsWith('📷 ')
        ? safeText
        : `📷 ${safeText}`
      : resolvedType === 'gif'
        ? safeText === '🎞️ GIF' || safeText.startsWith('🎞️ ')
          ? safeText
          : `🎞️ ${safeText}`
        : resolvedType === 'gift' && cleanGiftData
          ? `🎁 Sent ${cleanGiftData.giftName} x${cleanGiftData.count}`
          : safeText;

  const resolvedDmId = sanitizeFirestoreId(
    dmId || `dm-${Date.now()}-${safeSenderUid.slice(0, 8)}`,
    `dm-${Date.now()}`
  );
  const pubSender = toPublicRoomUser(senderUser, safeSenderUid);
  const pubReceiver = toPublicRoomUser(receiverUser, safeReceiverUid);
  const nowMs = Date.now();

  const [userAId, userBId] = [safeSenderUid, safeReceiverUid].sort();
  const userA = userAId === safeSenderUid ? pubSender : pubReceiver;
  const userB = userBId === safeSenderUid ? pubSender : pubReceiver;
  const chatId = buildDeterministicChatId(userAId, userBId);

  const dmPayload: Record<string, unknown> = {
    id: resolvedDmId,
    senderUid: safeSenderUid,
    receiverUid: safeReceiverUid,
    senderUser: pubSender,
    receiverUser: pubReceiver,
    message: safeText,
    createdAtMs: nowMs,
    isRead: false,
    createdAt: serverTimestamp(),
  };
  if (resolvedType !== 'text') {
    dmPayload.type = resolvedType;
  }
  if (trimmedImageUrl) {
    dmPayload.imageUrl = trimmedImageUrl;
  }
  if (cleanGiftData) {
    dmPayload.giftData = cleanGiftData;
  }

  const isSenderUserA = safeSenderUid === userAId;
  const chatThreadPayload: Record<string, unknown> = {
    id: chatId,
    participants: [userAId, userBId],
    userAId,
    userBId,
    userA,
    userB,
    lastSenderId: safeSenderUid,
    lastMessage: truncateUnicodeSafe(threadPreviewText, 240, 600),
    lastMessageMs: nowMs,
    lastMessageTime: serverTimestamp(),
    ...(isSenderUserA
      ? {
          userAActive: true,
          userAActiveAtMs: nowMs,
          userATyping: false,
          userATypingAtMs: nowMs,
        }
      : {
          userBActive: true,
          userBActiveAtMs: nowMs,
          userBTyping: false,
          userBTypingAtMs: nowMs,
        }),
    updatedAt: serverTimestamp(),
  };

  const safeRoomId = roomId ? sanitizeFirestoreId(roomId, '') : '';
  const chatSubMsgPayload: Record<string, unknown> = {
    id: resolvedDmId,
    chatId,
    participants: [userAId, userBId],
    senderId: safeSenderUid,
    receiverId: safeReceiverUid,
    text: safeText,
    type: resolvedType,
    createdAtMs: nowMs,
    timestamp: serverTimestamp(),
  };
  if (safeRoomId) {
    chatSubMsgPayload.roomId = safeRoomId;
  }
  if (trimmedImageUrl) {
    chatSubMsgPayload.imageUrl = trimmedImageUrl;
  }
  if (cleanGiftData) {
    chatSubMsgPayload.giftData = cleanGiftData;
  }

  try {
    const tokenRes = await auth.currentUser.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await auth.currentUser.getIdTokenResult(true);
    }
  } catch {
    // Continue with current session token if offline
  }

  const dmRef = doc(db, 'directMessages', resolvedDmId);
  const chatRef = doc(db, 'chats', chatId);
  const subMsgRef = doc(db, 'chats', chatId, 'messages', resolvedDmId);

  const runWithTokenRetry = async (op: () => Promise<void>) => {
    try {
      await op();
    } catch {
      await auth.currentUser?.getIdToken(true).catch(() => {});
      await op();
    }
  };

  // Step 1: Persist /directMessages/{resolvedDmId} in its own request (stays well below 1,000-expression cap)
  try {
    await runWithTokenRetry(async () => {
      await setDoc(dmRef, {
        ...dmPayload,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    let alreadyCreatedByMe = false;
    try {
      const existingDm = await getDoc(dmRef);
      if (existingDm.exists() && existingDm.data()?.senderUid === safeSenderUid) {
        alreadyCreatedByMe = true;
      }
    } catch {
      // Fall through to structured error handler
    }
    if (!alreadyCreatedByMe) {
      handleFirestoreError(error, OperationType.CREATE, `directMessages/${resolvedDmId}`);
    }
  }

  // Step 2: Upsert /chats/{chatId} serialized with typing/presence queue using lightweight scoped update fast-path
  const executeChatThreadUpsert = async (): Promise<void> => {
    const buildScopedSendFields = (tsMs: number): Record<string, unknown> =>
      isSenderUserA
        ? {
            userA: pubSender,
            lastSenderId: safeSenderUid,
            lastMessage: truncateUnicodeSafe(threadPreviewText, 240, 600),
            lastMessageMs: tsMs,
            lastMessageTime: serverTimestamp(),
            userAActive: true,
            userAActiveAtMs: tsMs,
            userATyping: false,
            userATypingAtMs: tsMs,
            updatedAt: serverTimestamp(),
          }
        : {
            userB: pubSender,
            lastSenderId: safeSenderUid,
            lastMessage: truncateUnicodeSafe(threadPreviewText, 240, 600),
            lastMessageMs: tsMs,
            lastMessageTime: serverTimestamp(),
            userBActive: true,
            userBActiveAtMs: tsMs,
            userBTyping: false,
            userBTypingAtMs: tsMs,
            updatedAt: serverTimestamp(),
          };

    const upsertOnce = async () => {
      if (verifiedCleanChatIds.has(chatId)) {
        try {
          await updateDoc(chatRef, buildScopedSendFields(Date.now()));
          return;
        } catch {
          verifiedCleanChatIds.delete(chatId);
        }
      }

      const snap = await getDoc(chatRef);
      const writeNowMs = Date.now();
      const senderPresenceFields: Record<string, unknown> = isSenderUserA
        ? {
            userAActive: true,
            userAActiveAtMs: writeNowMs,
            userATyping: false,
            userATypingAtMs: writeNowMs,
          }
        : {
            userBActive: true,
            userBActiveAtMs: writeNowMs,
            userBTyping: false,
            userBTypingAtMs: writeNowMs,
          };

      if (!snap.exists()) {
        await setDoc(chatRef, {
          ...chatThreadPayload,
          ...senderPresenceFields,
          lastMessageMs: writeNowMs,
          lastMessageTime: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        verifiedCleanChatIds.add(chatId);
        return;
      }

      const existingChatData = snap.data() as Record<string, unknown>;
      const hasScopedSlot =
        Array.isArray(existingChatData.participants) &&
        existingChatData.participants.includes(safeSenderUid) &&
        (isSenderUserA
          ? existingChatData.userAId === safeSenderUid
          : existingChatData.userBId === safeSenderUid);

      if (hasScopedSlot) {
        await updateDoc(chatRef, buildScopedSendFields(writeNowMs));
        verifiedCleanChatIds.add(chatId);
        return;
      }

      const existingPartnerRaw = isSenderUserA
        ? existingChatData.userB
        : existingChatData.userA;
      const resolvedPartnerPub =
        isValidPublicFirestoreUserRecord(existingPartnerRaw) &&
        existingPartnerRaw.id === safeReceiverUid &&
        existingPartnerRaw.uid === safeReceiverUid
          ? existingPartnerRaw
          : pubReceiver;

      const partnerPreservedFields: Record<string, unknown> = isSenderUserA
        ? {
            userBActive:
              typeof existingChatData.userBActive === 'boolean'
                ? existingChatData.userBActive
                : false,
            userBActiveAtMs:
              typeof existingChatData.userBActiveAtMs === 'number' &&
              Number.isFinite(existingChatData.userBActiveAtMs) &&
              existingChatData.userBActiveAtMs >= 0
                ? existingChatData.userBActiveAtMs
                : 0,
            userBTyping:
              typeof existingChatData.userBTyping === 'boolean'
                ? existingChatData.userBTyping
                : false,
            userBTypingAtMs:
              typeof existingChatData.userBTypingAtMs === 'number' &&
              Number.isFinite(existingChatData.userBTypingAtMs) &&
              existingChatData.userBTypingAtMs >= 0
                ? existingChatData.userBTypingAtMs
                : 0,
          }
        : {
            userAActive:
              typeof existingChatData.userAActive === 'boolean'
                ? existingChatData.userAActive
                : false,
            userAActiveAtMs:
              typeof existingChatData.userAActiveAtMs === 'number' &&
              Number.isFinite(existingChatData.userAActiveAtMs) &&
              existingChatData.userAActiveAtMs >= 0
                ? existingChatData.userAActiveAtMs
                : 0,
            userATyping:
              typeof existingChatData.userATyping === 'boolean'
                ? existingChatData.userATyping
                : false,
            userATypingAtMs:
              typeof existingChatData.userATypingAtMs === 'number' &&
              Number.isFinite(existingChatData.userATypingAtMs) &&
              existingChatData.userATypingAtMs >= 0
                ? existingChatData.userATypingAtMs
                : 0,
          };

      await setDoc(chatRef, {
        id: chatId,
        participants: [userAId, userBId],
        userAId,
        userBId,
        userA: isSenderUserA ? pubSender : resolvedPartnerPub,
        userB: isSenderUserA ? resolvedPartnerPub : pubSender,
        lastSenderId: safeSenderUid,
        lastMessage: truncateUnicodeSafe(threadPreviewText, 240, 600),
        lastMessageMs: writeNowMs,
        lastMessageTime: serverTimestamp(),
        ...partnerPreservedFields,
        ...senderPresenceFields,
        updatedAt: serverTimestamp(),
      });
      verifiedCleanChatIds.add(chatId);
    };

    await runWithTokenRetry(upsertOnce);
  };

  try {
    const prevTask = chatActivityQueueByChatId.get(chatId) ?? Promise.resolve();
    const chainedTask = prevTask.catch(() => {}).then(executeChatThreadUpsert);
    chatActivityQueueByChatId.set(chatId, chainedTask);
    await chainedTask;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}`);
  }

  // Step 3: Persist /chats/{chatId}/messages/{resolvedDmId} now that parent /chats/{chatId} exists
  try {
    await runWithTokenRetry(async () => {
      await setDoc(subMsgRef, {
        ...chatSubMsgPayload,
        timestamp: serverTimestamp(),
      });
    });
  } catch (error) {
    let subAlreadyCreated = false;
    try {
      const existingSub = await getDoc(subMsgRef);
      if (existingSub.exists() && existingSub.data()?.senderId === safeSenderUid) {
        subAlreadyCreated = true;
      }
    } catch {
      // Fall through to structured error handler
    }
    if (!subAlreadyCreated) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `chats/${chatId}/messages/${resolvedDmId}`
      );
    }
  }

  return {
    id: resolvedDmId,
    senderId: safeSenderUid,
    receiverId: safeReceiverUid,
    message: safeText,
    timestamp: nowMs,
    isRead: false,
    ...(resolvedType !== 'text' ? { type: resolvedType } : {}),
    ...(trimmedImageUrl ? { imageUrl: trimmedImageUrl } : {}),
    ...(cleanGiftData ? { giftData: cleanGiftData } : {}),
  };
}

export async function sendRoomInviteDmInFirestore(params: {
  senderUser: User;
  receiverUser: User;
  inviteText: string;
  roomId: string;
  authUid: string;
}): Promise<DirectMessage | null> {
  const { senderUser, receiverUser, inviteText, roomId, authUid } = params;
  return sendDirectMessageInFirestore({
    senderUser,
    receiverUser,
    text: inviteText,
    authUid,
    type: 'room_invite',
    roomId,
  });
}

export async function markDirectMessagesReadInFirestore(params: {
  dmIds: string[];
  receiverAuthUid: string;
}): Promise<string[]> {
  const { dmIds, receiverAuthUid } = params;
  if (!auth.currentUser || auth.currentUser.uid !== receiverAuthUid) return [];
  const uniqueIds = Array.from(
    new Set(
      dmIds
        .map((id) => sanitizeFirestoreId(id, ''))
        .filter((id) => Boolean(id) && !isMockSeedUserId(id))
    )
  );
  if (uniqueIds.length === 0) return [];

  try {
    const tokenRes = await auth.currentUser.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await auth.currentUser.getIdToken(true);
    }
  } catch {
    // Continue with current session token if offline
  }

  const succeededIds: string[] = [];
  const CHUNK_SIZE = 400;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const safeDmId of chunk) {
      batch.update(doc(db, 'directMessages', safeDmId), { isRead: true });
    }
    try {
      await batch.commit();
      succeededIds.push(...chunk);
    } catch {
      await auth.currentUser?.getIdToken(true).catch(() => {});
      const results = await Promise.allSettled(
        chunk.map(async (safeDmId) => {
          await updateDoc(doc(db, 'directMessages', safeDmId), { isRead: true });
          return safeDmId;
        })
      );
      let firstError: unknown = null;
      for (const res of results) {
        if (res.status === 'fulfilled') {
          succeededIds.push(res.value);
        } else if (!firstError) {
          firstError = res.reason;
        }
      }
      if (succeededIds.length === 0 && firstError) {
        handleFirestoreError(
          firstError,
          OperationType.UPDATE,
          chunk.length === 1 ? `directMessages/${chunk[0]}` : 'directMessages'
        );
      }
    }
  }
  return succeededIds;
}

export async function followUserInFirestore(
  authUid: string,
  targetUser: User,
  followerUser?: User | null
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeUid = sanitizeFirestoreId(authUid, '');
  const rawTargetId = targetUser.uid || targetUser.id;
  const safeTargetUid = sanitizeFirestoreId(rawTargetId, '');
  if (
    !safeUid ||
    !safeTargetUid ||
    safeUid === safeTargetUid ||
    isMockSeedUserId(safeTargetUid)
  ) {
    return;
  }

  const fallbackFollowerName = auth.currentUser.displayName || 'Nugget User';
  const fallbackFollower: User = followerUser || {
    id: safeUid,
    uid: safeUid,
    name: fallbackFollowerName,
    displayName: fallbackFollowerName,
    avatar:
      auth.currentUser.photoURL ||
      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
        auth.currentUser.displayName || 'User'
      )}`,
    level: 1,
    role: 'user',
    coins: 0,
  };

  const pubTarget = toPublicRoomUser(targetUser, safeTargetUid);
  const pubFollower = toPublicRoomUser(fallbackFollower, safeUid);
  const followingRef = doc(db, 'users', safeUid, 'following', safeTargetUid);
  const followerRef = doc(db, 'users', safeTargetUid, 'followers', safeUid);
  const path = `users/${safeUid}/following/${safeTargetUid}`;
  const nowMs = Date.now();

  try {
    await runTransaction(db, async (tx) => {
      const [followingSnap, followerSnap] = await Promise.all([
        tx.get(followingRef),
        tx.get(followerRef),
      ]);

      if (followingSnap.exists()) {
        tx.update(followingRef, {
          targetUser: pubTarget,
          createdAtMs: nowMs,
        });
      } else {
        tx.set(followingRef, {
          id: safeTargetUid,
          followerUid: safeUid,
          targetUid: safeTargetUid,
          targetUser: pubTarget,
          createdAtMs: nowMs,
          createdAt: serverTimestamp(),
        });
      }

      if (followerSnap.exists()) {
        tx.update(followerRef, {
          followerUser: pubFollower,
          createdAtMs: nowMs,
        });
      } else {
        tx.set(followerRef, {
          id: safeUid,
          followerUid: safeUid,
          targetUid: safeTargetUid,
          followerUser: pubFollower,
          visibility: 'public',
          createdAtMs: nowMs,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unfollowUserInFirestore(
  authUid: string,
  targetUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeUid = sanitizeFirestoreId(authUid, '');
  const safeTargetUid = sanitizeFirestoreId(targetUid, '');
  if (!safeUid || !safeTargetUid) return;

  const followingRef = doc(db, 'users', safeUid, 'following', safeTargetUid);
  const followerRef = doc(db, 'users', safeTargetUid, 'followers', safeUid);

  try {
    const batch = writeBatch(db);
    batch.delete(followingRef);
    batch.delete(followerRef);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `users/${safeUid}/following/${safeTargetUid}`
    );
  }
}

export async function fetchFollowingUsersFromFirestore(authUid: string): Promise<User[]> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return [];
  const safeUid = sanitizeFirestoreId(authUid, '');
  if (!safeUid) return [];

  try {
    const q = query(
      collection(db, 'users', safeUid, 'following'),
      where('followerUid', '==', safeUid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items: { user: User; createdAtMs: number }[] = [];

    for (const docSnap of snap.docs) {
      const d = docSnap.data() as Record<string, unknown>;
      const targetUid = typeof d.targetUid === 'string' ? d.targetUid : docSnap.id;
      if (!targetUid || targetUid === safeUid || isMockSeedUserId(targetUid)) continue;
      const rawTarget = (d.targetUser || {}) as Record<string, unknown>;
      const hydrated = hydratePublicUserFromFirestore(rawTarget, targetUid);
      const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
      items.push({ user: hydrated, createdAtMs });
    }

    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items.map((item) => item.user);
  } catch {
    return [];
  }
}

export function subscribeToUserFollowersInFirestore(
  targetUserUid: string,
  onUpdate: (followers: User[]) => void,
  onReady?: () => void
): () => void {
  if (!auth.currentUser) {
    onReady?.();
    return () => {};
  }
  const safeTargetUid = sanitizeFirestoreId(targetUserUid, '');
  if (!safeTargetUid || isMockSeedUserId(safeTargetUid)) {
    onUpdate([]);
    onReady?.();
    return () => {};
  }

  const followersPath = `users/${safeTargetUid}/followers`;
  const q = query(
    collection(db, 'users', safeTargetUid, 'followers'),
    where('visibility', '==', 'public'),
    where('targetUid', '==', safeTargetUid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: { user: User; createdAtMs: number }[] = [];
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data() as Record<string, unknown>;
        const fUid = typeof d.followerUid === 'string' ? d.followerUid : docSnap.id;
        if (!fUid || fUid === safeTargetUid || isMockSeedUserId(fUid)) continue;
        const rawFollower = (d.followerUser || {}) as Record<string, unknown>;
        const hydrated = hydratePublicUserFromFirestore(rawFollower, fUid);
        const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
        items.push({ user: hydrated, createdAtMs });
      }
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items.map((item) => item.user));
      onReady?.();
    },
    (error) => {
      onReady?.();
      handleFirestoreError(error, OperationType.LIST, followersPath);
    }
  );
}

export function subscribeToUserFollowingInFirestore(
  ownerUid: string,
  onUpdate: (following: User[]) => void
): () => void {
  if (!auth.currentUser || auth.currentUser.uid !== ownerUid) {
    return () => {};
  }
  const safeUid = sanitizeFirestoreId(ownerUid, '');
  if (!safeUid) {
    onUpdate([]);
    return () => {};
  }

  const followingPath = `users/${safeUid}/following`;
  const q = query(
    collection(db, 'users', safeUid, 'following'),
    where('followerUid', '==', safeUid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: { user: User; createdAtMs: number }[] = [];
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data() as Record<string, unknown>;
        const tUid = typeof d.targetUid === 'string' ? d.targetUid : docSnap.id;
        if (!tUid || tUid === safeUid || isMockSeedUserId(tUid)) continue;
        const rawTarget = (d.targetUser || {}) as Record<string, unknown>;
        const hydrated = hydratePublicUserFromFirestore(rawTarget, tUid);
        const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
        items.push({ user: hydrated, createdAtMs });
      }
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items.map((item) => item.user));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, followingPath);
    }
  );
}

export async function blockUserInDmInFirestore(
  authUid: string,
  targetUser: User
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeUid = sanitizeFirestoreId(authUid, '');
  const rawTargetId = targetUser.uid || targetUser.id;
  const safeTargetUid = sanitizeFirestoreId(rawTargetId, '');
  if (
    !safeUid ||
    !safeTargetUid ||
    safeUid === safeTargetUid ||
    isMockSeedUserId(safeTargetUid)
  ) {
    return;
  }

  const pubTarget = toPublicRoomUser(targetUser, safeTargetUid);
  const blockRef = doc(db, 'users', safeUid, 'blockedUsers', safeTargetUid);
  const path = `users/${safeUid}/blockedUsers/${safeTargetUid}`;
  const nowMs = Date.now();

  try {
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(blockRef);
      if (existingSnap.exists()) {
        tx.update(blockRef, {
          targetUser: pubTarget,
          createdAtMs: nowMs,
        });
      } else {
        tx.set(blockRef, {
          id: safeTargetUid,
          blockerUid: safeUid,
          targetUid: safeTargetUid,
          targetUser: pubTarget,
          createdAtMs: nowMs,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unblockUserInDmInFirestore(
  authUid: string,
  targetUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeUid = sanitizeFirestoreId(authUid, '');
  const safeTargetUid = sanitizeFirestoreId(targetUid, '');
  if (!safeUid || !safeTargetUid) return;

  const blockRef = doc(db, 'users', safeUid, 'blockedUsers', safeTargetUid);
  const path = `users/${safeUid}/blockedUsers/${safeTargetUid}`;

  try {
    await deleteDoc(blockRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToUserDmBlockedListInFirestore(
  ownerUid: string,
  onUpdate: (blockedUsers: User[]) => void
): () => void {
  if (!auth.currentUser || auth.currentUser.uid !== ownerUid) {
    return () => {};
  }
  const safeUid = sanitizeFirestoreId(ownerUid, '');
  if (!safeUid) {
    onUpdate([]);
    return () => {};
  }

  const blockedPath = `users/${safeUid}/blockedUsers`;
  const q = query(
    collection(db, 'users', safeUid, 'blockedUsers'),
    where('blockerUid', '==', safeUid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: { user: User; createdAtMs: number }[] = [];
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data() as Record<string, unknown>;
        const tUid = typeof d.targetUid === 'string' ? d.targetUid : docSnap.id;
        if (!tUid || tUid === safeUid || isMockSeedUserId(tUid)) continue;
        const rawTarget = (d.targetUser || {}) as Record<string, unknown>;
        const hydrated = hydratePublicUserFromFirestore(rawTarget, tUid);
        const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
        items.push({ user: hydrated, createdAtMs });
      }
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items.map((item) => item.user));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, blockedPath);
    }
  );
}

export function subscribeToIsDmBlockedByUserInFirestore(params: {
  currentUserUid: string;
  partnerUid: string;
  onChange: (isBlockedByPartner: boolean) => void;
}): () => void {
  const { currentUserUid, partnerUid, onChange } = params;
  if (!auth.currentUser || auth.currentUser.uid !== currentUserUid) {
    onChange(false);
    return () => {};
  }
  const safeMe = sanitizeFirestoreId(currentUserUid, '');
  const safePartner = sanitizeFirestoreId(partnerUid, '');
  if (!safeMe || !safePartner || safeMe === safePartner || isMockSeedUserId(safePartner)) {
    onChange(false);
    return () => {};
  }

  const blockDocRef = doc(db, 'users', safePartner, 'blockedUsers', safeMe);
  return onSnapshot(
    blockDocRef,
    (snap) => {
      onChange(snap.exists());
    },
    () => {
      onChange(false);
    }
  );
}

export async function fetchCategorizedInviteContactsFromFirestore(
  authUid: string
): Promise<{ dmUsers: User[]; followingUsers: User[] }> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) {
    return { dmUsers: [], followingUsers: [] };
  }
  const safeUid = sanitizeFirestoreId(authUid, '');
  if (!safeUid) {
    return { dmUsers: [], followingUsers: [] };
  }

  const dmEntries = new Map<string, { user: User; lastTs: number }>();

  const registerDmCandidate = (candidate: User, ts: number) => {
    const key = candidate.uid || candidate.id;
    if (!key || key === safeUid || isMockSeedUserId(key)) return;
    const prev = dmEntries.get(key);
    if (!prev || ts >= prev.lastTs) {
      dmEntries.set(key, { user: candidate, lastTs: ts });
    }
  };

  // A1) Query Firestore "chats" collection (participants array-contains currentUserId, ordered by lastMessageTime desc, limit 20)
  try {
    let chatDocs;
    try {
      const dmOrderedQuery = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', safeUid),
        orderBy('lastMessageTime', 'desc'),
        limit(20)
      );
      const orderedSnap = await getDocs(dmOrderedQuery);
      chatDocs = orderedSnap.docs;
    } catch {
      // Fallback if composite index is still building: query by participants and sort client-side
      const dmFallbackQuery = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', safeUid),
        limit(40)
      );
      const fallbackSnap = await getDocs(dmFallbackQuery);
      chatDocs = fallbackSnap.docs;
    }

    for (const chatDoc of chatDocs) {
      const d = chatDoc.data() as Record<string, unknown>;
      if (typeof d.lastMessage === 'string' && d.lastMessage.trim().length === 0) {
        continue;
      }
      const userAId = typeof d.userAId === 'string' ? d.userAId : '';
      const userBId = typeof d.userBId === 'string' ? d.userBId : '';
      const otherUid = userAId === safeUid ? userBId : userAId;
      const otherRaw = (
        userAId === safeUid ? d.userB : d.userA
      ) as Record<string, unknown> | undefined;

      if (!otherUid || otherUid === safeUid || isMockSeedUserId(otherUid) || !otherRaw) {
        continue;
      }

      const otherUser = hydratePublicUserFromFirestore(otherRaw, otherUid);
      const ts =
        typeof d.lastMessageMs === 'number' && d.lastMessageMs > 0
          ? d.lastMessageMs
          : d.lastMessageTime instanceof Timestamp
            ? d.lastMessageTime.toMillis()
            : 0;
      registerDmCandidate(otherUser, ts);
    }
  } catch {
    // Non-fatal; continue to directMessages & following queries
  }

  // A2) Merge any historical 1-to-1 DMs from /directMessages so existing DM contacts also appear
  try {
    const [sentSnap, recvSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'directMessages'), where('senderUid', '==', safeUid), limit(40))
      ),
      getDocs(
        query(collection(db, 'directMessages'), where('receiverUid', '==', safeUid), limit(40))
      ),
    ]);

    for (const docSnap of [...sentSnap.docs, ...recvSnap.docs]) {
      const parsed = parseFirestoreDirectMessageDoc(
        docSnap.data() as Record<string, unknown>,
        docSnap.id
      );
      if (!parsed) continue;
      const isOutgoing = parsed.dm.senderId === safeUid;
      const partner = isOutgoing ? parsed.receiverUser : parsed.senderUser;
      registerDmCandidate(partner, parsed.dm.timestamp);
    }
  } catch {
    // Ignore transient query errors
  }

  // Sort DM contacts strictly by most recent message descending (limit 25)
  const orderedDmUsers = Array.from(dmEntries.values())
    .sort((a, b) => b.lastTs - a.lastTs)
    .slice(0, 25)
    .map((entry) => entry.user);

  // B) Get users from Following list (/users/{currentUserId}/following)
  const rawFollowingUsers = await fetchFollowingUsersFromFirestore(safeUid);

  // Enrich unique profiles once across DM + Following lists
  const enrichUserSnapshot = async (contact: User): Promise<User> => {
    const cUid = contact.uid || contact.id;
    if (!cUid) return contact;
    try {
      const fresh = await fetchUserProfileFromFirestore(cUid);
      if (fresh) {
        return {
          ...contact,
          ...fresh,
          id: cUid,
          uid: cUid,
          name: fresh.name || contact.name,
          numericId: fresh.numericId || contact.numericId,
          avatar: fresh.frontDP || fresh.avatar || contact.avatar,
          frontDP: fresh.frontDP || fresh.avatar || contact.frontDP || contact.avatar,
        };
      }
    } catch {
      // Keep cached public user snapshot
    }
    return contact;
  };

  const uniqueForEnrich = new Map<string, User>();
  for (const u of [...orderedDmUsers, ...rawFollowingUsers.slice(0, 25)]) {
    const key = u.uid || u.id;
    if (key && !uniqueForEnrich.has(key)) {
      uniqueForEnrich.set(key, u);
    }
  }

  const enrichedMap = new Map<string, User>();
  await Promise.all(
    Array.from(uniqueForEnrich.entries())
      .slice(0, 35)
      .map(async ([key, contact]) => {
        const enriched = await enrichUserSnapshot(contact);
        enrichedMap.set(key, enriched);
      })
  );

  const dmUsers = orderedDmUsers.map((u) => {
    const key = u.uid || u.id;
    return (key && enrichedMap.get(key)) || u;
  });

  const followingUsers = rawFollowingUsers.slice(0, 25).map((u) => {
    const key = u.uid || u.id;
    return (key && enrichedMap.get(key)) || u;
  });

  return { dmUsers, followingUsers };
}

export async function fetchFrequentInviteContactsFromFirestore(
  authUid: string
): Promise<User[]> {
  const { dmUsers, followingUsers } = await fetchCategorizedInviteContactsFromFirestore(authUid);
  const merged: User[] = [];
  const seenIds = new Set<string>();

  for (const u of [...dmUsers, ...followingUsers]) {
    const uidKey = u.uid || u.id;
    if (uidKey && !seenIds.has(uidKey)) {
      seenIds.add(uidKey);
      merged.push(u);
    }
  }

  return merged;
}

const verifiedCleanChatIds = new Set<string>();
const chatActivityQueueByChatId = new Map<string, Promise<void>>();

const CHAT_THREAD_REQUIRED_KEYS = [
  'id',
  'participants',
  'userAId',
  'userBId',
  'userA',
  'userB',
  'lastSenderId',
  'lastMessage',
  'lastMessageMs',
  'lastMessageTime',
  'updatedAt',
] as const;

const CHAT_THREAD_ALLOWED_KEYS = [
  ...CHAT_THREAD_REQUIRED_KEYS,
  'userAActive',
  'userAActiveAtMs',
  'userATyping',
  'userATypingAtMs',
  'userBActive',
  'userBActiveAtMs',
  'userBTyping',
  'userBTypingAtMs',
] as const;

function isCleanFirestoreChatThreadDoc(
  raw: unknown,
  expectedChatId: string,
  expectedUserAId: string,
  expectedUserBId: string
): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const d = raw as Record<string, unknown>;
  const keys = Object.keys(d);
  if (!CHAT_THREAD_REQUIRED_KEYS.every((k) => k in d)) return false;
  if (!keys.every((k) => (CHAT_THREAD_ALLOWED_KEYS as readonly string[]).includes(k))) {
    return false;
  }
  if (d.id !== expectedChatId) return false;
  if (
    !Array.isArray(d.participants) ||
    d.participants.length !== 2 ||
    d.participants[0] !== expectedUserAId ||
    d.participants[1] !== expectedUserBId
  ) {
    return false;
  }
  if (d.userAId !== expectedUserAId || d.userBId !== expectedUserBId) return false;
  if (!isValidPublicFirestoreUserRecord(d.userA)) return false;
  if (!isValidPublicFirestoreUserRecord(d.userB)) return false;
  if (d.userA.id !== expectedUserAId || d.userA.uid !== expectedUserAId) return false;
  if (d.userB.id !== expectedUserBId || d.userB.uid !== expectedUserBId) return false;
  if (
    typeof d.lastSenderId !== 'string' ||
    (d.lastSenderId !== expectedUserAId && d.lastSenderId !== expectedUserBId)
  ) {
    return false;
  }
  if (typeof d.lastMessage !== 'string' || Array.from(d.lastMessage).length > 2000) return false;
  if (typeof d.lastMessageMs !== 'number' || !Number.isFinite(d.lastMessageMs) || d.lastMessageMs < 0) {
    return false;
  }
  if (!(d.lastMessageTime instanceof Timestamp)) return false;
  if (!(d.updatedAt instanceof Timestamp)) return false;

  const optBoolKeys = ['userAActive', 'userATyping', 'userBActive', 'userBTyping'] as const;
  for (const bk of optBoolKeys) {
    if (bk in d && d[bk] !== null && typeof d[bk] !== 'boolean') return false;
  }
  const optNumKeys = [
    'userAActiveAtMs',
    'userATypingAtMs',
    'userBActiveAtMs',
    'userBTypingAtMs',
  ] as const;
  for (const nk of optNumKeys) {
    if (
      nk in d &&
      d[nk] !== null &&
      (typeof d[nk] !== 'number' || !Number.isFinite(d[nk] as number) || (d[nk] as number) < 0)
    ) {
      return false;
    }
  }
  return true;
}

export interface DmConversationPresenceState {
  isPartnerActive: boolean;
  partnerActiveAtMs: number;
  isPartnerTyping: boolean;
  partnerTypingAtMs: number;
}

export async function setDmConversationActivityInFirestore(params: {
  currentUser: User;
  partnerUser: User;
  isActive: boolean;
  isTyping: boolean;
}): Promise<void> {
  const { currentUser, partnerUser, isActive, isTyping } = params;
  if (!auth.currentUser) return;

  try {
    const tokenRes = await auth.currentUser.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      const refreshed = await auth.currentUser.getIdTokenResult(true);
      if (!hasVerifiedOrGoogleProviderToken(refreshed)) return;
    }
  } catch {
    if (
      !auth.currentUser?.emailVerified &&
      !auth.currentUser?.providerData?.some((p) => p?.providerId === 'google.com')
    ) {
      return;
    }
  }

  if (!auth.currentUser) return;
  const safeMyUid = sanitizeFirestoreId(auth.currentUser.uid, '');
  const rawPartnerId = partnerUser.uid || partnerUser.id;
  const safePartnerUid = sanitizeFirestoreId(rawPartnerId, '');
  if (
    !safeMyUid ||
    !safePartnerUid ||
    safeMyUid === safePartnerUid ||
    isMockSeedUserId(safeMyUid) ||
    isMockSeedUserId(safePartnerUid)
  ) {
    return;
  }

  const [userAId, userBId] = [safeMyUid, safePartnerUid].sort();
  const chatId = buildDeterministicChatId(userAId, userBId);
  const chatRef = doc(db, 'chats', chatId);
  const chatPath = `chats/${chatId}`;
  const isMySlotA = safeMyUid === userAId;

  const executeActivitySync = async (): Promise<void> => {
    if (!auth.currentUser || auth.currentUser.uid !== safeMyUid) return;
    const nowMs = Date.now();
    const updateFields: Record<string, unknown> = isMySlotA
      ? {
          userAActive: Boolean(isActive),
          userAActiveAtMs: nowMs,
          userATyping: Boolean(isTyping),
          userATypingAtMs: nowMs,
          updatedAt: serverTimestamp(),
        }
      : {
          userBActive: Boolean(isActive),
          userBActiveAtMs: nowMs,
          userBTyping: Boolean(isTyping),
          userBTypingAtMs: nowMs,
          updatedAt: serverTimestamp(),
        };

    const runActivityTransaction = async (): Promise<boolean> => {
      let docExistsAfterTx = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(chatRef);
        if (snap.exists()) {
          const existingData = snap.data() as Record<string, unknown>;
          if (isCleanFirestoreChatThreadDoc(existingData, chatId, userAId, userBId)) {
            tx.update(chatRef, updateFields);
            docExistsAfterTx = true;
            return;
          }

          // Self-heal legacy /chats/{chatId} document while preserving message preview & partner presence verbatim
          const pubMe = toPublicRoomUser(currentUser, safeMyUid);
          const existingPartnerRaw = isMySlotA ? existingData.userB : existingData.userA;
          const pubPartner =
            isValidPublicFirestoreUserRecord(existingPartnerRaw) &&
            existingPartnerRaw.id === safePartnerUid &&
            existingPartnerRaw.uid === safePartnerUid
              ? existingPartnerRaw
              : toPublicRoomUser(partnerUser, safePartnerUid);
          const userA = isMySlotA ? pubMe : pubPartner;
          const userB = isMySlotA ? pubPartner : pubMe;

          const preservedLastMessage =
            typeof existingData.lastMessage === 'string' &&
            Array.from(existingData.lastMessage).length <= 2000
              ? existingData.lastMessage
              : '';
          const preservedLastMessageMs =
            typeof existingData.lastMessageMs === 'number' &&
            Number.isFinite(existingData.lastMessageMs) &&
            existingData.lastMessageMs >= 0
              ? existingData.lastMessageMs
              : 0;
          const preservedLastMessageTime =
            existingData.lastMessageTime instanceof Timestamp
              ? existingData.lastMessageTime
              : serverTimestamp();
          const preservedLastSenderId =
            existingData.lastSenderId === userAId || existingData.lastSenderId === userBId
              ? (existingData.lastSenderId as string)
              : safeMyUid;

          const partnerPreservedFields: Record<string, unknown> = isMySlotA
            ? {
                userBActive:
                  typeof existingData.userBActive === 'boolean' ? existingData.userBActive : false,
                userBActiveAtMs:
                  typeof existingData.userBActiveAtMs === 'number' &&
                  Number.isFinite(existingData.userBActiveAtMs) &&
                  existingData.userBActiveAtMs >= 0
                    ? existingData.userBActiveAtMs
                    : 0,
                userBTyping:
                  typeof existingData.userBTyping === 'boolean' ? existingData.userBTyping : false,
                userBTypingAtMs:
                  typeof existingData.userBTypingAtMs === 'number' &&
                  Number.isFinite(existingData.userBTypingAtMs) &&
                  existingData.userBTypingAtMs >= 0
                    ? existingData.userBTypingAtMs
                    : 0,
              }
            : {
                userAActive:
                  typeof existingData.userAActive === 'boolean' ? existingData.userAActive : false,
                userAActiveAtMs:
                  typeof existingData.userAActiveAtMs === 'number' &&
                  Number.isFinite(existingData.userAActiveAtMs) &&
                  existingData.userAActiveAtMs >= 0
                    ? existingData.userAActiveAtMs
                    : 0,
                userATyping:
                  typeof existingData.userATyping === 'boolean' ? existingData.userATyping : false,
                userATypingAtMs:
                  typeof existingData.userATypingAtMs === 'number' &&
                  Number.isFinite(existingData.userATypingAtMs) &&
                  existingData.userATypingAtMs >= 0
                    ? existingData.userATypingAtMs
                    : 0,
              };

          tx.set(chatRef, {
            id: chatId,
            participants: [userAId, userBId],
            userAId,
            userBId,
            userA,
            userB,
            lastSenderId: preservedLastSenderId,
            lastMessage: preservedLastMessage,
            lastMessageMs: preservedLastMessageMs,
            lastMessageTime: preservedLastMessageTime,
            ...partnerPreservedFields,
            ...updateFields,
          });
          docExistsAfterTx = true;
          return;
        }

        if (!isActive && !isTyping) {
          return;
        }

        const pubMe = toPublicRoomUser(currentUser, safeMyUid);
        const pubPartner = toPublicRoomUser(partnerUser, safePartnerUid);
        const userA = isMySlotA ? pubMe : pubPartner;
        const userB = isMySlotA ? pubPartner : pubMe;

        tx.set(chatRef, {
          id: chatId,
          participants: [userAId, userBId],
          userAId,
          userBId,
          userA,
          userB,
          lastSenderId: safeMyUid,
          lastMessage: '',
          lastMessageMs: 0,
          lastMessageTime: serverTimestamp(),
          ...updateFields,
        });
        docExistsAfterTx = true;
      });
      return docExistsAfterTx;
    };

    try {
      if (verifiedCleanChatIds.has(chatId)) {
        try {
          await updateDoc(chatRef, updateFields);
          return;
        } catch {
          verifiedCleanChatIds.delete(chatId);
        }
      }

      let docExistsAfterTx = false;
      try {
        docExistsAfterTx = await runActivityTransaction();
      } catch {
        verifiedCleanChatIds.delete(chatId);
        await auth.currentUser?.getIdToken(true).catch(() => {});
        docExistsAfterTx = await runActivityTransaction();
      }

      if (docExistsAfterTx) {
        verifiedCleanChatIds.add(chatId);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chatPath);
    }
  };

  const prevTask = chatActivityQueueByChatId.get(chatId) ?? Promise.resolve();
  const chainedTask = prevTask.catch(() => {}).then(executeActivitySync);
  chatActivityQueueByChatId.set(chatId, chainedTask);
  await chainedTask;
}

export function subscribeToDmConversationPresence(params: {
  currentUser: User;
  partnerUser: User;
  onChange: (state: DmConversationPresenceState) => void;
}): () => void {
  const { partnerUser, onChange } = params;
  if (!auth.currentUser) {
    return () => {};
  }

  const safeMyUid = sanitizeFirestoreId(auth.currentUser.uid, '');
  const rawPartnerId = partnerUser.uid || partnerUser.id;
  const safePartnerUid = sanitizeFirestoreId(rawPartnerId, '');
  if (
    !safeMyUid ||
    !safePartnerUid ||
    safeMyUid === safePartnerUid ||
    isMockSeedUserId(safeMyUid) ||
    isMockSeedUserId(safePartnerUid)
  ) {
    return () => {};
  }

  const [userAId, userBId] = [safeMyUid, safePartnerUid].sort();
  const chatId = buildDeterministicChatId(userAId, userBId);
  const chatRef = doc(db, 'chats', chatId);
  const chatPath = `chats/${chatId}`;
  const isPartnerSlotA = safePartnerUid === userAId;

  return onSnapshot(
    chatRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        verifiedCleanChatIds.delete(chatId);
        onChange({
          isPartnerActive: false,
          partnerActiveAtMs: 0,
          isPartnerTyping: false,
          partnerTypingAtMs: 0,
        });
        return;
      }

      const d = snapshot.data() as Record<string, unknown>;
      if (isCleanFirestoreChatThreadDoc(d, chatId, userAId, userBId)) {
        verifiedCleanChatIds.add(chatId);
      } else {
        verifiedCleanChatIds.delete(chatId);
      }

      const isPartnerActive = Boolean(
        isPartnerSlotA ? d.userAActive : d.userBActive
      );
      const partnerActiveAtMs =
        Number(isPartnerSlotA ? d.userAActiveAtMs : d.userBActiveAtMs) || 0;
      const isPartnerTyping = Boolean(
        isPartnerSlotA ? d.userATyping : d.userBTyping
      );
      const partnerTypingAtMs =
        Number(isPartnerSlotA ? d.userATypingAtMs : d.userBTypingAtMs) || 0;

      onChange({
        isPartnerActive,
        partnerActiveAtMs,
        isPartnerTyping,
        partnerTypingAtMs,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, chatPath);
    }
  );
}

export function normalizeSeatRequestDoc(
  raw: Record<string, unknown>,
  fallbackId?: string
): SeatRequest | null {
  const requesterUid =
    (typeof raw.requesterUid === 'string' && raw.requesterUid) ||
    (typeof raw.id === 'string' && raw.id) ||
    fallbackId ||
    '';
  const roomId = typeof raw.roomId === 'string' ? raw.roomId : '';
  const seatNumber = Number(raw.seatNumber);
  if (
    !requesterUid ||
    isMockSeedUserId(requesterUid) ||
    !roomId ||
    !Number.isInteger(seatNumber) ||
    seatNumber < 2 ||
    seatNumber > 8
  ) {
    return null;
  }
  const rawUser =
    raw.user && typeof raw.user === 'object'
      ? (raw.user as Record<string, unknown>)
      : {};
  const hydratedUser = hydratePublicUserFromFirestore(rawUser, requesterUid);
  const createdAtMs =
    typeof raw.createdAtMs === 'number' && raw.createdAtMs > 0
      ? raw.createdAtMs
      : Date.now();
  const updatedAtMs =
    raw.updatedAt instanceof Timestamp ? raw.updatedAt.toMillis() : createdAtMs;

  return {
    id: requesterUid,
    roomId,
    requesterUid,
    seatNumber,
    micReady: Boolean(raw.micReady),
    user: hydratedUser,
    createdAtMs,
    updatedAtMs,
  };
}

export async function requestSeatInFirestore(params: {
  roomId: string;
  seatNumber: number;
  user: User;
  authUid: string;
  micReady: boolean;
}): Promise<void> {
  const { roomId, seatNumber, user, authUid, micReady } = params;
  const liveUser = auth.currentUser;
  if (!liveUser) {
    throw new Error('Authentication required to request a seat');
  }
  const effectiveUid = liveUser.uid || authUid;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const clampedSeat = Math.min(8, Math.max(2, Math.floor(seatNumber)));
  const pubUser = toPublicRoomUser(user, effectiveUid);
  const requestPath = `rooms/${safeRoomId}/seatRequests/${pubUser.uid}`;

  const reqRef = doc(db, 'rooms', safeRoomId, 'seatRequests', pubUser.uid);
  try {
    await setDoc(reqRef, {
      id: pubUser.uid,
      roomId: safeRoomId,
      visibility: 'public',
      requesterUid: pubUser.uid,
      seatNumber: clampedSeat,
      micReady: Boolean(micReady),
      user: pubUser,
      createdAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      if (safeRoomId === 'room-101' || safeRoomId === 'room-102') {
        await ensureDefaultRoomsSeeded(
          effectiveUid,
          liveUser.email,
          liveUser.providerData
        ).catch(() => {});
      }
      const { equippedBubble: _omittedBubble, ...legacyUser } = pubUser;
      void _omittedBubble;
      await setDoc(reqRef, {
        id: pubUser.uid,
        roomId: safeRoomId,
        visibility: 'public',
        requesterUid: pubUser.uid,
        seatNumber: clampedSeat,
        micReady: Boolean(micReady),
        user: legacyUser,
        createdAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, requestPath);
    }
  }
}

export async function cancelSeatRequestInFirestore(
  roomId: string,
  authUid: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(authUid, '');
  if (!safeUid) return;
  const requestPath = `rooms/${safeRoomId}/seatRequests/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, requestPath);
  }
}

export async function declineSeatRequestInFirestore(
  roomId: string,
  requesterUid: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeRequesterUid = sanitizeFirestoreId(requesterUid, '');
  if (!safeRequesterUid) return;
  const requestPath = `rooms/${safeRoomId}/seatRequests/${safeRequesterUid}`;
  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeRequesterUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, requestPath);
  }
}

export async function acceptSeatRequestInFirestore(params: {
  roomId: string;
  request: SeatRequest;
  adminAuthUid: string;
}): Promise<number | null> {
  const { roomId, request, adminAuthUid } = params;
  if (!auth.currentUser || auth.currentUser.uid !== adminAuthUid) return null;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeRequesterUid = sanitizeFirestoreId(request.requesterUid, '');
  if (!safeRequesterUid || isMockSeedUserId(safeRequesterUid)) return null;

  const slotMap = new Map<number, HydratedRoomSeat>();
  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const parsed = normalizeSeatSubcollectionDoc(
        sDoc.data() as Record<string, unknown>
      );
      if (parsed) {
        slotMap.set(parsed.id, parsed);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `rooms/${safeRoomId}/seats`);
  }

  const nowMs = Date.now();
  const isSlotTakenByOtherActiveUser = (seatNum: number): boolean => {
    const slot = slotMap.get(seatNum);
    if (!slot) return false;
    if (slot.isLocked) return true;
    if (slot.status !== 'occupied' || !slot.userId) return false;
    if (slot.userId === safeRequesterUid) return false;
    if (isMockSeedUserId(slot.userId)) return false;
    if (slot.updatedAtMs && nowMs - slot.updatedAtMs > LIVE_ROOM_STALE_MS) {
      return false;
    }
    return true;
  };

  let existingRequesterSeat: number | null = null;
  for (const [seatNum, slot] of slotMap.entries()) {
    if (slot.status === 'occupied' && slot.userId === safeRequesterUid) {
      existingRequesterSeat = seatNum;
      break;
    }
  }

  // Fill guest seats sequentially (2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8) so the dynamic Request button shifts to the next open seat
  const SEAT_ASSIGNMENT_ORDER = [2, 3, 4, 5, 6, 7, 8] as const;
  let assignedSeat: number | null = null;
  for (const candidateSeat of SEAT_ASSIGNMENT_ORDER) {
    if (!isSlotTakenByOtherActiveUser(candidateSeat)) {
      assignedSeat = candidateSeat;
      break;
    }
  }

  if (assignedSeat === null) {
    return null;
  }

  if (existingRequesterSeat !== null && existingRequesterSeat !== assignedSeat) {
    await writeRoomSeatSlotInFirestore({
      roomId: safeRoomId,
      seatNumber: existingRequesterSeat,
      status: 'empty',
      pubUser: null,
      isSpeaking: false,
      isMuted: false,
      isLocked: false,
    });
    slotMap.delete(existingRequesterSeat);
  }

  // Clean up any stale/mock non-admin slots while Admin approves a seat request
  for (const [seatNum, slot] of slotMap.entries()) {
    if (seatNum >= 2 && seatNum !== assignedSeat && slot.status === 'occupied') {
      const isStaleOrMock =
        !slot.userId ||
        isMockSeedUserId(slot.userId) ||
        !slot.updatedAtMs ||
        nowMs - slot.updatedAtMs > LIVE_ROOM_STALE_MS;
      if (isStaleOrMock) {
        await writeRoomSeatSlotInFirestore({
          roomId: safeRoomId,
          seatNumber: seatNum,
          status: 'empty',
          pubUser: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(slot.isLocked),
        });
        slotMap.delete(seatNum);
      }
    }
  }

  const pubRequester = toPublicRoomUser(request.user, safeRequesterUid);
  const initialMuted = !request.micReady;

  await writeRoomSeatSlotInFirestore({
    roomId: safeRoomId,
    seatNumber: assignedSeat,
    status: 'occupied',
    pubUser: pubRequester,
    isSpeaking: !initialMuted,
    isMuted: initialMuted,
    isLocked: false,
  });

  const finalSeat = assignedSeat;
  await syncParentRoomSummaryBestEffort(safeRoomId, adminAuthUid, (rawSeats) => {
    const next = [...rawSeats];
    for (let i = 0; i < 8; i++) {
      const seatNum = i + 1;
      if (seatNum === finalSeat) continue;
      const cur = next[i] as Record<string, unknown> | undefined;
      const liveSlot = slotMap.get(seatNum);
      const liveSlotFreshOccupied = Boolean(
        liveSlot &&
          liveSlot.status === 'occupied' &&
          liveSlot.userId &&
          liveSlot.userId !== pubRequester.id &&
          !isMockSeedUserId(liveSlot.userId) &&
          (seatNum === 1 ||
            (liveSlot.updatedAtMs && nowMs - liveSlot.updatedAtMs <= LIVE_ROOM_STALE_MS))
      );
      if (!liveSlotFreshOccupied && cur && cur.status === 'occupied') {
        next[i] = {
          id: seatNum,
          status: 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(liveSlot?.isLocked ?? cur.isLocked),
        };
      }
    }
    next[finalSeat - 1] = {
      id: finalSeat,
      status: 'occupied',
      userId: pubRequester.id,
      numericId: pubRequester.numericId,
      user: pubRequester,
      isSpeaking: !initialMuted,
      isMuted: initialMuted,
      isLocked: false,
    };
    return next;
  }, { allowModeratorOfflineSync: true });

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeRequesterUid));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `rooms/${safeRoomId}/seatRequests/${safeRequesterUid}`
    );
  }

  return assignedSeat;
}

export interface LiveRoomBattleAdminStatus {
  roomId: string;
  roomName: string;
  isAdminOnline: boolean;
  openToBattle: boolean;
  adminUid: string;
  adminName: string;
  adminPhoto: string;
}

function sanitizePkBattlePhotoUrl(rawUrl?: string | null): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 58000) return '';
  return trimmed;
}

export async function inspectRoomLiveAdminForBattle(
  roomId: string,
  roomFallback?: Chatroom | null
): Promise<LiveRoomBattleAdminStatus> {
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const fallbackName = (roomFallback?.name || 'Live Room').trim() || 'Live Room';

  if (!auth.currentUser) {
    return {
      roomId: safeRoomId,
      roomName: fallbackName,
      isAdminOnline: false,
      openToBattle: false,
      adminUid: '',
      adminName: roomFallback?.adminName || 'Room Admin',
      adminPhoto: sanitizePkBattlePhotoUrl(roomFallback?.adminPhoto),
    };
  }

  let roomData: Record<string, unknown> | null = null;
  let roomDocExists = false;
  const slotMap = new Map<number, HydratedRoomSeat>();
  let rawSeat1UpdatedAtMs = 0;

  const roomRef = doc(db, 'rooms', safeRoomId);
  const seatsQuery = query(
    collection(db, 'rooms', safeRoomId, 'seats'),
    where('roomId', '==', safeRoomId),
    where('visibility', '==', 'public')
  );

  const fetchFreshRoom = async () => {
    try {
      const snap = await getDocFromServer(roomRef);
      roomDocExists = snap.exists();
      if (roomDocExists) {
        roomData = snap.data() as Record<string, unknown>;
      }
    } catch (err) {
      if (isFirestoreOfflineNetworkError(err)) {
        try {
          const cached = await getDoc(roomRef);
          roomDocExists = cached.exists();
          if (roomDocExists) {
            roomData = cached.data() as Record<string, unknown>;
          }
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.GET, `rooms/${safeRoomId}`);
        }
      } else {
        handleFirestoreError(err, OperationType.GET, `rooms/${safeRoomId}`);
      }
    }
  };

  const fetchFreshSeats = async () => {
    try {
      const seatsSnap = await getDocsFromServer(seatsQuery);
      for (const sDoc of seatsSnap.docs) {
        const rawSlot = sDoc.data() as Record<string, unknown>;
        if (sDoc.id === 'seat-1' && rawSlot.updatedAt instanceof Timestamp) {
          rawSeat1UpdatedAtMs = rawSlot.updatedAt.toMillis();
        }
        const parsed = normalizeSeatSubcollectionDoc(rawSlot);
        if (parsed) {
          slotMap.set(parsed.id, parsed);
        }
      }
    } catch (err) {
      if (isFirestoreOfflineNetworkError(err)) {
        try {
          const cachedSeats = await getDocs(seatsQuery);
          for (const sDoc of cachedSeats.docs) {
            const rawSlot = sDoc.data() as Record<string, unknown>;
            if (sDoc.id === 'seat-1' && rawSlot.updatedAt instanceof Timestamp) {
              rawSeat1UpdatedAtMs = rawSlot.updatedAt.toMillis();
            }
            const parsed = normalizeSeatSubcollectionDoc(rawSlot);
            if (parsed) {
              slotMap.set(parsed.id, parsed);
            }
          }
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, `rooms/${safeRoomId}/seats`);
        }
      } else {
        handleFirestoreError(err, OperationType.LIST, `rooms/${safeRoomId}/seats`);
      }
    }
  };

  await Promise.all([fetchFreshRoom(), fetchFreshSeats()]);

  if (!roomDocExists || !roomData) {
    return {
      roomId: safeRoomId,
      roomName: fallbackName,
      isAdminOnline: false,
      openToBattle: false,
      adminUid: '',
      adminName: roomFallback?.adminName || 'Room Admin',
      adminPhoto: sanitizePkBattlePhotoUrl(roomFallback?.adminPhoto),
    };
  }

  const r = roomData as Record<string, unknown>;
  const isPrivate =
    r.isPrivate === true ||
    r.roomType === 'private' ||
    r.visibility === 'private' ||
    r.category === 'Private Couple';

  const resolvedRoomName =
    (typeof r.name === 'string' && r.name.trim()) || fallbackName;

  const docAdminUid = resolveRoomDocAdminId(r) ||
    roomFallback?.adminId ||
    roomFallback?.hostId ||
    roomFallback?.createdBy ||
    roomFallback?.hostUid ||
    '';

  const nowMs = Date.now();
  const seat1Live = slotMap.get(1);
  const isSeat1Fresh =
    Boolean(
      seat1Live &&
        seat1Live.status === 'occupied' &&
        seat1Live.userId &&
        !isMockSeedUserId(seat1Live.userId) &&
        (!seat1Live.updatedAtMs || nowMs - seat1Live.updatedAtMs <= LIVE_ROOM_STALE_MS) &&
        (!rawSeat1UpdatedAtMs || nowMs - rawSeat1UpdatedAtMs <= 590_000)
    );

  // Resolve real Admin UID (supports room-101 primary admin seated on Seat 1)
  const effectiveAdminUid =
    safeRoomId === 'room-101' && isSeat1Fresh && seat1Live?.userId
      ? seat1Live.userId
      : docAdminUid && !isMockSeedUserId(docAdminUid)
        ? docAdminUid
        : '';

  if (isPrivate || !effectiveAdminUid || isMockSeedUserId(effectiveAdminUid)) {
    return {
      roomId: safeRoomId,
      roomName: resolvedRoomName,
      isAdminOnline: false,
      openToBattle: false,
      adminUid: '',
      adminName:
        (typeof r.adminName === 'string' && r.adminName.trim()) ||
        roomFallback?.adminName ||
        'Room Admin',
      adminPhoto: sanitizePkBattlePhotoUrl(
        (typeof r.adminPhoto === 'string' ? r.adminPhoto : '') || roomFallback?.adminPhoto
      ),
    };
  }

  // Find live seat occupied by this room's admin
  let liveAdminSeat: HydratedRoomSeat | null = null;
  for (const [, slot] of slotMap.entries()) {
    const slotFresh =
      !slot.updatedAtMs || nowMs - slot.updatedAtMs <= LIVE_ROOM_STALE_MS;
    if (
      slot.status === 'occupied' &&
      slot.userId === effectiveAdminUid &&
      slotFresh
    ) {
      liveAdminSeat = slot;
      break;
    }
  }

  const explicitAdminPresentFlag =
    typeof r.adminPresent === 'boolean' ? r.adminPresent : null;
  const docSeats = normalizeSeatsFromFirestore(r.seats);
  const docSeat1OccupiedByAdmin = Boolean(
    docSeats[0] &&
      docSeats[0].status === 'occupied' &&
      docSeats[0].userId === docAdminUid &&
      !isMockSeedUserId(docAdminUid)
  );

  // Match firestore.rules isRoomAdminCurrentlyOnline(roomId, rawRoom) gate AND live freshness
  const firestoreRuleAdminOnline =
    (explicitAdminPresentFlag !== null ? explicitAdminPresentFlag === true : docSeat1OccupiedByAdmin) ||
    (isSeat1Fresh &&
      Boolean(
        seat1Live?.userId &&
          (seat1Live.userId === docAdminUid || safeRoomId === 'room-101')
      ));

  const isLiveSeated = Boolean(
    liveAdminSeat ||
      (explicitAdminPresentFlag !== false && docSeat1OccupiedByAdmin && slotMap.size === 0)
  );

  const isAdminOnline = Boolean(firestoreRuleAdminOnline && isLiveSeated);

  const resolvedAdminName =
    (liveAdminSeat?.user?.displayName && liveAdminSeat.user.displayName.trim()) ||
    (liveAdminSeat?.user?.name && liveAdminSeat.user.name.trim()) ||
    (typeof r.adminName === 'string' && r.adminName.trim()) ||
    roomFallback?.adminName ||
    'Room Admin';

  const resolvedAdminPhoto = sanitizePkBattlePhotoUrl(
    liveAdminSeat?.user?.frontDP ||
      liveAdminSeat?.user?.avatar ||
      (typeof r.adminPhoto === 'string' ? r.adminPhoto : '') ||
      roomFallback?.adminPhoto ||
      ''
  );

  const openToBattle = Boolean(!isPrivate && r.openToBattle === true && isAdminOnline);

  return {
    roomId: safeRoomId,
    roomName: resolvedRoomName,
    isAdminOnline,
    openToBattle,
    adminUid: effectiveAdminUid,
    adminName: resolvedAdminName,
    adminPhoto: resolvedAdminPhoto,
  };
}

export function parsePkBattleDoc(
  raw: Record<string, unknown>,
  docId: string
): PkBattleSession | null {
  const id = typeof raw.id === 'string' && raw.id ? raw.id : docId;
  const challengerRoomId =
    typeof raw.challengerRoomId === 'string' ? raw.challengerRoomId : '';
  const targetRoomId = typeof raw.targetRoomId === 'string' ? raw.targetRoomId : '';
  const challengerAdminUid =
    typeof raw.challengerAdminUid === 'string' ? raw.challengerAdminUid : '';
  const targetAdminUid =
    typeof raw.targetAdminUid === 'string' ? raw.targetAdminUid : '';
  if (!id || !challengerRoomId || !targetRoomId || !challengerAdminUid || !targetAdminUid) {
    return null;
  }

  const rawDuration = Number(raw.durationSec);
  const durationSec: PkBattleDurationSec =
    rawDuration === 900 || rawDuration === 1800 || rawDuration === 3600
      ? rawDuration
      : 900;

  const validStatuses = new Set<PkBattleStatus>([
    'pending',
    'active',
    'declined',
    'cancelled',
    'ended',
  ]);
  const status: PkBattleStatus =
    typeof raw.status === 'string' && validStatuses.has(raw.status as PkBattleStatus)
      ? (raw.status as PkBattleStatus)
      : 'pending';

  const updatedAtMs =
    raw.updatedAt instanceof Timestamp
      ? raw.updatedAt.toMillis()
      : typeof raw.createdAtMs === 'number'
        ? raw.createdAtMs
        : Date.now();

  return {
    id,
    roomIds: [challengerRoomId, targetRoomId],
    challengerRoomId,
    challengerRoomName:
      (typeof raw.challengerRoomName === 'string' && raw.challengerRoomName) || 'Live Room',
    challengerAdminUid,
    challengerAdminName:
      (typeof raw.challengerAdminName === 'string' && raw.challengerAdminName) || 'Admin',
    challengerAdminPhoto:
      typeof raw.challengerAdminPhoto === 'string' ? raw.challengerAdminPhoto : '',
    targetRoomId,
    targetRoomName:
      (typeof raw.targetRoomName === 'string' && raw.targetRoomName) || 'Live Room',
    targetAdminUid,
    targetAdminName:
      (typeof raw.targetAdminName === 'string' && raw.targetAdminName) || 'Admin',
    targetAdminPhoto:
      typeof raw.targetAdminPhoto === 'string' ? raw.targetAdminPhoto : '',
    durationSec,
    status,
    challengerScore:
      typeof raw.challengerScore === 'number' && raw.challengerScore >= 0
        ? raw.challengerScore
        : 0,
    targetScore:
      typeof raw.targetScore === 'number' && raw.targetScore >= 0 ? raw.targetScore : 0,
    createdAtMs:
      typeof raw.createdAtMs === 'number' && raw.createdAtMs > 0
        ? raw.createdAtMs
        : Date.now(),
    startedAtMs:
      typeof raw.startedAtMs === 'number' && raw.startedAtMs >= 0 ? raw.startedAtMs : 0,
    endsAtMs: typeof raw.endsAtMs === 'number' && raw.endsAtMs >= 0 ? raw.endsAtMs : 0,
    updatedAtMs,
  };
}

export async function sendPkBattleRequestInFirestore(params: {
  challengerRoom: Chatroom;
  challengerAdmin: User;
  challengerAuthUid: string;
  targetRoom: Chatroom;
  durationSec: PkBattleDurationSec;
}): Promise<
  | { ok: true; battleId: string }
  | { ok: false; reason: 'target_offline' | 'busy' | 'invalid' }
> {
  if (!auth.currentUser || auth.currentUser.uid !== params.challengerAuthUid) {
    return { ok: false, reason: 'invalid' };
  }
  const safeChallengerUid = sanitizeFirestoreId(params.challengerAuthUid, '');
  const safeChallengerRoomId = sanitizeFirestoreId(params.challengerRoom.id, '');
  const safeTargetRoomId = sanitizeFirestoreId(params.targetRoom.id, '');
  if (
    !safeChallengerUid ||
    !safeChallengerRoomId ||
    !safeTargetRoomId ||
    safeChallengerRoomId === safeTargetRoomId
  ) {
    return { ok: false, reason: 'invalid' };
  }

  const validDuration: PkBattleDurationSec =
    params.durationSec === 900 || params.durationSec === 1800 || params.durationSec === 3600
      ? params.durationSec
      : 900;

  // Verify Target Room Admin is online & active right now
  const liveTargetStatus = await inspectRoomLiveAdminForBattle(
    safeTargetRoomId,
    params.targetRoom
  );
  if (!liveTargetStatus.isAdminOnline || !liveTargetStatus.adminUid) {
    return { ok: false, reason: 'target_offline' };
  }

  // Ensure neither room is already in an active battle
  const nowMs = Date.now();
  try {
    const [chSnap, tgSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'pkBattles'),
          where('visibility', '==', 'public'),
          where('roomIds', 'array-contains', safeChallengerRoomId)
        )
      ),
      getDocs(
        query(
          collection(db, 'pkBattles'),
          where('visibility', '==', 'public'),
          where('roomIds', 'array-contains', safeTargetRoomId)
        )
      ),
    ]);

    const allDocs = [...chSnap.docs, ...tgSnap.docs];
    for (const dSnap of allDocs) {
      const parsed = parsePkBattleDoc(dSnap.data() as Record<string, unknown>, dSnap.id);
      if (!parsed) continue;
      if (parsed.status === 'active' && parsed.endsAtMs > nowMs) {
        return { ok: false, reason: 'busy' };
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'pkBattles');
  }

  const battleId = sanitizeFirestoreId(
    `pk_${nowMs}_${safeChallengerRoomId.slice(0, 20)}_${safeTargetRoomId.slice(0, 20)}`,
    `pk_${nowMs}`
  );

  const safeChallengerRoomName =
    (params.challengerRoom.name || 'Live Room').trim().slice(0, 480) || 'Live Room';
  const safeChallengerAdminName =
    (params.challengerAdmin.name || params.challengerRoom.adminName || 'Admin')
      .trim()
      .slice(0, 480) || 'Admin';
  const safeChallengerAdminPhoto = sanitizePkBattlePhotoUrl(
    params.challengerAdmin.frontDP ||
      params.challengerAdmin.avatar ||
      params.challengerRoom.adminPhoto ||
      ''
  );

  const safeTargetAdminUid = sanitizeFirestoreId(liveTargetStatus.adminUid, '');
  if (!safeTargetAdminUid) {
    return { ok: false, reason: 'target_offline' };
  }

  try {
    await setDoc(doc(db, 'pkBattles', battleId), {
      id: battleId,
      visibility: 'public',
      roomIds: [safeChallengerRoomId, safeTargetRoomId],
      challengerRoomId: safeChallengerRoomId,
      challengerRoomName: safeChallengerRoomName,
      challengerAdminUid: safeChallengerUid,
      challengerAdminName: safeChallengerAdminName,
      challengerAdminPhoto: safeChallengerAdminPhoto,
      targetRoomId: safeTargetRoomId,
      targetRoomName: liveTargetStatus.roomName.slice(0, 480) || 'Live Room',
      targetAdminUid: safeTargetAdminUid,
      targetAdminName: liveTargetStatus.adminName.slice(0, 480) || 'Admin',
      targetAdminPhoto: liveTargetStatus.adminPhoto,
      durationSec: validDuration,
      status: 'pending',
      challengerScore: 0,
      targetScore: 0,
      createdAtMs: nowMs,
      startedAtMs: 0,
      endsAtMs: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, battleId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pkBattles/${battleId}`);
    return { ok: false, reason: 'target_offline' };
  }
}

export async function acceptPkBattleRequestInFirestore(
  battle: PkBattleSession,
  targetAdminUser: User
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const safeBattleId = sanitizeFirestoreId(battle.id, '');
  if (!safeBattleId) return false;

  const startedAtMs = Date.now();
  const endsAtMs = startedAtMs + battle.durationSec * 1000;
  const safeTargetName =
    (targetAdminUser.name || battle.targetAdminName || 'Admin').trim().slice(0, 480) ||
    'Admin';
  const safeTargetPhoto = sanitizePkBattlePhotoUrl(
    targetAdminUser.frontDP || targetAdminUser.avatar || battle.targetAdminPhoto || ''
  );

  try {
    await updateDoc(doc(db, 'pkBattles', safeBattleId), {
      status: 'active',
      startedAtMs,
      endsAtMs,
      targetAdminName: safeTargetName,
      targetAdminPhoto: safeTargetPhoto,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pkBattles/${safeBattleId}`);
    return false;
  }
}

export async function declinePkBattleRequestInFirestore(
  battleId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeBattleId = sanitizeFirestoreId(battleId, '');
  if (!safeBattleId) return;
  try {
    await updateDoc(doc(db, 'pkBattles', safeBattleId), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pkBattles/${safeBattleId}`);
  }
}

export async function cancelPkBattleRequestInFirestore(
  battleId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeBattleId = sanitizeFirestoreId(battleId, '');
  if (!safeBattleId) return;
  try {
    await updateDoc(doc(db, 'pkBattles', safeBattleId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pkBattles/${safeBattleId}`);
  }
}

export async function incrementPkBattleScoreInFirestore(params: {
  battleId: string;
  roomId: string;
  addedCoins: number;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeBattleId = sanitizeFirestoreId(params.battleId, '');
  const safeRoomId = sanitizeFirestoreId(params.roomId, '');
  const safeAdded = Math.min(200000, Math.max(0, Math.round(params.addedCoins)));
  if (!safeBattleId || !safeRoomId || safeAdded <= 0) return;

  const battleRef = doc(db, 'pkBattles', safeBattleId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(battleRef);
      if (!snap.exists()) return;
      const d = snap.data() as Record<string, unknown>;
      if (d.status !== 'active') return;
      const endsAtMs = typeof d.endsAtMs === 'number' ? d.endsAtMs : 0;
      if (endsAtMs > 0 && Date.now() > endsAtMs + 4000) return;

      if (d.challengerRoomId === safeRoomId) {
        const cur = typeof d.challengerScore === 'number' ? d.challengerScore : 0;
        tx.update(battleRef, {
          challengerScore: cur + safeAdded,
          updatedAt: serverTimestamp(),
        });
      } else if (d.targetRoomId === safeRoomId) {
        const cur = typeof d.targetScore === 'number' ? d.targetScore : 0;
        tx.update(battleRef, {
          targetScore: cur + safeAdded,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pkBattles/${safeBattleId}`);
  }
}

export async function endPkBattleInFirestore(battleId: string): Promise<void> {
  if (!auth.currentUser) return;
  const safeBattleId = sanitizeFirestoreId(battleId, '');
  if (!safeBattleId) return;
  try {
    await updateDoc(doc(db, 'pkBattles', safeBattleId), {
      status: 'ended',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pkBattles/${safeBattleId}`);
  }
}

export async function setRoomOpenToBattleInFirestore(
  roomId: string,
  openToBattle: boolean
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const safeRoomId = sanitizeFirestoreId(roomId, '');
  if (!safeRoomId) return false;
  try {
    await updateDoc(doc(db, 'rooms', safeRoomId), {
      openToBattle: Boolean(openToBattle),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${safeRoomId}`);
    return false;
  }
}

export async function findAndAutoMatchPkBattleInFirestore(params: {
  challengerRoom: Chatroom;
  challengerAdmin: User;
  challengerAuthUid: string;
  candidateRooms: Chatroom[];
  durationSec: PkBattleDurationSec;
}): Promise<
  | {
      ok: true;
      battleId: string;
      matchedRoomName: string;
      matchedAdminName: string;
    }
  | { ok: false; reason: 'no_open_rooms' | 'busy' | 'invalid' }
> {
  if (!auth.currentUser || auth.currentUser.uid !== params.challengerAuthUid) {
    return { ok: false, reason: 'invalid' };
  }
  const safeChallengerRoomId = sanitizeFirestoreId(params.challengerRoom.id, '');
  if (!safeChallengerRoomId) {
    return { ok: false, reason: 'invalid' };
  }

  // Merge live public rooms from Firestore with in-memory candidateRooms
  const roomMap = new Map<string, Chatroom>();
  for (const rm of params.candidateRooms) {
    if (rm.id !== safeChallengerRoomId && !isPrivateCoupleRoom(rm)) {
      roomMap.set(rm.id, rm);
    }
  }

  try {
    const publicSnap = await getDocs(
      query(collection(db, 'rooms'), where('visibility', '==', 'public'))
    );
    for (const rDoc of publicSnap.docs) {
      if (rDoc.id === safeChallengerRoomId) continue;
      const d = rDoc.data() as Partial<Chatroom>;
      if (isPrivateCoupleRoom(d)) continue;
      const existing = roomMap.get(rDoc.id);
      roomMap.set(rDoc.id, {
        ...(existing || ({} as Chatroom)),
        ...d,
        id: rDoc.id,
        name: (d.name as string) || existing?.name || 'Live Room',
        category: (d.category as string) || existing?.category || 'Lounge',
        seats: existing?.seats || [],
      } as Chatroom);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'rooms');
  }

  const candidates = Array.from(roomMap.values());
  if (candidates.length === 0) {
    return { ok: false, reason: 'no_open_rooms' };
  }

  const statuses = await Promise.all(
    candidates.map((rm) => inspectRoomLiveAdminForBattle(rm.id, rm))
  );

  // Filter strictly to rooms with BOTH Open to Battle active AND Admin currently online
  const openOnlinePairs = candidates
    .map((rm, idx) => ({ room: rm, status: statuses[idx] }))
    .filter(
      (item) =>
        item.status.openToBattle &&
        item.status.isAdminOnline &&
        Boolean(item.status.adminUid)
    );

  if (openOnlinePairs.length === 0) {
    return { ok: false, reason: 'no_open_rooms' };
  }

  // Exclude rooms that already have an active battle or a fresh pending battle request
  const nowMs = Date.now();
  const busyRoomIds = new Set<string>();
  try {
    const pkSnap = await getDocs(
      query(collection(db, 'pkBattles'), where('visibility', '==', 'public'))
    );
    for (const bDoc of pkSnap.docs) {
      const parsed = parsePkBattleDoc(bDoc.data() as Record<string, unknown>, bDoc.id);
      if (!parsed) continue;
      const isBusyActive = parsed.status === 'active' && parsed.endsAtMs > nowMs;
      const isBusyPending =
        parsed.status === 'pending' && nowMs - parsed.createdAtMs <= 5 * 60 * 1000;
      if (isBusyActive || isBusyPending) {
        busyRoomIds.add(parsed.challengerRoomId);
        busyRoomIds.add(parsed.targetRoomId);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'pkBattles');
  }

  if (busyRoomIds.has(safeChallengerRoomId)) {
    return { ok: false, reason: 'busy' };
  }

  const availableMatches = openOnlinePairs.filter(
    (item) => !busyRoomIds.has(item.room.id)
  );
  if (availableMatches.length === 0) {
    return { ok: false, reason: 'busy' };
  }

  for (const match of availableMatches) {
    const sent = await sendPkBattleRequestInFirestore({
      challengerRoom: params.challengerRoom,
      challengerAdmin: params.challengerAdmin,
      challengerAuthUid: params.challengerAuthUid,
      targetRoom: match.room,
      durationSec: params.durationSec,
    });
    if (sent.ok) {
      return {
        ok: true,
        battleId: sent.battleId,
        matchedRoomName: match.status.roomName,
        matchedAdminName: match.status.adminName,
      };
    }
  }

  return { ok: false, reason: 'no_open_rooms' };
}

const MAX_FIRESTORE_POST_IMAGE_CHARS = 152000; // Strictly under 180,000 limit in firestore.rules

export async function encodeCompactPostImageDataUrl(
  input: Blob | string
): Promise<string> {
  if (
    typeof input === 'string' &&
    input.length > 0 &&
    input.length <= MAX_FIRESTORE_POST_IMAGE_CHARS &&
    input.startsWith('data:image/')
  ) {
    return input;
  }

  let sourceBlob: Blob;
  if (typeof input === 'string') {
    const res = await fetch(input);
    sourceBlob = await res.blob();
  } else {
    sourceBlob = input;
  }

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await loadHtmlImageFromUrl(objectUrl);
    const maxDim = 1080;
    const srcW = Math.max(1, img.naturalWidth || img.width || maxDim);
    const srcH = Math.max(1, img.naturalHeight || img.height || maxDim);
    const initScale = Math.min(1, maxDim / srcW, maxDim / srcH);
    let targetW = Math.max(120, Math.round(srcW * initScale));
    let targetH = Math.max(120, Math.round(srcH * initScale));

    const qualities = [0.84, 0.76, 0.68, 0.58, 0.48, 0.38];
    let lastDataUrl = '';

    for (let scalePass = 0; scalePass < 5; scalePass++) {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable');
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const q of qualities) {
        const webpCandidate = canvas.toDataURL('image/webp', q);
        const candidate = webpCandidate.startsWith('data:image/webp')
          ? webpCandidate
          : canvas.toDataURL('image/jpeg', q);
        lastDataUrl = candidate;
        if (candidate.length <= MAX_FIRESTORE_POST_IMAGE_CHARS) {
          return candidate;
        }
      }

      targetW = Math.max(120, Math.round(targetW * 0.8));
      targetH = Math.max(120, Math.round(targetH * 0.8));
    }

    if (lastDataUrl.length > MAX_FIRESTORE_POST_IMAGE_CHARS) {
      const emergencyCanvas = document.createElement('canvas');
      emergencyCanvas.width = 480;
      emergencyCanvas.height = Math.max(
        180,
        Math.min(640, Math.round((srcH / srcW) * 480))
      );
      const eCtx = emergencyCanvas.getContext('2d');
      if (eCtx) {
        eCtx.fillStyle = '#0f172a';
        eCtx.fillRect(0, 0, emergencyCanvas.width, emergencyCanvas.height);
        eCtx.drawImage(img, 0, 0, emergencyCanvas.width, emergencyCanvas.height);
        const emergencyUrl = emergencyCanvas.toDataURL('image/jpeg', 0.4);
        if (emergencyUrl.length <= MAX_FIRESTORE_POST_IMAGE_CHARS) {
          return emergencyUrl;
        }
      }
    }

    return lastDataUrl.slice(0, MAX_FIRESTORE_POST_IMAGE_CHARS);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadUserPostImage(params: {
  fileOrBlob: Blob;
  userId: string;
  postId: string;
}): Promise<string> {
  const { fileOrBlob, userId, postId } = params;
  if (!auth.currentUser) {
    throw new Error('Please sign in before uploading a post.');
  }

  const bucketAvailable = await checkFirebaseStorageBucketAvailable();
  if (!bucketAvailable) {
    return await encodeCompactPostImageDataUrl(fileOrBlob);
  }

  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || userId, 'user-1');
  const safePostId = sanitizeFirestoreId(postId, `post-${Date.now()}`);
  const objectPath = `users/${safeUid}/posts/${safePostId}.jpg`;
  const targetRef = storageRef(storage, objectPath);

  const preCompressed = await compressImageFileBeforeUpload(fileOrBlob, 1280);
  const compressedBlob =
    preCompressed.size <= MAX_DP_IMAGE_BYTES
      ? preCompressed
      : await compressImageBlobMax500KB(preCompressed, 'back', MAX_DP_IMAGE_BYTES);

  try {
    await uploadBytes(targetRef, compressedBlob, {
      contentType: 'image/jpeg',
      cacheControl: 'public,max-age=3600',
    });
    const url = await getDownloadURL(targetRef);
    if (url && url.length <= 175000) {
      return url;
    }
    return await encodeCompactPostImageDataUrl(compressedBlob);
  } catch {
    return await encodeCompactPostImageDataUrl(compressedBlob);
  }
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read image data'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadDmPhotoImage(params: {
  fileOrBlob: Blob;
  senderUid: string;
  dmId?: string;
}): Promise<string> {
  const { fileOrBlob, senderUid, dmId } = params;
  const isGif = fileOrBlob.type === 'image/gif';

  if (!auth.currentUser) {
    if (isGif && fileOrBlob.size <= 112000) {
      return await readBlobAsDataUrl(fileOrBlob);
    }
    return await encodeCompactPostImageDataUrl(fileOrBlob);
  }

  const bucketAvailable = await checkFirebaseStorageBucketAvailable();
  if (!bucketAvailable) {
    if (isGif && fileOrBlob.size <= 112000) {
      return await readBlobAsDataUrl(fileOrBlob);
    }
    return await encodeCompactPostImageDataUrl(fileOrBlob);
  }

  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || senderUid, 'user-1');
  const safeDmId = sanitizeFirestoreId(dmId || `dm-photo-${Date.now()}`, `dm-photo-${Date.now()}`);

  if (isGif) {
    const gifRef = storageRef(storage, `users/${safeUid}/dmPhotos/${safeDmId}.gif`);
    try {
      if (fileOrBlob.size <= 4 * 1024 * 1024) {
        await uploadBytes(gifRef, fileOrBlob, {
          contentType: 'image/gif',
          cacheControl: 'public,max-age=3600',
        });
        const gifUrl = await getDownloadURL(gifRef);
        if (gifUrl && gifUrl.length <= 175000) {
          return gifUrl;
        }
      }
    } catch {
      // Fall through to compact data URL or raster fallback
    }
    if (fileOrBlob.size <= 112000) {
      return await readBlobAsDataUrl(fileOrBlob);
    }
  }

  const objectPath = `users/${safeUid}/dmPhotos/${safeDmId}.jpg`;
  const targetRef = storageRef(storage, objectPath);

  const preCompressed = await compressImageFileBeforeUpload(fileOrBlob, 1280);
  const compressedBlob =
    preCompressed.size <= MAX_DP_IMAGE_BYTES
      ? preCompressed
      : await compressImageBlobMax500KB(preCompressed, 'back', MAX_DP_IMAGE_BYTES);

  try {
    await uploadBytes(targetRef, compressedBlob, {
      contentType: 'image/jpeg',
      cacheControl: 'public,max-age=3600',
    });
    const url = await getDownloadURL(targetRef);
    if (url && url.length <= 175000) {
      return url;
    }
    return await encodeCompactPostImageDataUrl(compressedBlob);
  } catch {
    return await encodeCompactPostImageDataUrl(compressedBlob);
  }
}

export function parseUserPostDoc(
  d: Record<string, unknown>,
  fallbackId: string
): UserPost | null {
  const id = typeof d.id === 'string' && d.id ? d.id : fallbackId;
  const authorUid = typeof d.authorUid === 'string' ? d.authorUid : '';
  if (!id || !authorUid) return null;

  const rawAuthor =
    d.authorUser && typeof d.authorUser === 'object'
      ? (d.authorUser as Record<string, unknown>)
      : {};
  const authorName =
    typeof rawAuthor.name === 'string' && rawAuthor.name.trim()
      ? rawAuthor.name
      : 'Nugget User';
  const defaultAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(authorName)}`;
  const authorAvatar =
    typeof rawAuthor.avatar === 'string' && rawAuthor.avatar.length > 0
      ? rawAuthor.avatar
      : defaultAvatar;

  const authorUser: User = {
    id: authorUid,
    uid: authorUid,
    numericId: typeof rawAuthor.numericId === 'string' ? rawAuthor.numericId : undefined,
    name: authorName,
    avatar: authorAvatar,
    frontDP:
      typeof rawAuthor.frontDP === 'string' && rawAuthor.frontDP.length > 0
        ? rawAuthor.frontDP
        : authorAvatar,
    level: typeof rawAuthor.level === 'number' ? rawAuthor.level : 1,
    role:
      rawAuthor.role === 'admin' || rawAuthor.role === 'co-host'
        ? rawAuthor.role
        : 'user',
    coins: typeof rawAuthor.coins === 'number' ? rawAuthor.coins : 0,
    equippedFrame:
      typeof rawAuthor.equippedFrame === 'string' ? rawAuthor.equippedFrame : undefined,
    equippedBubble:
      typeof rawAuthor.equippedBubble === 'string' ? rawAuthor.equippedBubble : undefined,
  };

  const imageUrl =
    typeof d.imageUrl === 'string' && d.imageUrl.length <= 180000 ? d.imageUrl : '';
  const caption =
    typeof d.caption === 'string' ? d.caption.slice(0, 600) : '';
  if (!imageUrl && !caption) return null;

  const createdAtMs =
    typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
      ? d.createdAtMs
      : d.createdAt instanceof Timestamp
        ? d.createdAt.toMillis()
        : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;

  const hasLikesArray = Array.isArray(d.likes);
  const parsedLikes: string[] = hasLikesArray
    ? Array.from(
        new Set(
          (d.likes as unknown[]).filter(
            (item): item is string =>
              typeof item === 'string' &&
              item.length > 0 &&
              item.length <= 128 &&
              /^[a-zA-Z0-9_-]+$/.test(item)
          )
        )
      ).slice(0, 1000)
    : [];

  const fallbackLikesCount =
    typeof d.likesCount === 'number' && Number.isFinite(d.likesCount)
      ? Math.max(0, Math.min(1000, Math.round(d.likesCount)))
      : 0;

  return {
    id,
    authorUid,
    authorUser,
    imageUrl,
    caption,
    likes: parsedLikes,
    likesCount: hasLikesArray ? parsedLikes.length : fallbackLikesCount,
    createdAtMs,
    updatedAtMs,
  };
}

export async function createUserPostInFirestore(params: {
  authorUser: User;
  authUid: string;
  imageFile?: File | Blob | null;
  caption: string;
}): Promise<UserPost> {
  const { authorUser, authUid, imageFile, caption } = params;
  const activeAuth = auth.currentUser;
  if (!activeAuth) {
    throw new Error('Please sign in with Google to upload a post.');
  }

  const safeUid = sanitizeFirestoreId(activeAuth.uid || authUid, '');
  if (!safeUid) {
    throw new Error('Invalid authenticated user session.');
  }

  try {
    const tokenRes = await activeAuth.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await activeAuth.getIdToken(true);
    }
  } catch {
    // Proceed with current session token if offline
  }

  // Ensure /users/{safeUid} exists before creating post (required by existsAfter consistency gate)
  try {
    const userDocSnap = await getDoc(doc(db, 'users', safeUid));
    if (!userDocSnap.exists()) {
      await upsertUserProfileInFirestore(authorUser, safeUid);
    }
  } catch {
    await upsertUserProfileInFirestore(authorUser, safeUid);
  }

  const nowMs = Date.now();
  const safePostId = sanitizeFirestoreId(
    `post_${safeUid.slice(0, 20)}_${nowMs}`,
    `post_${nowMs}`
  );

  let resolvedImageUrl = '';
  if (imageFile) {
    resolvedImageUrl = await uploadUserPostImage({
      fileOrBlob: imageFile,
      userId: safeUid,
      postId: safePostId,
    });
  }

  const safeCaption = truncateUnicodeSafe(caption.trim(), 560, 1600).trim();
  if (!resolvedImageUrl && !safeCaption) {
    throw new Error('Please add a photo or write a caption for your post.');
  }

  const pubAuthor = toPublicRoomUser(authorUser, safeUid);
  const payload = {
    id: safePostId,
    visibility: 'public' as const,
    authorUid: safeUid,
    authorUser: pubAuthor,
    imageUrl: resolvedImageUrl.slice(0, 178000),
    caption: safeCaption,
    likes: [] as string[],
    likesCount: 0,
    createdAtMs: nowMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const postPath = `userPosts/${safePostId}`;
  try {
    await setDoc(doc(db, 'userPosts', safePostId), payload);
    return {
      id: safePostId,
      authorUid: safeUid,
      authorUser: {
        ...authorUser,
        id: safeUid,
        uid: safeUid,
        name: pubAuthor.name,
        avatar: pubAuthor.avatar,
      },
      imageUrl: payload.imageUrl,
      caption: safeCaption,
      likes: [],
      likesCount: 0,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, postPath);
  }
}

export function subscribeToUserPostsInFirestore(
  targetAuthorUid: string,
  onUpdate: (posts: UserPost[]) => void,
  onReady?: () => void
): () => void {
  if (!auth.currentUser) {
    onReady?.();
    return () => {};
  }
  const safeAuthorUid = sanitizeFirestoreId(targetAuthorUid, '');
  if (!safeAuthorUid) {
    onUpdate([]);
    onReady?.();
    return () => {};
  }

  const postsQuery = query(
    collection(db, 'userPosts'),
    where('visibility', '==', 'public'),
    where('authorUid', '==', safeAuthorUid),
    limit(60)
  );

  return onSnapshot(
    postsQuery,
    (snapshot) => {
      const parsed: UserPost[] = [];
      for (const pDoc of snapshot.docs) {
        const item = parseUserPostDoc(
          pDoc.data() as Record<string, unknown>,
          pDoc.id
        );
        if (item) {
          parsed.push(item);
        }
      }
      parsed.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(parsed);
      onReady?.();
    },
    (error) => {
      onReady?.();
      handleFirestoreError(error, OperationType.LIST, 'userPosts');
    }
  );
}

export async function checkHasLikedUserPostInFirestore(
  postId: string,
  likerUid: string
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const safePostId = sanitizeFirestoreId(postId, '');
  const safeLikerUid = sanitizeFirestoreId(likerUid, '');
  if (!safePostId || !safeLikerUid) return false;

  const likePath = `userPosts/${safePostId}/likes/${safeLikerUid}`;
  try {
    const snap = await getDoc(
      doc(db, 'userPosts', safePostId, 'likes', safeLikerUid)
    );
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, likePath);
  }
}

export async function toggleLikeUserPostInFirestore(params: {
  postId: string;
  likerUid: string;
}): Promise<{ liked: boolean; likes: string[]; likesCount: number }> {
  const activeAuth = auth.currentUser;
  if (!activeAuth) {
    throw new Error('Please sign in to like posts.');
  }
  const safePostId = sanitizeFirestoreId(params.postId, '');
  const safeLikerUid = sanitizeFirestoreId(activeAuth.uid || params.likerUid, '');
  if (!safePostId || !safeLikerUid) {
    throw new Error('Invalid post or user ID.');
  }

  try {
    const tokenRes = await activeAuth.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await activeAuth.getIdToken(true);
    }
  } catch {
    // Proceed with current session token if offline
  }

  const postRef = doc(db, 'userPosts', safePostId);
  const postPath = `userPosts/${safePostId}`;

  try {
    let result: { liked: boolean; likes: string[]; likesCount: number } = {
      liked: false,
      likes: [],
      likesCount: 0,
    };

    await runTransaction(db, async (tx) => {
      const postSnap = await tx.get(postRef);
      if (!postSnap.exists()) {
        return;
      }
      const postData = postSnap.data() as Record<string, unknown>;
      const curLikes: string[] = Array.isArray(postData.likes)
        ? Array.from(
            new Set(
              (postData.likes as unknown[]).filter(
                (item): item is string =>
                  typeof item === 'string' &&
                  item.length > 0 &&
                  item.length <= 128 &&
                  /^[a-zA-Z0-9_-]+$/.test(item)
              )
            )
          ).slice(0, 1000)
        : [];

      const alreadyLiked = curLikes.includes(safeLikerUid);
      let nextLikes: string[];
      let nextLiked: boolean;

      if (alreadyLiked) {
        nextLikes = curLikes.filter((uid) => uid !== safeLikerUid);
        nextLiked = false;
      } else {
        if (curLikes.length >= 1000) {
          throw new Error('Maximum likes limit reached for this post.');
        }
        nextLikes = [...curLikes, safeLikerUid];
        nextLiked = true;
      }

      tx.update(postRef, {
        likes: nextLikes,
        likesCount: nextLikes.length,
        updatedAt: serverTimestamp(),
      });

      result = {
        liked: nextLiked,
        likes: nextLikes,
        likesCount: nextLikes.length,
      };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, postPath);
  }
}

export async function deleteUserPostInFirestore(params: {
  postId: string;
  imageUrl?: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in to delete your post.');
  }
  const safePostId = sanitizeFirestoreId(params.postId, '');
  if (!safePostId) return;

  if (
    params.imageUrl &&
    params.imageUrl.includes('firebasestorage.googleapis.com')
  ) {
    try {
      const bucketAvailable = await checkFirebaseStorageBucketAvailable();
      if (bucketAvailable) {
        await deleteObject(storageRef(storage, params.imageUrl));
      }
    } catch {
      // Ignore if storage object was already removed
    }
  }

  const postPath = `userPosts/${safePostId}`;
  try {
    await deleteDoc(doc(db, 'userPosts', safePostId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, postPath);
  }
}

// ============================================================================
// SHAKE AND CHAT — Real-Time Anonymous & Secure Matchmaking + 1-to-1 Chat
// ============================================================================

const SHAKE_STALE_WINDOW_MS = 120_000;

const SHAKE_ALIAS_ADJECTIVES = [
  'Mystery',
  'Cosmic',
  'Velvet',
  'Neon',
  'Golden',
  'Midnight',
  'Electric',
  'Lunar',
  'Crystal',
  'Secret',
  'Radiant',
  'Sapphire',
];

const SHAKE_ALIAS_NOUNS = [
  'Star',
  'Phoenix',
  'Comet',
  'Falcon',
  'Vibe',
  'Echo',
  'Spark',
  'Nova',
  'Lotus',
  'Voyager',
  'Shadow',
  'Horizon',
];

export function buildAnonymousShakeAlias(uid: string): string {
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const abs = Math.abs(hash >>> 0);
  const adj = SHAKE_ALIAS_ADJECTIVES[abs % SHAKE_ALIAS_ADJECTIVES.length];
  const noun =
    SHAKE_ALIAS_NOUNS[Math.floor(abs / 13) % SHAKE_ALIAS_NOUNS.length];
  const code = 100 + (abs % 900);
  return `${adj} ${noun} #${code}`;
}

function parsePublicUserMap(
  raw: unknown,
  expectedUid: string
): User | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  const name =
    typeof u.name === 'string' && u.name.trim() ? u.name.trim() : 'Nugget User';
  const fallbackAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;
  const avatar =
    typeof u.avatar === 'string' && u.avatar.trim()
      ? u.avatar
      : fallbackAvatar;
  return {
    id: expectedUid,
    uid: expectedUid,
    numericId: typeof u.numericId === 'string' ? u.numericId : undefined,
    name,
    avatar,
    frontDP:
      typeof u.frontDP === 'string' && u.frontDP.trim() ? u.frontDP : avatar,
    level: typeof u.level === 'number' && Number.isFinite(u.level) ? u.level : 1,
    role:
      u.role === 'admin' || u.role === 'co-host' ? u.role : 'user',
    coins: typeof u.coins === 'number' && Number.isFinite(u.coins) ? u.coins : 0,
    equippedFrame:
      typeof u.equippedFrame === 'string' && u.equippedFrame
        ? u.equippedFrame
        : undefined,
    equippedBubble:
      typeof u.equippedBubble === 'string' && u.equippedBubble
        ? u.equippedBubble
        : undefined,
  };
}

function parseShakeSessionDoc(
  d: Record<string, unknown>,
  fallbackId: string
): ShakeSession | null {
  const id = typeof d.id === 'string' && d.id ? d.id : fallbackId;
  const userAId = typeof d.userAId === 'string' ? d.userAId : '';
  const userBId = typeof d.userBId === 'string' ? d.userBId : '';
  if (!id || !userAId || !userBId) return null;

  const participants: [string, string] =
    Array.isArray(d.participants) &&
    d.participants.length === 2 &&
    typeof d.participants[0] === 'string' &&
    typeof d.participants[1] === 'string'
      ? [d.participants[0], d.participants[1]]
      : [userAId, userBId];

  const aliasA =
    typeof d.aliasA === 'string' && d.aliasA.trim()
      ? d.aliasA
      : buildAnonymousShakeAlias(userAId);
  const aliasB =
    typeof d.aliasB === 'string' && d.aliasB.trim()
      ? d.aliasB
      : buildAnonymousShakeAlias(userBId);

  const status: 'active' | 'ended' =
    d.status === 'ended' ? 'ended' : 'active';
  const revealA = Boolean(d.revealA);
  const revealB = Boolean(d.revealB);

  const createdAtMs =
    typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
      ? d.createdAtMs
      : d.createdAt instanceof Timestamp
        ? d.createdAt.toMillis()
        : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;

  return {
    id,
    participants,
    userAId,
    userBId,
    aliasA,
    aliasB,
    status,
    revealA,
    revealB,
    revealedUserA: revealA
      ? parsePublicUserMap(d.revealedUserA, userAId)
      : null,
    revealedUserB: revealB
      ? parsePublicUserMap(d.revealedUserB, userBId)
      : null,
    createdAtMs,
    updatedAtMs,
  };
}

async function ensureFreshVerifiedAuthTokenForShake(): Promise<string> {
  const activeAuth = auth.currentUser;
  if (!activeAuth) {
    throw new Error('Please sign in to use Shake and Chat.');
  }
  const safeUid = sanitizeFirestoreId(activeAuth.uid, '');
  if (!safeUid) {
    throw new Error('Invalid authenticated session.');
  }
  try {
    const tokenRes = await activeAuth.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await activeAuth.getIdToken(true);
    }
  } catch {
    // Continue with current session token if offline
  }
  return safeUid;
}

export async function startOrJoinShakeMatchInFirestore(params: {
  currentUser: User;
  authUid: string;
}): Promise<
  | { mode: 'matched'; sessionId: string; myAlias: string }
  | { mode: 'searching'; myAlias: string }
> {
  const safeUid = await ensureFreshVerifiedAuthTokenForShake();
  const myAlias = buildAnonymousShakeAlias(safeUid).slice(0, 80);
  const nowMs = Date.now();

  // Step 1: Discover open seekers currently shaking in real time
  let candidatePeerUids: string[] = [];
  try {
    const q = query(
      collection(db, 'shakeQueue'),
      where('visibility', '==', 'public'),
      where('status', '==', 'searching'),
      limit(20)
    );
    const snap = await getDocs(q);
    candidatePeerUids = snap.docs
      .map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const updatedAtMs =
          typeof d.updatedAtMs === 'number' ? d.updatedAtMs : 0;
        return {
          uid: docSnap.id,
          updatedAtMs,
          status: typeof d.status === 'string' ? d.status : '',
        };
      })
      .filter(
        (entry) =>
          entry.uid &&
          entry.uid !== safeUid &&
          entry.status === 'searching' &&
          nowMs - entry.updatedAtMs < SHAKE_STALE_WINDOW_MS
      )
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .map((entry) => entry.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shakeQueue');
  }

  // Step 2: Try atomically matching with the freshest waiting seeker
  for (const peerUid of candidatePeerUids) {
    const safePeerUid = sanitizeFirestoreId(peerUid, '');
    if (!safePeerUid || safePeerUid === safeUid) continue;

    const peerRef = doc(db, 'shakeQueue', safePeerUid);
    const myRef = doc(db, 'shakeQueue', safeUid);
    const matchNowMs = Date.now();
    const sessionId = sanitizeFirestoreId(
      `shake_${matchNowMs}_${safeUid.slice(0, 10)}_${safePeerUid.slice(0, 8)}`,
      `shake_${matchNowMs}`
    );

    try {
      const matched = await runTransaction(db, async (tx) => {
        const peerSnap = await tx.get(peerRef);
        if (!peerSnap.exists()) return false;
        const peerData = peerSnap.data() as Record<string, unknown>;
        const peerUpdatedMs =
          typeof peerData.updatedAtMs === 'number' ? peerData.updatedAtMs : 0;
        if (
          peerData.status !== 'searching' ||
          matchNowMs - peerUpdatedMs >= SHAKE_STALE_WINDOW_MS
        ) {
          return false;
        }

        const mySnap = await tx.get(myRef);
        const peerAliasRaw =
          typeof peerData.alias === 'string' && peerData.alias.trim()
            ? peerData.alias.trim().slice(0, 80)
            : buildAnonymousShakeAlias(safePeerUid).slice(0, 80);

        const sortedPair = [safeUid, safePeerUid].sort() as [string, string];
        const [userAId, userBId] = sortedPair;
        const aliasA = userAId === safeUid ? myAlias : peerAliasRaw;
        const aliasB = userBId === safeUid ? myAlias : peerAliasRaw;

        const sessionRef = doc(db, 'shakeSessions', sessionId);
        tx.set(sessionRef, {
          id: sessionId,
          participants: [userAId, userBId],
          userAId,
          userBId,
          aliasA,
          aliasB,
          status: 'active',
          revealA: false,
          revealB: false,
          revealedUserA: null,
          revealedUserB: null,
          createdAtMs: matchNowMs,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.update(peerRef, {
          status: 'matched',
          matchedSessionId: sessionId,
          matchedByUid: safeUid,
          updatedAtMs: matchNowMs,
          updatedAt: serverTimestamp(),
        });

        if (mySnap.exists()) {
          tx.delete(myRef);
        }

        return true;
      });

      if (matched) {
        return { mode: 'matched', sessionId, myAlias };
      }
    } catch {
      // Another shaker claimed this peer concurrently; continue or enter queue
    }
  }

  // Step 3: No open seeker right now — place ourselves in /shakeQueue/{safeUid}
  const myQueueRef = doc(db, 'shakeQueue', safeUid);
  const myQueuePath = `shakeQueue/${safeUid}`;
  try {
    let preMatchedSessionId = '';
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(myQueueRef);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as Record<string, unknown>;
        // If someone literally just matched our previous searching entry, join it!
        if (
          existingData.status === 'matched' &&
          typeof existingData.matchedSessionId === 'string' &&
          existingData.matchedSessionId &&
          typeof existingData.updatedAtMs === 'number' &&
          Date.now() - existingData.updatedAtMs < 15_000
        ) {
          preMatchedSessionId = existingData.matchedSessionId;
          return;
        }
        tx.set(myQueueRef, {
          id: safeUid,
          uid: safeUid,
          alias: myAlias,
          status: 'searching',
          matchedSessionId: '',
          matchedByUid: '',
          visibility: 'public',
          updatedAtMs: Date.now(),
          createdAt: existingData.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(myQueueRef, {
          id: safeUid,
          uid: safeUid,
          alias: myAlias,
          status: 'searching',
          matchedSessionId: '',
          matchedByUid: '',
          visibility: 'public',
          updatedAtMs: Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    if (preMatchedSessionId) {
      return { mode: 'matched', sessionId: preMatchedSessionId, myAlias };
    }
    return { mode: 'searching', myAlias };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, myQueuePath);
  }
}

export async function refreshMyShakeQueueHeartbeatInFirestore(
  authUid: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || authUid, '');
  if (!safeUid) return;
  const myQueueRef = doc(db, 'shakeQueue', safeUid);
  const myQueuePath = `shakeQueue/${safeUid}`;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(myQueueRef);
      if (!snap.exists()) return;
      const d = snap.data() as Record<string, unknown>;
      if (d.status !== 'searching') return;
      tx.set(myQueueRef, {
        id: safeUid,
        uid: safeUid,
        alias:
          typeof d.alias === 'string' && d.alias.trim()
            ? d.alias
            : buildAnonymousShakeAlias(safeUid).slice(0, 80),
        status: 'searching',
        matchedSessionId: '',
        matchedByUid: '',
        visibility: 'public',
        updatedAtMs: Date.now(),
        createdAt: d.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, myQueuePath);
  }
}

export function subscribeToMyShakeQueueInFirestore(
  authUid: string,
  onMatched: (sessionId: string) => void
): () => void {
  const safeUid = sanitizeFirestoreId(auth.currentUser?.uid || authUid, '');
  if (!safeUid || !auth.currentUser) {
    return () => {};
  }
  const myQueueRef = doc(db, 'shakeQueue', safeUid);
  const myQueuePath = `shakeQueue/${safeUid}`;

  return onSnapshot(
    myQueueRef,
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data() as Record<string, unknown>;
      if (
        d.status === 'matched' &&
        typeof d.matchedSessionId === 'string' &&
        d.matchedSessionId.length > 0
      ) {
        onMatched(d.matchedSessionId);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, myQueuePath);
    }
  );
}

export async function leaveShakeQueueInFirestore(
  authUid: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeUid = sanitizeFirestoreId(auth.currentUser.uid || authUid, '');
  if (!safeUid) return;
  const myQueueRef = doc(db, 'shakeQueue', safeUid);
  const myQueuePath = `shakeQueue/${safeUid}`;

  try {
    const snap = await getDoc(myQueueRef);
    if (snap.exists()) {
      await deleteDoc(myQueueRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, myQueuePath);
  }
}

export function subscribeToShakeSessionInFirestore(
  sessionId: string,
  onUpdate: (session: ShakeSession | null) => void
): () => void {
  const safeSessionId = sanitizeFirestoreId(sessionId, '');
  if (!safeSessionId || !auth.currentUser) {
    onUpdate(null);
    return () => {};
  }
  const sessionRef = doc(db, 'shakeSessions', safeSessionId);
  const sessionPath = `shakeSessions/${safeSessionId}`;

  return onSnapshot(
    sessionRef,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const parsed = parseShakeSessionDoc(
        snap.data() as Record<string, unknown>,
        safeSessionId
      );
      onUpdate(parsed);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, sessionPath);
    }
  );
}

export function subscribeToShakeMessagesInFirestore(
  sessionId: string,
  participantUid: string,
  onUpdate: (messages: ShakeMessage[]) => void
): () => void {
  const safeSessionId = sanitizeFirestoreId(sessionId, '');
  const safeUid = sanitizeFirestoreId(
    auth.currentUser?.uid || participantUid,
    ''
  );
  if (!safeSessionId || !safeUid || !auth.currentUser) {
    onUpdate([]);
    return () => {};
  }
  const messagesPath = `shakeSessions/${safeSessionId}/messages`;
  const q = query(
    collection(db, 'shakeSessions', safeSessionId, 'messages'),
    where('sessionId', '==', safeSessionId),
    where('participants', 'array-contains', safeUid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: ShakeMessage[] = [];
      for (const docSnap of snap.docs) {
        const d = docSnap.data() as Record<string, unknown>;
        const id = typeof d.id === 'string' && d.id ? d.id : docSnap.id;
        const senderId = typeof d.senderId === 'string' ? d.senderId : '';
        const senderAlias =
          typeof d.senderAlias === 'string' && d.senderAlias
            ? d.senderAlias
            : buildAnonymousShakeAlias(senderId || 'anon');
        const text = typeof d.text === 'string' ? d.text : '';
        if (!id || !senderId || !text) continue;
        const participants: [string, string] =
          Array.isArray(d.participants) &&
          d.participants.length === 2 &&
          typeof d.participants[0] === 'string' &&
          typeof d.participants[1] === 'string'
            ? [d.participants[0], d.participants[1]]
            : [safeUid, safeUid];
        const createdAtMs =
          typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
            ? d.createdAtMs
            : d.createdAt instanceof Timestamp
              ? d.createdAt.toMillis()
              : Date.now();
        items.push({
          id,
          sessionId: safeSessionId,
          participants,
          senderId,
          senderAlias,
          text,
          createdAtMs,
        });
      }
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, messagesPath);
    }
  );
}

export async function sendShakeMessageInFirestore(params: {
  sessionId: string;
  participants: [string, string];
  senderUid: string;
  senderAlias: string;
  text: string;
}): Promise<void> {
  const safeSenderUid = await ensureFreshVerifiedAuthTokenForShake();
  const safeSessionId = sanitizeFirestoreId(params.sessionId, '');
  if (!safeSessionId) return;

  const trimmed = truncateUnicodeSafe(params.text.trim(), 900, 2700).trim();
  if (!trimmed) return;

  const nowMs = Date.now();
  const msgId = sanitizeFirestoreId(
    `smsg_${nowMs}_${safeSenderUid.slice(0, 10)}`,
    `smsg_${nowMs}`
  );
  const msgPath = `shakeSessions/${safeSessionId}/messages/${msgId}`;
  const safeAlias =
    (params.senderAlias || buildAnonymousShakeAlias(safeSenderUid))
      .trim()
      .slice(0, 80) || 'Anonymous';

  try {
    await setDoc(doc(db, 'shakeSessions', safeSessionId, 'messages', msgId), {
      id: msgId,
      sessionId: safeSessionId,
      participants: [params.participants[0], params.participants[1]],
      senderId: safeSenderUid,
      senderAlias: safeAlias,
      text: trimmed.slice(0, 1000),
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgPath);
  }
}

export async function revealIdentityInShakeSessionFirestore(params: {
  session: ShakeSession;
  currentUser: User;
  authUid: string;
}): Promise<void> {
  const safeUid = await ensureFreshVerifiedAuthTokenForShake();
  const safeSessionId = sanitizeFirestoreId(params.session.id, '');
  if (!safeSessionId || params.session.status !== 'active') return;

  const sessionRef = doc(db, 'shakeSessions', safeSessionId);
  const sessionPath = `shakeSessions/${safeSessionId}`;

  try {
    if (safeUid === params.session.userAId) {
      if (params.session.revealA) return;
      const pubUser = toPublicRoomUser(params.currentUser, safeUid);
      await updateDoc(sessionRef, {
        revealA: true,
        revealedUserA: pubUser,
        updatedAt: serverTimestamp(),
      });
    } else if (safeUid === params.session.userBId) {
      if (params.session.revealB) return;
      const pubUser = toPublicRoomUser(params.currentUser, safeUid);
      await updateDoc(sessionRef, {
        revealB: true,
        revealedUserB: pubUser,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, sessionPath);
  }
}

export async function endShakeSessionInFirestore(
  sessionId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeSessionId = sanitizeFirestoreId(sessionId, '');
  if (!safeSessionId) return;
  const sessionRef = doc(db, 'shakeSessions', safeSessionId);
  const sessionPath = `shakeSessions/${safeSessionId}`;

  try {
    const snap = await getDoc(sessionRef);
    if (!snap.exists()) return;
    const d = snap.data() as Record<string, unknown>;
    if (d.status !== 'active') return;
    await updateDoc(sessionRef, {
      status: 'ended',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, sessionPath);
  }
}

// ============================================================================
// USER POST COMMENTS — Real-Time Public Comments per Profile Post
// ============================================================================

function parseUserPostCommentDoc(
  d: Record<string, unknown>,
  fallbackId: string,
  expectedPostId: string
): UserPostComment | null {
  const id = typeof d.id === 'string' && d.id ? d.id : fallbackId;
  const authorUid = typeof d.authorUid === 'string' ? d.authorUid : '';
  const text = typeof d.text === 'string' ? d.text.slice(0, 500) : '';
  if (!id || !authorUid || !text.trim()) return null;

  const authorUser =
    parsePublicUserMap(d.authorUser, authorUid) || {
      id: authorUid,
      uid: authorUid,
      name: 'Nugget User',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=User',
      level: 1,
      role: 'user' as const,
      coins: 0,
    };

  const createdAtMs =
    typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
      ? d.createdAtMs
      : d.createdAt instanceof Timestamp
        ? d.createdAt.toMillis()
        : Date.now();

  return {
    id,
    postId: expectedPostId,
    authorUid,
    authorUser,
    text,
    createdAtMs,
  };
}

export function subscribeToPostCommentsInFirestore(
  postId: string,
  onUpdate: (comments: UserPostComment[]) => void
): () => void {
  const safePostId = sanitizeFirestoreId(postId, '');
  if (!safePostId || !auth.currentUser) {
    onUpdate([]);
    return () => {};
  }

  const commentsPath = `userPosts/${safePostId}/comments`;
  const q = query(
    collection(db, 'userPosts', safePostId, 'comments'),
    where('postId', '==', safePostId),
    where('visibility', '==', 'public'),
    limit(200)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: UserPostComment[] = [];
      for (const docSnap of snap.docs) {
        const parsed = parseUserPostCommentDoc(
          docSnap.data() as Record<string, unknown>,
          docSnap.id,
          safePostId
        );
        if (parsed) {
          items.push(parsed);
        }
      }
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, commentsPath);
    }
  );
}

export async function addCommentToUserPostInFirestore(params: {
  postId: string;
  authorUser: User;
  authUid: string;
  text: string;
}): Promise<UserPostComment> {
  const activeAuth = auth.currentUser;
  if (!activeAuth) {
    throw new Error('Please sign in to comment on posts.');
  }
  const safeUid = sanitizeFirestoreId(activeAuth.uid || params.authUid, '');
  const safePostId = sanitizeFirestoreId(params.postId, '');
  if (!safeUid || !safePostId) {
    throw new Error('Invalid post or user session.');
  }

  try {
    const tokenRes = await activeAuth.getIdTokenResult();
    if (!hasVerifiedOrGoogleProviderToken(tokenRes)) {
      await activeAuth.getIdToken(true);
    }
  } catch {
    // Proceed with current session token if offline
  }

  const safeText = truncateUnicodeSafe(params.text.trim(), 480, 1400).trim();
  if (!safeText) {
    throw new Error('Comment cannot be empty.');
  }

  const nowMs = Date.now();
  const safeCommentId = sanitizeFirestoreId(
    `cmt_${nowMs}_${safeUid.slice(0, 12)}`,
    `cmt_${nowMs}`
  );
  const pubAuthor = toPublicRoomUser(params.authorUser, safeUid);
  const commentPath = `userPosts/${safePostId}/comments/${safeCommentId}`;

  try {
    await setDoc(
      doc(db, 'userPosts', safePostId, 'comments', safeCommentId),
      {
        id: safeCommentId,
        postId: safePostId,
        visibility: 'public',
        authorUid: safeUid,
        authorUser: pubAuthor,
        text: safeText.slice(0, 500),
        createdAtMs: nowMs,
        createdAt: serverTimestamp(),
      }
    );

    return {
      id: safeCommentId,
      postId: safePostId,
      authorUid: safeUid,
      authorUser: {
        ...params.authorUser,
        id: safeUid,
        uid: safeUid,
        name: pubAuthor.name,
        avatar: pubAuthor.avatar,
        equippedFrame: pubAuthor.equippedFrame || undefined,
        equippedBubble: pubAuthor.equippedBubble || undefined,
      },
      text: safeText.slice(0, 500),
      createdAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, commentPath);
  }
}

export async function deleteCommentFromUserPostInFirestore(params: {
  postId: string;
  commentId: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in to delete comments.');
  }
  const safePostId = sanitizeFirestoreId(params.postId, '');
  const safeCommentId = sanitizeFirestoreId(params.commentId, '');
  if (!safePostId || !safeCommentId) return;

  const commentRef = doc(
    db,
    'userPosts',
    safePostId,
    'comments',
    safeCommentId
  );
  const commentPath = `userPosts/${safePostId}/comments/${safeCommentId}`;

  try {
    const snap = await getDoc(commentRef);
    if (snap.exists()) {
      await deleteDoc(commentRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, commentPath);
  }
}

export function normalizeRoomCoHostDoc(
  raw: Record<string, unknown>,
  docId?: string
): RoomCoHost | null {
  const uid =
    typeof raw.uid === 'string' && raw.uid.trim()
      ? raw.uid.trim()
      : typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : docId || '';
  const roomId = typeof raw.roomId === 'string' ? raw.roomId.trim() : '';
  if (!uid || !roomId || isMockSeedUserId(uid)) return null;
  const rawUser =
    raw.user && typeof raw.user === 'object'
      ? (raw.user as Record<string, unknown>)
      : {};
  const userName =
    typeof rawUser.displayName === 'string' && rawUser.displayName.trim()
      ? rawUser.displayName.trim()
      : typeof rawUser.name === 'string' && rawUser.name.trim()
        ? rawUser.name.trim()
        : 'Member';
  const avatar =
    typeof rawUser.avatar === 'string' && rawUser.avatar.trim()
      ? rawUser.avatar.trim()
      : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userName)}`;
  const createdAtMs =
    typeof raw.createdAtMs === 'number' && Number.isFinite(raw.createdAtMs)
      ? raw.createdAtMs
      : Date.now();
  return {
    id: uid,
    roomId,
    uid,
    addedByUid:
      typeof raw.addedByUid === 'string' ? raw.addedByUid.trim() : '',
    user: {
      id: uid,
      uid,
      numericId:
        typeof rawUser.numericId === 'string' && rawUser.numericId
          ? rawUser.numericId
          : computeDeterministicNumericId(uid),
      name: userName,
      displayName: userName,
      avatar,
      frontDP:
        typeof rawUser.frontDP === 'string' && rawUser.frontDP
          ? rawUser.frontDP
          : avatar,
      level: typeof rawUser.level === 'number' ? rawUser.level : 1,
      role: 'co-host',
      coins: typeof rawUser.coins === 'number' ? rawUser.coins : 0,
      equippedFrame:
        typeof rawUser.equippedFrame === 'string'
          ? rawUser.equippedFrame
          : undefined,
      equippedBubble:
        typeof rawUser.equippedBubble === 'string'
          ? rawUser.equippedBubble
          : undefined,
    },
    createdAtMs,
    updatedAtMs:
      raw.updatedAt instanceof Timestamp
        ? raw.updatedAt.toMillis()
        : createdAtMs,
  };
}

export function normalizeRoomUserReportDoc(
  raw: Record<string, unknown>,
  docId?: string
): RoomUserReport | null {
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : docId || '';
  const roomId = typeof raw.roomId === 'string' ? raw.roomId.trim() : '';
  const targetUid =
    typeof raw.targetUid === 'string' ? raw.targetUid.trim() : '';
  const reporterUid =
    typeof raw.reporterUid === 'string' ? raw.reporterUid.trim() : '';
  if (!id || !roomId || !targetUid || !reporterUid || isMockSeedUserId(targetUid)) {
    return null;
  }
  const rawUser =
    raw.targetUser && typeof raw.targetUser === 'object'
      ? (raw.targetUser as Record<string, unknown>)
      : {};
  const userName =
    typeof rawUser.displayName === 'string' && rawUser.displayName.trim()
      ? rawUser.displayName.trim()
      : typeof rawUser.name === 'string' && rawUser.name.trim()
        ? rawUser.name.trim()
        : 'Member';
  const avatar =
    typeof rawUser.avatar === 'string' && rawUser.avatar.trim()
      ? rawUser.avatar.trim()
      : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userName)}`;
  const createdAtMs =
    typeof raw.createdAtMs === 'number' && Number.isFinite(raw.createdAtMs)
      ? raw.createdAtMs
      : Date.now();
  return {
    id,
    roomId,
    targetUid,
    reporterUid,
    reporterName:
      typeof raw.reporterName === 'string' && raw.reporterName.trim()
        ? raw.reporterName.trim()
        : 'Member',
    reason:
      typeof raw.reason === 'string' && raw.reason.trim()
        ? raw.reason.trim()
        : 'Reported in room',
    targetUser: {
      id: targetUid,
      uid: targetUid,
      numericId:
        typeof rawUser.numericId === 'string' && rawUser.numericId
          ? rawUser.numericId
          : computeDeterministicNumericId(targetUid),
      name: userName,
      displayName: userName,
      avatar,
      frontDP:
        typeof rawUser.frontDP === 'string' && rawUser.frontDP
          ? rawUser.frontDP
          : avatar,
      level: typeof rawUser.level === 'number' ? rawUser.level : 1,
      role: (rawUser.role as User['role']) || 'user',
      coins: typeof rawUser.coins === 'number' ? rawUser.coins : 0,
      equippedFrame:
        typeof rawUser.equippedFrame === 'string'
          ? rawUser.equippedFrame
          : undefined,
      equippedBubble:
        typeof rawUser.equippedBubble === 'string'
          ? rawUser.equippedBubble
          : undefined,
    },
    createdAtMs,
    updatedAtMs:
      raw.updatedAt instanceof Timestamp
        ? raw.updatedAt.toMillis()
        : createdAtMs,
  };
}

export function normalizeRoomBlockedUserDoc(
  raw: Record<string, unknown>,
  docId?: string
): RoomBlockedUser | null {
  const uid =
    typeof raw.uid === 'string' && raw.uid.trim()
      ? raw.uid.trim()
      : typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : docId || '';
  const roomId = typeof raw.roomId === 'string' ? raw.roomId.trim() : '';
  if (!uid || !roomId || isMockSeedUserId(uid)) return null;
  const rawUser =
    raw.user && typeof raw.user === 'object'
      ? (raw.user as Record<string, unknown>)
      : {};
  const userName =
    typeof rawUser.displayName === 'string' && rawUser.displayName.trim()
      ? rawUser.displayName.trim()
      : typeof rawUser.name === 'string' && rawUser.name.trim()
        ? rawUser.name.trim()
        : 'Member';
  const avatar =
    typeof rawUser.avatar === 'string' && rawUser.avatar.trim()
      ? rawUser.avatar.trim()
      : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userName)}`;
  const createdAtMs =
    typeof raw.createdAtMs === 'number' && Number.isFinite(raw.createdAtMs)
      ? raw.createdAtMs
      : Date.now();
  return {
    id: uid,
    roomId,
    uid,
    blockedByUid:
      typeof raw.blockedByUid === 'string' ? raw.blockedByUid.trim() : '',
    blockedByName:
      typeof raw.blockedByName === 'string' && raw.blockedByName.trim()
        ? raw.blockedByName.trim()
        : 'Admin',
    reason:
      typeof raw.reason === 'string' && raw.reason.trim()
        ? raw.reason.trim()
        : 'Blocked by room moderator',
    user: {
      id: uid,
      uid,
      numericId:
        typeof rawUser.numericId === 'string' && rawUser.numericId
          ? rawUser.numericId
          : computeDeterministicNumericId(uid),
      name: userName,
      displayName: userName,
      avatar,
      frontDP:
        typeof rawUser.frontDP === 'string' && rawUser.frontDP
          ? rawUser.frontDP
          : avatar,
      level: typeof rawUser.level === 'number' ? rawUser.level : 1,
      role: (rawUser.role as User['role']) || 'user',
      coins: typeof rawUser.coins === 'number' ? rawUser.coins : 0,
      equippedFrame:
        typeof rawUser.equippedFrame === 'string'
          ? rawUser.equippedFrame
          : undefined,
      equippedBubble:
        typeof rawUser.equippedBubble === 'string'
          ? rawUser.equippedBubble
          : undefined,
    },
    createdAtMs,
    updatedAtMs:
      raw.updatedAt instanceof Timestamp
        ? raw.updatedAt.toMillis()
        : createdAtMs,
  };
}

export async function assignUserToSeatInFirestore(params: {
  roomId: string;
  targetUser: User;
  adminAuthUid: string;
  preferredSeatNumber?: number;
}): Promise<number | null> {
  const { roomId, targetUser, adminAuthUid, preferredSeatNumber } = params;
  if (!auth.currentUser || auth.currentUser.uid !== adminAuthUid) return null;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(targetUser.uid || targetUser.id, '');
  if (!safeTargetUid || isMockSeedUserId(safeTargetUid)) return null;

  const slotMap = new Map<number, HydratedRoomSeat>();
  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const parsed = normalizeSeatSubcollectionDoc(
        sDoc.data() as Record<string, unknown>
      );
      if (parsed) {
        slotMap.set(parsed.id, parsed);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `rooms/${safeRoomId}/seats`);
  }

  const nowMs = Date.now();
  const isSlotTakenByOtherActiveUser = (seatNum: number): boolean => {
    const slot = slotMap.get(seatNum);
    if (!slot) return false;
    if (slot.isLocked) return true;
    if (slot.status !== 'occupied' || !slot.userId) return false;
    if (slot.userId === safeTargetUid) return false;
    if (isMockSeedUserId(slot.userId)) return false;
    if (slot.updatedAtMs && nowMs - slot.updatedAtMs > LIVE_ROOM_STALE_MS) {
      return false;
    }
    return true;
  };

  let existingUserSeat: number | null = null;
  for (const [seatNum, slot] of slotMap.entries()) {
    if (slot.status === 'occupied' && slot.userId === safeTargetUid) {
      existingUserSeat = seatNum;
      break;
    }
  }

  let assignedSeat: number | null = null;
  if (
    typeof preferredSeatNumber === 'number' &&
    preferredSeatNumber >= 2 &&
    preferredSeatNumber <= 8 &&
    !isSlotTakenByOtherActiveUser(preferredSeatNumber)
  ) {
    assignedSeat = preferredSeatNumber;
  } else {
    for (const candidateSeat of [2, 3, 4, 5, 6, 7, 8]) {
      if (!isSlotTakenByOtherActiveUser(candidateSeat)) {
        assignedSeat = candidateSeat;
        break;
      }
    }
  }

  if (assignedSeat === null) {
    return null;
  }

  if (existingUserSeat !== null && existingUserSeat !== assignedSeat) {
    await writeRoomSeatSlotInFirestore({
      roomId: safeRoomId,
      seatNumber: existingUserSeat,
      status: 'empty',
      pubUser: null,
      isSpeaking: false,
      isMuted: false,
      isLocked: false,
    });
    slotMap.delete(existingUserSeat);
  }

  const pubTarget = toPublicRoomUser(targetUser, safeTargetUid);
  await writeRoomSeatSlotInFirestore({
    roomId: safeRoomId,
    seatNumber: assignedSeat,
    status: 'occupied',
    pubUser: pubTarget,
    isSpeaking: false,
    isMuted: true,
    isLocked: false,
  });

  const finalSeat = assignedSeat;
  await syncParentRoomSummaryBestEffort(safeRoomId, adminAuthUid, (rawSeats) => {
    const next = [...rawSeats];
    for (let i = 0; i < 8; i++) {
      const seatNum = i + 1;
      if (seatNum === finalSeat) continue;
      const cur = next[i] as Record<string, unknown> | undefined;
      const liveSlot = slotMap.get(seatNum);
      const liveSlotFreshOccupied = Boolean(
        liveSlot &&
          liveSlot.status === 'occupied' &&
          liveSlot.userId &&
          liveSlot.userId !== pubTarget.id &&
          !isMockSeedUserId(liveSlot.userId) &&
          (seatNum === 1 ||
            (liveSlot.updatedAtMs && nowMs - liveSlot.updatedAtMs <= LIVE_ROOM_STALE_MS))
      );
      if (
        (cur && cur.userId === pubTarget.id) ||
        (!liveSlotFreshOccupied && cur && cur.status === 'occupied')
      ) {
        next[i] = {
          id: seatNum,
          status: 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(liveSlot?.isLocked ?? cur?.isLocked),
        };
      }
    }
    next[finalSeat - 1] = {
      id: finalSeat,
      status: 'occupied',
      userId: pubTarget.id,
      numericId: pubTarget.numericId,
      user: pubTarget,
      isSpeaking: false,
      isMuted: true,
      isLocked: false,
    };
    return next;
  }, { allowModeratorOfflineSync: true });

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeTargetUid));
  } catch {
    // Non-fatal if user had no pending seat request
  }

  return finalSeat;
}

export async function removeUserFromSeatInFirestore(params: {
  roomId: string;
  targetUid: string;
  moderatorAuthUid: string;
}): Promise<number | null> {
  const { roomId, targetUid, moderatorAuthUid } = params;
  if (!auth.currentUser || auth.currentUser.uid !== moderatorAuthUid) return null;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(targetUid, '');
  if (!safeTargetUid) return null;

  let clearedSeatNum: number | null = null;
  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const parsed = normalizeSeatSubcollectionDoc(
        sDoc.data() as Record<string, unknown>
      );
      if (parsed && parsed.status === 'occupied' && parsed.userId === safeTargetUid) {
        if (parsed.id === 1) continue;
        clearedSeatNum = parsed.id;
        await writeRoomSeatSlotInFirestore({
          roomId: safeRoomId,
          seatNumber: parsed.id,
          status: 'empty',
          pubUser: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(parsed.isLocked),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `rooms/${safeRoomId}/seats`);
  }

  await syncParentRoomSummaryBestEffort(safeRoomId, moderatorAuthUid, (rawSeats) => {
    let changed = false;
    const next = rawSeats.map((s, idx) => {
      const seatNum = idx + 1;
      const cur = s as Record<string, unknown> | undefined;
      if (seatNum >= 2 && cur && cur.userId === safeTargetUid) {
        changed = true;
        return {
          id: seatNum,
          status: 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: Boolean(cur.isLocked),
        };
      }
      return s;
    });
    return changed ? next : null;
  });

  return clearedSeatNum;
}

export async function muteUserSeatByModeratorInFirestore(params: {
  roomId: string;
  targetUid: string;
  moderatorAuthUid: string;
  muted: boolean;
}): Promise<number | null> {
  const { roomId, targetUid, moderatorAuthUid, muted } = params;
  if (!auth.currentUser || auth.currentUser.uid !== moderatorAuthUid) return null;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(targetUid, '');
  if (!safeTargetUid) return null;

  let affectedSeatNum: number | null = null;
  try {
    const seatsSnap = await getDocs(
      query(
        collection(db, 'rooms', safeRoomId, 'seats'),
        where('roomId', '==', safeRoomId),
        where('visibility', '==', 'public')
      )
    );
    for (const sDoc of seatsSnap.docs) {
      const parsed = normalizeSeatSubcollectionDoc(
        sDoc.data() as Record<string, unknown>
      );
      if (
        parsed &&
        parsed.status === 'occupied' &&
        parsed.userId === safeTargetUid &&
        parsed.id >= 2 &&
        parsed.id <= 8
      ) {
        affectedSeatNum = parsed.id;
        const pubOccupant = parsed.user
          ? toPublicRoomUser(parsed.user, safeTargetUid)
          : toPublicRoomUser(
              {
                id: safeTargetUid,
                name: 'Member',
                avatar: '',
                level: 1,
                role: 'user',
                coins: 0,
              },
              safeTargetUid
            );
        await writeRoomSeatSlotInFirestore({
          roomId: safeRoomId,
          seatNumber: parsed.id,
          status: 'occupied',
          pubUser: pubOccupant,
          isSpeaking: !muted,
          isMuted: muted,
          isLocked: Boolean(parsed.isLocked),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `rooms/${safeRoomId}/seats`);
  }

  await syncParentRoomSummaryBestEffort(safeRoomId, moderatorAuthUid, (rawSeats) => {
    let changed = false;
    const next = rawSeats.map((s, idx) => {
      const seatNum = idx + 1;
      const cur = s as Record<string, unknown> | undefined;
      if (seatNum >= 2 && cur && cur.status === 'occupied' && cur.userId === safeTargetUid) {
        changed = true;
        return {
          ...cur,
          isMuted: muted,
          isSpeaking: !muted,
        };
      }
      return s;
    });
    return changed ? next : null;
  });

  return affectedSeatNum;
}

export async function addRoomCoHostInFirestore(params: {
  roomId: string;
  targetUser: User;
  adminAuthUid: string;
}): Promise<void> {
  const { roomId, targetUser, adminAuthUid } = params;
  if (!auth.currentUser || auth.currentUser.uid !== adminAuthUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(targetUser.uid || targetUser.id, '');
  if (!safeTargetUid || isMockSeedUserId(safeTargetUid)) return;
  const pubTarget = toPublicRoomUser(targetUser, safeTargetUid);
  const coHostPath = `rooms/${safeRoomId}/coHosts/${safeTargetUid}`;
  try {
    await setDoc(doc(db, 'rooms', safeRoomId, 'coHosts', safeTargetUid), {
      id: safeTargetUid,
      roomId: safeRoomId,
      visibility: 'public',
      uid: safeTargetUid,
      addedByUid: adminAuthUid,
      user: { ...pubTarget, role: 'co-host' },
      createdAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, coHostPath);
  }
}

export async function removeRoomCoHostInFirestore(params: {
  roomId: string;
  targetUid: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(params.roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(params.targetUid, '');
  if (!safeTargetUid) return;
  const coHostPath = `rooms/${safeRoomId}/coHosts/${safeTargetUid}`;
  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'coHosts', safeTargetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, coHostPath);
  }
}

export async function reportUserInRoomInFirestore(params: {
  roomId: string;
  targetUser: User;
  reporterUser: User;
  reporterAuthUid: string;
  reason?: string;
}): Promise<void> {
  const { roomId, targetUser, reporterUser, reporterAuthUid, reason } = params;
  if (!auth.currentUser || auth.currentUser.uid !== reporterAuthUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(targetUser.uid || targetUser.id, '');
  if (!safeTargetUid || safeTargetUid === reporterAuthUid || isMockSeedUserId(safeTargetUid)) {
    return;
  }
  const reportId = sanitizeFirestoreId(`rep_${reporterAuthUid}_${safeTargetUid}`, '');
  if (!reportId) return;
  const pubTarget = toPublicRoomUser(targetUser, safeTargetUid);
  const safeReason =
    (reason || 'Reported by room member').trim().slice(0, 280) ||
    'Reported by room member';
  const safeReporterName =
    (reporterUser.name || 'Member').trim().slice(0, 180) || 'Member';
  const reportPath = `rooms/${safeRoomId}/reports/${reportId}`;
  try {
    await setDoc(doc(db, 'rooms', safeRoomId, 'reports', reportId), {
      id: reportId,
      roomId: safeRoomId,
      visibility: 'public',
      targetUid: safeTargetUid,
      reporterUid: reporterAuthUid,
      reporterName: safeReporterName,
      reason: safeReason,
      targetUser: pubTarget,
      createdAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reportPath);
  }
}

export async function dismissRoomReportInFirestore(params: {
  roomId: string;
  reportId: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(params.roomId, 'room-101');
  const safeReportId = sanitizeFirestoreId(params.reportId, '');
  if (!safeReportId) return;
  const reportPath = `rooms/${safeRoomId}/reports/${safeReportId}`;
  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'reports', safeReportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, reportPath);
  }
}

export async function blockUserInRoomInFirestore(params: {
  roomId: string;
  targetUser: User;
  moderatorUser: User;
  moderatorAuthUid: string;
  reason?: string;
}): Promise<void> {
  const { roomId, targetUser, moderatorUser, moderatorAuthUid, reason } = params;
  if (!auth.currentUser || auth.currentUser.uid !== moderatorAuthUid) return;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(targetUser.uid || targetUser.id, '');
  if (!safeTargetUid || safeTargetUid === moderatorAuthUid || isMockSeedUserId(safeTargetUid)) {
    return;
  }

  const pubTarget = toPublicRoomUser(targetUser, safeTargetUid);
  const safeReason =
    (reason || 'Blocked by room moderator').trim().slice(0, 280) ||
    'Blocked by room moderator';
  const safeModeratorName =
    (moderatorUser.name || 'Admin').trim().slice(0, 180) || 'Admin';
  const blockedPath = `rooms/${safeRoomId}/blockedUsers/${safeTargetUid}`;

  try {
    await setDoc(doc(db, 'rooms', safeRoomId, 'blockedUsers', safeTargetUid), {
      id: safeTargetUid,
      roomId: safeRoomId,
      visibility: 'public',
      uid: safeTargetUid,
      blockedByUid: moderatorAuthUid,
      blockedByName: safeModeratorName,
      reason: safeReason,
      user: pubTarget,
      createdAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, blockedPath);
  }

  try {
    await removeUserFromSeatInFirestore({
      roomId: safeRoomId,
      targetUid: safeTargetUid,
      moderatorAuthUid,
    });
  } catch {
    // Non-fatal if target was not seated
  }

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'seatRequests', safeTargetUid));
  } catch {
    // Ignore if no seat request existed
  }

  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'presence', safeTargetUid));
  } catch {
    // Ignore if presence record already gone
  }
}

export async function unblockUserInRoomInFirestore(params: {
  roomId: string;
  targetUid: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeRoomId = sanitizeFirestoreId(params.roomId, 'room-101');
  const safeTargetUid = sanitizeFirestoreId(params.targetUid, '');
  if (!safeTargetUid) return;
  const blockedPath = `rooms/${safeRoomId}/blockedUsers/${safeTargetUid}`;
  try {
    await deleteDoc(doc(db, 'rooms', safeRoomId, 'blockedUsers', safeTargetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, blockedPath);
  }
}

export async function checkIsUserBlockedInRoomInFirestore(
  roomId: string,
  uid: string
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
  const safeUid = sanitizeFirestoreId(uid, '');
  if (!safeUid) return false;
  const blockedRef = doc(db, 'rooms', safeRoomId, 'blockedUsers', safeUid);
  try {
    const snap = await getDocFromServer(blockedRef);
    return snap.exists();
  } catch {
    try {
      const cached = await getDoc(blockedRef);
      return cached.exists();
    } catch {
      return false;
    }
  }
}

export const OWNER_PRIMARY_UID = 'Clk11cT9GfYHFpJflA7adElb1k23';

function parseCoinPurchaseRequestDoc(
  raw: Record<string, unknown>,
  docId: string
): CoinPurchaseRequest | null {
  if (!raw || typeof raw !== 'object') return null;
  const userId = typeof raw.userId === 'string' ? raw.userId.trim() : '';
  const coins = typeof raw.coins === 'number' ? raw.coins : Number(raw.coins || 0);
  if (!userId || !Number.isFinite(coins) || coins <= 0) return null;
  const rawStatus = typeof raw.status === 'string' ? raw.status.toUpperCase() : 'PENDING';
  const status: CoinPurchaseStatus =
    rawStatus === 'APPROVED' || rawStatus === 'REJECTED' ? rawStatus : 'PENDING';
  const createdAtMs =
    typeof raw.createdAtMs === 'number' && Number.isFinite(raw.createdAtMs)
      ? raw.createdAtMs
      : Date.now();
  const updatedAtMs =
    typeof raw.updatedAtMs === 'number' && Number.isFinite(raw.updatedAtMs)
      ? raw.updatedAtMs
      : createdAtMs;

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : docId,
    userId,
    numericId:
      typeof raw.numericId === 'string' && raw.numericId.trim()
        ? raw.numericId.trim()
        : '000000',
    userName:
      typeof raw.userName === 'string' && raw.userName.trim()
        ? raw.userName.trim()
        : 'User',
    userAvatar:
      typeof raw.userAvatar === 'string' && raw.userAvatar.trim()
        ? raw.userAvatar.trim()
        : '/default-avatar.png',
    coins: Math.round(coins),
    priceLabel:
      typeof raw.priceLabel === 'string' && raw.priceLabel.trim()
        ? raw.priceLabel.trim()
        : '₹0',
    paymentId:
      typeof raw.paymentId === 'string' && raw.paymentId.trim()
        ? raw.paymentId.trim()
        : `pay_${docId.slice(-6)}`,
    status,
    rejectionReason:
      typeof raw.rejectionReason === 'string' && raw.rejectionReason.trim()
        ? raw.rejectionReason.trim()
        : null,
    reviewedByUid:
      typeof raw.reviewedByUid === 'string' && raw.reviewedByUid.trim()
        ? raw.reviewedByUid.trim()
        : null,
    createdAtMs,
    updatedAtMs,
  };
}

export async function createCoinPurchaseRequestInFirestore(params: {
  buyerUser: User;
  authUid: string;
  coins: number;
  priceLabel: string;
  paymentId: string;
}): Promise<CoinPurchaseRequest> {
  const { buyerUser, authUid, coins, priceLabel, paymentId } = params;
  if (!auth.currentUser || auth.currentUser.uid !== authUid) {
    throw new Error('Authentication required to submit coin purchase request.');
  }

  const safeUid = sanitizeFirestoreId(authUid, '');
  if (!safeUid) {
    throw new Error('Invalid buyer identity.');
  }

  const pubUser = toPublicRoomUser(buyerUser, safeUid);
  const safeCoins = Math.max(1, Math.min(1000000, Math.round(coins)));
  const safePriceLabel =
    (priceLabel || '₹0').trim().slice(0, 32) || '₹0';
  const safePaymentId =
    (paymentId || `pay_${Date.now().toString(36)}`).trim().slice(0, 80) ||
    `pay_${Date.now().toString(36)}`;
  const nowMs = Date.now();
  const reqId = sanitizeFirestoreId(
    `coinreq-${nowMs}-${safeUid.slice(0, 8)}`,
    `coinreq-${nowMs}`
  );
  const reqPath = `coinRequests/${reqId}`;

  const docPayload = {
    id: reqId,
    userId: safeUid,
    numericId: pubUser.numericId.slice(0, 32),
    userName: pubUser.name.slice(0, 120),
    userAvatar: (pubUser.avatar || '/default-avatar.png').slice(0, 2048),
    coins: safeCoins,
    priceLabel: safePriceLabel,
    paymentId: safePaymentId,
    status: 'PENDING' as const,
    rejectionReason: null,
    reviewedByUid: null,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'coinRequests', reqId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, reqPath);
  }

  return {
    id: reqId,
    userId: safeUid,
    numericId: docPayload.numericId,
    userName: docPayload.userName,
    userAvatar: docPayload.userAvatar,
    coins: safeCoins,
    priceLabel: safePriceLabel,
    paymentId: safePaymentId,
    status: 'PENDING',
    rejectionReason: null,
    reviewedByUid: null,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

export function subscribeToMyCoinRequestsInFirestore(
  uid: string,
  onChange: (requests: CoinPurchaseRequest[]) => void
): () => void {
  const safeUid = sanitizeFirestoreId(uid, '');
  if (!safeUid || !auth.currentUser) {
    onChange([]);
    return () => {};
  }

  const colPath = 'coinRequests';
  const q = query(
    collection(db, colPath),
    where('userId', '==', safeUid),
    limit(40)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: CoinPurchaseRequest[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseCoinPurchaseRequestDoc(
          docSnap.data() as Record<string, unknown>,
          docSnap.id
        );
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onChange(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  );
}

export function subscribeToPendingCoinRequestsForOwnerInFirestore(
  approverUser: User | null | undefined,
  onChange: (requests: CoinPurchaseRequest[]) => void
): () => void {
  if (!auth.currentUser || !isAppOfficialUser(approverUser)) {
    onChange([]);
    return () => {};
  }

  const colPath = 'coinRequests';
  const q = query(
    collection(db, colPath),
    where('status', '==', 'PENDING'),
    limit(50)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: CoinPurchaseRequest[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseCoinPurchaseRequestDoc(
          docSnap.data() as Record<string, unknown>,
          docSnap.id
        );
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onChange(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  );
}

export async function approveCoinPurchaseRequestInFirestore(params: {
  request: CoinPurchaseRequest;
  approverUser: User;
  approverAuthUid: string;
}): Promise<void> {
  const { request, approverUser, approverAuthUid } = params;
  if (
    !auth.currentUser ||
    auth.currentUser.uid !== approverAuthUid ||
    !isAppOfficialUser(approverUser)
  ) {
    throw new Error('Sirf App Official (Owner) hi coin request accept kar sakta hai.');
  }

  const safeReqId = sanitizeFirestoreId(request.id, '');
  const safeBuyerUid = sanitizeFirestoreId(request.userId, '');
  if (!safeReqId || !safeBuyerUid) {
    throw new Error('Invalid coin request details.');
  }

  const reqRef = doc(db, 'coinRequests', safeReqId);
  const buyerRef = doc(db, 'users', safeBuyerUid);
  const reqPath = `coinRequests/${safeReqId}`;
  const nowMs = Date.now();

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) {
        throw new Error('Coin request document not found.');
      }
      const reqData = reqSnap.data() as Record<string, unknown>;
      if (reqData.status === 'APPROVED') {
        throw new Error('Yeh request pehle hi approve ho chuki hai.');
      }

      const buyerSnap = await tx.get(buyerRef);
      const rewardCoins = Math.max(
        1,
        Math.min(1000000, Math.round(Number(reqData.coins ?? request.coins)))
      );

      tx.update(reqRef, {
        status: 'APPROVED',
        rejectionReason: null,
        reviewedByUid: approverAuthUid,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      if (buyerSnap.exists()) {
        const currentCoins =
          typeof buyerSnap.data()?.coins === 'number'
            ? Number(buyerSnap.data()?.coins)
            : 0;
        const nextCoins = Math.min(100000000, Math.max(0, currentCoins) + rewardCoins);
        tx.update(buyerRef, {
          coins: nextCoins,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(buyerRef, {
          id: safeBuyerUid,
          uid: safeBuyerUid,
          numericId: request.numericId || '100000',
          name: request.userName || 'User',
          displayName: request.userName || 'User',
          avatar: request.userAvatar || '/default-avatar.png',
          frontDP: request.userAvatar || '/default-avatar.png',
          backDP: null,
          level: 1,
          role: 'user',
          coins: rewardCoins,
          visibility: 'public',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('pehle hi')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, reqPath);
  }
}

export async function rejectCoinPurchaseRequestInFirestore(params: {
  requestId: string;
  reason: string;
  approverUser: User;
  approverAuthUid: string;
}): Promise<void> {
  const { requestId, reason, approverUser, approverAuthUid } = params;
  if (
    !auth.currentUser ||
    auth.currentUser.uid !== approverAuthUid ||
    !isAppOfficialUser(approverUser)
  ) {
    throw new Error('Sirf App Official (Owner) hi coin request reject kar sakta hai.');
  }

  const safeReqId = sanitizeFirestoreId(requestId, '');
  const cleanReason =
    (reason || 'Payment verify nahi hua').trim().slice(0, 300) ||
    'Payment verify nahi hua';
  if (!safeReqId) {
    throw new Error('Invalid coin request ID.');
  }

  const reqRef = doc(db, 'coinRequests', safeReqId);
  const reqPath = `coinRequests/${safeReqId}`;
  const nowMs = Date.now();

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) {
        throw new Error('Coin request document not found.');
      }
      const reqData = reqSnap.data() as Record<string, unknown>;
      if (reqData.status === 'APPROVED') {
        throw new Error('Approved request reject nahi ho sakti.');
      }

      tx.update(reqRef, {
        status: 'REJECTED',
        rejectionReason: cleanReason,
        reviewedByUid: approverAuthUid,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('reject nahi')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, reqPath);
  }
}

export async function fetchUserCoinRequestsForOwnerInFirestore(
  targetUserUid: string,
  approverUser: User | null | undefined
): Promise<CoinPurchaseRequest[]> {
  if (!auth.currentUser || !isAppOfficialUser(approverUser)) {
    return [];
  }
  const safeTargetUid = sanitizeFirestoreId(targetUserUid, '');
  if (!safeTargetUid) return [];

  const colPath = 'coinRequests';
  try {
    const q = query(
      collection(db, colPath),
      where('userId', '==', safeTargetUid),
      limit(20)
    );
    const snap = await getDocs(q);
    const list: CoinPurchaseRequest[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseCoinPurchaseRequestDoc(
        docSnap.data() as Record<string, unknown>,
        docSnap.id
      );
      if (parsed) list.push(parsed);
    });
    list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function reopenCoinRequestForRecheckInFirestore(params: {
  requestId: string;
  approverUser: User;
  approverAuthUid: string;
}): Promise<'REOPENED' | 'ALREADY_PENDING' | 'ALREADY_APPROVED'> {
  const { requestId, approverUser, approverAuthUid } = params;
  if (
    !auth.currentUser ||
    auth.currentUser.uid !== approverAuthUid ||
    !isAppOfficialUser(approverUser)
  ) {
    throw new Error('Sirf App Official (Owner) hi request dobara check kar sakta hai.');
  }

  const safeReqId = sanitizeFirestoreId(requestId, '');
  if (!safeReqId) {
    throw new Error('Invalid coin request ID.');
  }

  const reqRef = doc(db, 'coinRequests', safeReqId);
  const reqPath = `coinRequests/${safeReqId}`;
  const nowMs = Date.now();

  try {
    return await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) {
        throw new Error('Coin request document not found.');
      }
      const reqData = reqSnap.data() as Record<string, unknown>;
      if (reqData.status === 'APPROVED') {
        return 'ALREADY_APPROVED';
      }
      if (reqData.status === 'PENDING') {
        return 'ALREADY_PENDING';
      }

      tx.update(reqRef, {
        status: 'PENDING',
        rejectionReason: null,
        reviewedByUid: approverAuthUid,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });
      return 'REOPENED';
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reqPath);
  }
}

export const DAILY_REWARD_SCHEDULE: readonly number[] = [100, 100, 100, 100, 100, 100, 700];

const DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

function formatDateKeyInIst(date: Date): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (DATE_KEY_REGEX.test(formatted)) return formatted;
  } catch {
    // Fallback below
  }
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const istDate = new Date(istMs);
  const y = istDate.getUTCFullYear();
  const m = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(istDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey: string): string {
  if (!DATE_KEY_REGEX.test(dateKey)) return '';
  const [yStr, mStr, dStr] = dateKey.split('-');
  const utcMs = Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr)) - 86400000;
  const prev = new Date(utcMs);
  const y = prev.getUTCFullYear();
  const m = String(prev.getUTCMonth() + 1).padStart(2, '0');
  const d = String(prev.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeDailyDateKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return DATE_KEY_REGEX.test(trimmed) ? trimmed : null;
}

async function fetchAuthoritativeServerTodayKey(safeUid: string): Promise<string> {
  const clockPath = `users/${safeUid}/dailyRewards/_clock`;
  const clockRef = doc(db, 'users', safeUid, 'dailyRewards', '_clock');
  try {
    await setDoc(clockRef, {
      id: '_clock',
      uid: safeUid,
      dateKey: '_clock',
      rewardCoins: 0,
      streakDay: 0,
      claimedAt: serverTimestamp(),
    });
    const serverSnap = await getDocFromServer(clockRef);
    const data = serverSnap.data() as Record<string, unknown> | undefined;
    const rawTs = data?.claimedAt;
    if (rawTs && typeof (rawTs as Timestamp).toDate === 'function') {
      return formatDateKeyInIst((rawTs as Timestamp).toDate());
    }
    return formatDateKeyInIst(new Date());
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, clockPath);
  }
}

export interface DailyRewardServerStatus {
  serverTodayKey: string;
  alreadyClaimed: boolean;
  completedStreak: number;
  claimStreakDay: number;
  rewardCoins: number;
  coins: number;
  hasServerProfile: boolean;
  message: string;
}

export async function getDailyRewardServerStatusInFirestore(
  authUid: string,
  currentUserFallback?: User
): Promise<DailyRewardServerStatus> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) {
    throw new Error('Daily reward check karne ke liye login zaroori hai.');
  }
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const serverTodayKey = await fetchAuthoritativeServerTodayKey(safeUid);
  const userRef = doc(db, 'users', safeUid);
  const claimRef = doc(db, 'users', safeUid, 'dailyRewards', serverTodayKey);

  try {
    const [userSnap, claimSnap] = await Promise.all([
      getDocFromServer(userRef),
      getDocFromServer(claimRef),
    ]);
    const userData = userSnap.exists()
      ? (userSnap.data() as Record<string, unknown>)
      : null;
    const claimData = claimSnap.exists()
      ? (claimSnap.data() as Record<string, unknown>)
      : null;

    const storedDateKey = normalizeDailyDateKey(userData?.lastLoginDate);
    const alreadyClaimed = claimSnap.exists() || storedDateKey === serverTodayKey;
    const yesterdayKey = getPreviousDateKey(serverTodayKey);

    const hasServerProfile = userSnap.exists();
    const serverCoins =
      typeof userData?.coins === 'number' && Number.isFinite(userData.coins)
        ? clampInt(userData.coins, 0, 100000000, 0)
        : clampInt(currentUserFallback?.coins ?? 0, 0, 100000000, 0);

    if (alreadyClaimed) {
      const activeDay = clampInt(
        claimData?.streakDay ?? userData?.loginStreak ?? currentUserFallback?.loginStreak ?? 1,
        1,
        7,
        1
      );
      const claimedCoins = clampInt(
        claimData?.rewardCoins ?? DAILY_REWARD_SCHEDULE[activeDay - 1] ?? 100,
        1,
        5000,
        100
      );
      return {
        serverTodayKey,
        alreadyClaimed: true,
        completedStreak: activeDay,
        claimStreakDay: activeDay,
        rewardCoins: claimedCoins,
        coins: serverCoins,
        hasServerProfile,
        message: 'Aaj ka reward le liya hai, kal aana',
      };
    }

    const prevStreak = clampInt(
      userData?.loginStreak ?? currentUserFallback?.loginStreak ?? 0,
      0,
      7,
      0
    );
    const consecutive = storedDateKey === yesterdayKey ? prevStreak : 0;
    const claimStreakDay = consecutive >= 7 ? 1 : consecutive + 1;
    const rewardCoins = DAILY_REWARD_SCHEDULE[claimStreakDay - 1] ?? 100;

    return {
      serverTodayKey,
      alreadyClaimed: false,
      completedStreak: consecutive,
      claimStreakDay,
      rewardCoins,
      coins: serverCoins,
      hasServerProfile,
      message: 'Kal phir aana, 7 din lagatar aane pe bada gift milega',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${safeUid}/dailyRewards/${serverTodayKey}`);
  }
}

export interface DailyRewardClaimResult {
  claimed: boolean;
  alreadyClaimed: boolean;
  rewardCoins: number;
  newCoins: number;
  lastLoginDate: string;
  loginStreak: number;
  message: string;
}

export async function claimDailyRewardInFirestore(
  authUid: string,
  currentUserFallback: User
): Promise<DailyRewardClaimResult> {
  if (!auth.currentUser || auth.currentUser.uid !== authUid) {
    throw new Error('Daily reward lene ke liye login zaroori hai.');
  }
  const safeUid = sanitizeFirestoreId(authUid, 'user-1');
  const serverTodayKey = await fetchAuthoritativeServerTodayKey(safeUid);
  const yesterdayKey = getPreviousDateKey(serverTodayKey);

  const userRef = doc(db, 'users', safeUid);
  const claimRef = doc(db, 'users', safeUid, 'dailyRewards', serverTodayKey);
  const claimPath = `users/${safeUid}/dailyRewards/${serverTodayKey}`;

  // Ensure user profile document exists in Firestore before atomic transaction
  try {
    const preSnap = await getDocFromServer(userRef);
    if (!preSnap.exists()) {
      await upsertUserProfileInFirestore(currentUserFallback, authUid);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${safeUid}`);
  }

  try {
    return await runTransaction(db, async (tx) => {
      const [userSnap, claimSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(claimRef),
      ]);

      if (!userSnap.exists()) {
        throw new Error('User profile server par ready nahi hai.');
      }

      const userData = userSnap.data() as Record<string, unknown>;
      const existingCoins =
        typeof userData.coins === 'number' && Number.isFinite(userData.coins)
          ? clampInt(userData.coins, 0, 100000000, 0)
          : clampInt(currentUserFallback.coins, 0, 100000000, 0);
      const storedDateKey = normalizeDailyDateKey(userData.lastLoginDate);
      const prevStreak = clampInt(userData.loginStreak, 0, 7, 0);

      if (claimSnap.exists() || storedDateKey === serverTodayKey) {
        const claimData = claimSnap.exists()
          ? (claimSnap.data() as Record<string, unknown>)
          : null;
        const activeDay = clampInt(
          claimData?.streakDay ?? userData.loginStreak ?? 1,
          1,
          7,
          1
        );
        return {
          claimed: false,
          alreadyClaimed: true,
          rewardCoins: 0,
          newCoins: existingCoins,
          lastLoginDate: serverTodayKey,
          loginStreak: activeDay,
          message: 'Aaj ka reward le liya hai, kal aana',
        };
      }

      const nextStreak =
        storedDateKey === yesterdayKey ? (prevStreak >= 7 ? 1 : prevStreak + 1) : 1;
      const rewardCoins = DAILY_REWARD_SCHEDULE[nextStreak - 1] ?? 100;
      const nextCoins = clampInt(existingCoins + rewardCoins, 0, 100000000, existingCoins);

      tx.set(claimRef, {
        id: serverTodayKey,
        uid: safeUid,
        dateKey: serverTodayKey,
        rewardCoins,
        streakDay: nextStreak,
        claimedAt: serverTimestamp(),
      });

      tx.update(userRef, {
        coins: nextCoins,
        lastLoginDate: serverTodayKey,
        loginStreak: nextStreak,
        updatedAt: serverTimestamp(),
      });

      return {
        claimed: true,
        alreadyClaimed: false,
        rewardCoins,
        newCoins: nextCoins,
        lastLoginDate: serverTodayKey,
        loginStreak: nextStreak,
        message:
          nextStreak === 7
            ? `🎉 7-Day Bada Gift! +${rewardCoins} Coins wallet me aaye!`
            : `👑 +${rewardCoins} Coins mil gaye! Kal phir aana!`,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, claimPath);
  }
}

