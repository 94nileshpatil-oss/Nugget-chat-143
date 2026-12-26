import React, { useState, useCallback, useEffect, useRef } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import { getDownloadURL, type UploadTask } from 'firebase/storage';
import { AlertCircle, Loader2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { User } from '../types';
import {
  auth,
  checkFirebaseStorageBucketAvailable,
  compressImageFileBeforeUpload,
  createUserDpUploadTask,
  encodeCompactDpDataUrl,
  saveUserDpToFirestore,
} from '../lib/firebase';

export interface SimpleDpCropModalProps {
  isOpen: boolean;
  mode: 'back' | 'front';
  imageSrc: string | null;
  user?: User;
  onCancel: () => void;
  onUploadSuccess?: (downloadURL: string, mode: 'back' | 'front') => void;
  onSave?: (croppedBlob: Blob) => Promise<void> | void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load selected image for cropping.'));
    img.src = src;
  });
}

function computeCenteredCropArea(
  naturalWidth: number,
  naturalHeight: number,
  aspect: number
): Area {
  const safeW = Math.max(1, naturalWidth);
  const safeH = Math.max(1, naturalHeight);
  if (safeW / safeH > aspect) {
    const cropHeight = safeH;
    const cropWidth = Math.max(1, Math.round(cropHeight * aspect));
    return {
      x: Math.max(0, Math.round((safeW - cropWidth) / 2)),
      y: 0,
      width: cropWidth,
      height: cropHeight,
    };
  }
  const cropWidth = safeW;
  const cropHeight = Math.max(1, Math.round(cropWidth / aspect));
  return {
    x: 0,
    y: Math.max(0, Math.round((safeH - cropHeight) / 2)),
    width: cropWidth,
    height: cropHeight,
  };
}

async function renderCroppedPreviewUrl(
  imageSrc: string,
  pixelCrop: Area,
  size: number
): Promise<string> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    size,
    size
  );
  return canvas.toDataURL('image/jpeg', 0.8);
}

const MAX_CROP_BLOB_BYTES = 500 * 1024; // 500 KB max
const UPLOAD_TIMEOUT_MS = 30000; // 30 seconds timeout per attempt

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode cropped JPEG image.'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

async function renderCroppedCompressedBlob(
  imageSrc: string,
  pixelCrop: Area | null,
  mode: 'back' | 'front'
): Promise<Blob> {
  const image = await loadImage(imageSrc);
  const targetWidth = mode === 'back' ? 1280 : 500;
  const targetHeight = mode === 'back' ? 720 : 500;
  const aspect = mode === 'back' ? 16 / 9 : 1;

  const cropRect =
    pixelCrop && pixelCrop.width > 0 && pixelCrop.height > 0
      ? pixelCrop
      : computeCenteredCropArea(
          image.naturalWidth || targetWidth,
          image.naturalHeight || targetHeight,
          aspect
        );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.fillStyle = '#1a1030';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.drawImage(
    image,
    cropRect.x,
    cropRect.y,
    cropRect.width,
    cropRect.height,
    0,
    0,
    targetWidth,
    targetHeight
  );

  let blob = await canvasToJpegBlob(canvas, 0.8);
  if (blob.size <= MAX_CROP_BLOB_BYTES) {
    return blob;
  }

  const compressed = await compressImageFileBeforeUpload(blob, targetWidth);
  if (compressed.size <= MAX_CROP_BLOB_BYTES) {
    return compressed;
  }

  for (const fallbackQuality of [0.7, 0.6, 0.5, 0.4]) {
    blob = await canvasToJpegBlob(canvas, fallbackQuality);
    if (blob.size <= MAX_CROP_BLOB_BYTES) {
      return blob;
    }
  }

  return blob;
}

function formatStorageUploadError(error: unknown): string {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  if (code === 'storage/unauthorized' || rawMessage.includes('storage/unauthorized')) {
    return 'Upload blocked by Firebase Storage rules. Ensure rules allow read, write: if request.auth != null.';
  }
  if (
    code === 'storage/retry-limit-exceeded' ||
    rawMessage.includes('storage/retry-limit-exceeded')
  ) {
    return 'Network connection is too slow. Please check your internet and try again.';
  }
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.length > 0) {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          return 'Unable to save profile photo due to account permissions. Please tap Save again or sign in with Google once more.';
        }
        return `Upload failed: ${parsed.error}`;
      }
    } catch {
      // Fall through to raw message
    }
  }
  return `Upload failed: ${rawMessage}`;
}

export const SimpleDpCropModal: React.FC<SimpleDpCropModalProps> = ({
  isOpen,
  mode,
  imageSrc,
  user,
  onCancel,
  onUploadSuccess,
  onSave,
}) => {
  const [crop, setCrop] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [liveCirclePreview, setLiveCirclePreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [savingText, setSavingText] = useState<string>('Saving...');
  const [isSlowNetwork, setIsSlowNetwork] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSavingRef = useRef<boolean>(false);
  const uploadTaskRef = useRef<UploadTask | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const cancelledByUserRef = useRef<boolean>(false);
  const retryingTimeoutRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);

  const clearUploadTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearUploadTimer();
      cancelledByUserRef.current = true;
      if (uploadTaskRef.current) {
        uploadTaskRef.current.cancel();
        uploadTaskRef.current = null;
      }
    };
  }, [clearUploadTimer]);

  useEffect(() => {
    if (isOpen) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setLiveCirclePreview(null);
      setIsSaving(false);
      setSavingText('Saving...');
      setIsSlowNetwork(false);
      setErrorMessage(null);
      isSavingRef.current = false;
      cancelledByUserRef.current = false;
      retryingTimeoutRef.current = false;
      clearUploadTimer();
    }
  }, [isOpen, imageSrc, mode, clearUploadTimer]);

  const handleCropComplete = useCallback(
    (_croppedArea: Area, croppedPixels: Area) => {
      setCroppedAreaPixels(croppedPixels);
      if (mode === 'front' && imageSrc) {
        void renderCroppedPreviewUrl(imageSrc, croppedPixels, 128)
          .then((previewUrl) => {
            if (isMountedRef.current) {
              setLiveCirclePreview(previewUrl);
            }
          })
          .catch(() => {
            // Ignore transient preview frame errors while dragging
          });
      }
    },
    [imageSrc, mode]
  );

  const handleCancelClick = () => {
    cancelledByUserRef.current = true;
    retryingTimeoutRef.current = false;
    clearUploadTimer();
    if (uploadTaskRef.current) {
      uploadTaskRef.current.cancel();
      uploadTaskRef.current = null;
    }
    isSavingRef.current = false;
    setIsSaving(false);
    setSavingText('Saving...');
    setIsSlowNetwork(false);
    setErrorMessage(null);
    onCancel();
  };

  const runResumableUploadAttempt = (
    blobToUpload: Blob,
    targetUserId: string,
    attempt: number
  ): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      if (cancelledByUserRef.current) {
        reject(new Error('UPLOAD_CANCELLED_BY_USER'));
        return;
      }

      let settled = false;
      retryingTimeoutRef.current = false;

      let uploadTask: UploadTask;
      try {
        uploadTask = createUserDpUploadTask({
          blob: blobToUpload,
          userId: targetUserId,
          kind: mode,
        });
      } catch (initErr) {
        reject(initErr);
        return;
      }

      uploadTaskRef.current = uploadTask;

      clearUploadTimer();
      timeoutRef.current = window.setTimeout(() => {
        if (settled || cancelledByUserRef.current) return;
        if (attempt < 2) {
          retryingTimeoutRef.current = true;
          if (isMountedRef.current) {
            setIsSlowNetwork(true);
            setSavingText('Slow network, retrying...');
          }
          uploadTask.cancel();
          settled = true;
          runResumableUploadAttempt(blobToUpload, targetUserId, attempt + 1)
            .then(resolve)
            .catch(reject);
        } else {
          settled = true;
          uploadTask.cancel();
          reject(
            new Error('Slow network: upload took longer than 30 seconds. Tap Save to retry.')
          );
        }
      }, UPLOAD_TIMEOUT_MS);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          if (settled || cancelledByUserRef.current || retryingTimeoutRef.current) return;
          const progress =
            snapshot.totalBytes > 0
              ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100
              : 0;
          console.log('Upload: ' + progress + '%');
          if (isMountedRef.current) {
            setSavingText(`Saving... ${Math.round(progress)}%`);
          }
        },
        (error) => {
          clearUploadTimer();
          if (settled) return;
          settled = true;
          if (retryingTimeoutRef.current) return;
          if (cancelledByUserRef.current || error.code === 'storage/canceled') {
            reject(new Error('UPLOAD_CANCELLED_BY_USER'));
            return;
          }
          reject(error);
        },
        async () => {
          clearUploadTimer();
          if (settled) return;
          settled = true;
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (urlErr) {
            reject(urlErr);
          }
        }
      );
    });
  };

  const handleConfirmSave = async () => {
    // Prevent double clicks
    if (isSavingRef.current || isSaving) return;

    setErrorMessage(null);
    setIsSlowNetwork(false);

    // Important Pre-Checks: User must be logged in & image must exist
    if (!auth.currentUser) {
      setErrorMessage('Please sign in with Google before uploading your DP.');
      return;
    }
    if (!imageSrc) {
      setErrorMessage('No image selected. Please choose an image first.');
      return;
    }

    isSavingRef.current = true;
    cancelledByUserRef.current = false;
    retryingTimeoutRef.current = false;
    setIsSaving(true);
    setSavingText('Saving... 15%');

    try {
      const croppedBlob = await renderCroppedCompressedBlob(
        imageSrc,
        croppedAreaPixels,
        mode
      );

      if (cancelledByUserRef.current) return;

      // If parent uses direct DP persistence flow (standard path)
      if (onUploadSuccess) {
        const targetUserId = auth.currentUser.uid || user?.uid || user?.id || '';
        const bucketAvailable = await checkFirebaseStorageBucketAvailable();

        if (cancelledByUserRef.current) return;

        let finalDpUrl: string;
        if (bucketAvailable) {
          try {
            finalDpUrl = await runResumableUploadAttempt(croppedBlob, targetUserId, 1);
          } catch (storageErr) {
            const errMsg =
              storageErr instanceof Error ? storageErr.message : String(storageErr);
            if (errMsg === 'UPLOAD_CANCELLED_BY_USER' || cancelledByUserRef.current) {
              throw storageErr;
            }
            clearUploadTimer();
            uploadTaskRef.current = null;
            if (isMountedRef.current) {
              setIsSlowNetwork(false);
              setSavingText('Saving... 80%');
            }
            finalDpUrl = await encodeCompactDpDataUrl(croppedBlob, mode);
          }
        } else {
          if (isMountedRef.current) {
            setSavingText('Saving... 75%');
          }
          finalDpUrl = await encodeCompactDpDataUrl(croppedBlob, mode);
        }

        if (cancelledByUserRef.current) return;

        if (isMountedRef.current) {
          setSavingText('Saving... 95%');
        }

        await saveUserDpToFirestore({
          userId: targetUserId,
          downloadURL: finalDpUrl,
          kind: mode,
          fallbackUser: user,
        });

        uploadTaskRef.current = null;
        isSavingRef.current = false;
        if (isMountedRef.current) {
          setIsSaving(false);
          setSavingText('Saving...');
          setIsSlowNetwork(false);
        }
        onUploadSuccess(finalDpUrl, mode);
        return;
      }

      // Fallback if custom onSave callback was provided
      if (onSave) {
        await onSave(croppedBlob);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg === 'UPLOAD_CANCELLED_BY_USER' || cancelledByUserRef.current) {
        return;
      }
      console.error('Upload failed:', error);
      if (isMountedRef.current) {
        setErrorMessage(formatStorageUploadError(error));
      }
    } finally {
      clearUploadTimer();
      uploadTaskRef.current = null;
      isSavingRef.current = false;
      if (isMountedRef.current) {
        setIsSaving(false);
        setSavingText('Saving...');
        setIsSlowNetwork(false);
      }
    }
  };

  if (!isOpen || !imageSrc) return null;

  const isBackMode = mode === 'back';

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      onClick={() => {
        if (!isSaving) {
          handleCancelClick();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#1a1030] border border-[#3a2a60] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#3a2a60]">
          <h4 className="text-sm font-bold text-white">
            {isBackMode ? 'Crop Back DP (16:9)' : 'Crop Front DP'}
          </h4>
          <button
            type="button"
            onClick={handleCancelClick}
            className="min-w-[40px] min-h-[40px] rounded-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close crop modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Drag & Zoom Cropper */}
        <div className="relative w-full h-64 sm:h-72 bg-black">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={isBackMode ? 16 / 9 : 1}
            cropShape={isBackMode ? 'rect' : 'round'}
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={handleCropComplete}
          />
        </div>

        {/* Zoom Slider + Optional Live Circular Preview + Status Alerts */}
        <div className="px-4 pt-3.5 pb-2 space-y-3 bg-[#1a1030]">
          <div className="flex items-center gap-3">
            <ZoomOut className="w-4 h-4 text-purple-300/70 flex-shrink-0" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              disabled={isSaving}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Zoom image"
              className="w-full h-1.5 bg-[#3a2a60] rounded-lg appearance-none cursor-pointer accent-purple-500 disabled:opacity-50"
            />
            <ZoomIn className="w-4 h-4 text-purple-300/70 flex-shrink-0" />
          </div>

          {!isBackMode && (
            <div className="flex items-center justify-center gap-3 py-1.5 px-3 rounded-xl bg-[#130b24] border border-[#3a2a60]">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-purple-400/60 bg-black flex-shrink-0 shadow-md">
                <img
                  src={liveCirclePreview || imageSrc}
                  alt="Live circular preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs font-medium text-purple-200">
                Live Circular Preview
              </span>
            </div>
          )}

          {isSlowNetwork && isSaving && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-medium">
              <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
              <span>Slow network, retrying... You can tap Cancel to abort.</span>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Action Buttons: [Cancel] [Save Back DP / Save Front DP] */}
        <div className="grid grid-cols-2 gap-3 p-4 bg-[#1a1030]">
          <button
            type="button"
            onClick={handleCancelClick}
            className="min-h-[44px] px-3 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-gray-100 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmSave}
            disabled={isSaving}
            className="min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-bold text-sm shadow-lg transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 tabular-nums whitespace-nowrap"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />}
            <span className="truncate">
              {isSaving
                ? savingText
                : isBackMode
                  ? 'Save Back DP'
                  : 'Save Front DP'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

