import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, Radio, CheckCircle, Sparkles } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { getApps } from 'firebase/app';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  getGoogleWebClientId,
  isEmbeddedMobileWebView,
  isNativeGoogleBridgeAvailable,
  signInFirebaseWithGoogleTokens,
  signInWithNativeGoogleSdk,
  signOutNativeGoogleSdk,
} from '../lib/nativeGoogleAuth';
import { Chatroom } from '../types';
import { formatCleanRoomName, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

export interface SelectedGoogleAccount {
  uid?: string;
  name: string;
  email: string;
  avatar?: string;
}

const PERSISTED_GOOGLE_UID_KEY = 'nugget_persisted_google_uid_v5';
const PENDING_GOOGLE_REDIRECT_KEY = 'nugget_pending_google_redirect_v5';

let interactiveGoogleSignInActive = false;
let lastGisAccessToken: string | null = null;

export const isInteractiveGoogleSignInActive = (): boolean => interactiveGoogleSignInActive;

export const markExplicitGoogleSessionUid = (uid: string): void => {
  if (!uid) return;
  try {
    localStorage.setItem(PERSISTED_GOOGLE_UID_KEY, uid);
    localStorage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
    localStorage.removeItem('nugget_credential_manager_authed');
    localStorage.removeItem('nugget_current_user');
    sessionStorage.removeItem('nugget_session_google_uid_v4');
    sessionStorage.removeItem('nugget_pending_google_redirect_v4');
  } catch {
    // Ignore storage quota/privacy mode restrictions
  }
};

export const getExplicitGoogleSessionUid = (): string | null => {
  try {
    return localStorage.getItem(PERSISTED_GOOGLE_UID_KEY);
  } catch {
    return null;
  }
};

export const hasPendingGoogleRedirectSession = (): boolean => {
  try {
    return localStorage.getItem(PENDING_GOOGLE_REDIRECT_KEY) === '1';
  } catch {
    return false;
  }
};

export const clearExplicitGoogleSession = (): void => {
  try {
    localStorage.removeItem(PERSISTED_GOOGLE_UID_KEY);
    localStorage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
    localStorage.removeItem('nugget_credential_manager_authed');
    localStorage.removeItem('nugget_current_user');

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k.startsWith('nugget_user_profile_') ||
        k.startsWith('nugget_user_frames_') ||
        k.startsWith('nugget_user_bubbles_') ||
        k.startsWith('nugget_user_themes_') ||
        k.startsWith('firebase:authUser:') ||
        k.startsWith('firebase:redirectUser:') ||
        k.startsWith('firebase:pendingRedirect:') ||
        k === 'firebase:previous_websocket_failure'
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    sessionStorage.clear();
  } catch {
    // Ignore storage restrictions
  }
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          disableAutoSelect: () => void;
          cancel: () => void;
          revoke: (hint: string, done: (response: { successful: boolean; error?: string }) => void) => void;
        };
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            prompt?: string;
            callback: (tokenResponse: {
              access_token?: string;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke?: (accessToken: string, done?: () => void) => void;
        };
      };
    };
  }
}

export const getConfiguredGoogleClientId = (): string | undefined => {
  return getGoogleWebClientId();
};

const isCrossOriginIframe = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

const isUserCancelledAuthError = (err: unknown): boolean => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/user-cancelled'
  ) {
    return true;
  }
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('popup_closed') ||
    msg.includes('access_denied') ||
    msg.includes('12501') ||
    msg.includes('user cancelled') ||
    msg.includes('user canceled') ||
    msg.includes('getcredentialcancellationexception') ||
    msg.includes('sign-in cancelled') ||
    msg.includes('signin cancelled') ||
    msg.includes('canceled by user') ||
    msg.includes('cancelled by user')
  );
};

export const disableGoogleAutoSelectSafely = (): void => {
  if (typeof window === 'undefined' || isCrossOriginIframe()) return;
  try {
    window.google?.accounts?.id?.disableAutoSelect?.();
    window.google?.accounts?.id?.cancel?.();
  } catch {
    // Ignore GIS auto-select disable errors
  }
};

export const cleanupGoogleIdentitySession = async (userEmail?: string): Promise<void> => {
  clearExplicitGoogleSession();
  disableGoogleAutoSelectSafely();

  if (userEmail && typeof window !== 'undefined' && window.google?.accounts?.id?.revoke) {
    try {
      await new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        const timer = window.setTimeout(finish, 800);
        window.google?.accounts?.id?.revoke(userEmail, () => {
          window.clearTimeout(timer);
          finish();
        });
      });
    } catch {
      // Ignore GIS id revoke errors
    }
  }

  if (lastGisAccessToken && typeof window !== 'undefined' && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(lastGisAccessToken, () => {});
    } catch {
      // Ignore GIS OAuth2 token revoke errors
    }
    lastGisAccessToken = null;
  }

  await signOutNativeGoogleSdk();
};

interface GoogleAuthGateModalProps {
  isOpen: boolean;
  onClose?: () => void;
  pendingRoom?: Chatroom | null;
  blocking?: boolean;
  onSuccessLoginAndEnter: (account?: SelectedGoogleAccount) => void;
}

export const GoogleAuthGateModal: React.FC<GoogleAuthGateModalProps> = ({
  isOpen,
  onClose,
  pendingRoom = null,
  blocking = false,
  onSuccessLoginAndEnter,
}) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const completeWithSelectedAccount = (account: SelectedGoogleAccount) => {
    if (account.uid) {
      markExplicitGoogleSessionUid(account.uid);
    }
    interactiveGoogleSignInActive = false;
    playSound('win');
    setIsAuthenticating(false);
    setAuthError(null);
    onSuccessLoginAndEnter(account);
  };

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    disableGoogleAutoSelectSafely();

    // Only accept redirect result if user explicitly triggered redirect sign-in in this tab
    if (getApps().length > 0 && !isCrossOriginIframe() && hasPendingGoogleRedirectSession()) {
      void getRedirectResult(auth)
        .then((redirectCred) => {
          if (!active) return;
          if (!redirectCred?.user) {
            try {
              localStorage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
            } catch {
              // Ignore
            }
            return;
          }
          markExplicitGoogleSessionUid(redirectCred.user.uid);
          completeWithSelectedAccount({
            uid: redirectCred.user.uid,
            name: redirectCred.user.displayName || 'Google User',
            email:
              redirectCred.user.email ||
              redirectCred.user.providerData?.[0]?.email ||
              '',
            avatar: redirectCred.user.photoURL || undefined,
          });
        })
        .catch((err) => {
          try {
            localStorage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
          } catch {
            // Ignore
          }
          if (!active || isUserCancelledAuthError(err)) return;
          const msg = err instanceof Error ? err.message : '';
          if (msg) {
            setAuthError('Could not complete Google sign-in. Please tap Continue with Google again.');
          }
        });
    }

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const createGoogleProviderWithAccountPicker = (): GoogleAuthProvider => {
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({
      prompt: 'select_account',
    });
    return provider;
  };

  const signInViaGisTokenClient = (clientId: string): Promise<SelectedGoogleAccount> => {
    return new Promise((resolve, reject) => {
      const oauth2 = typeof window !== 'undefined' ? window.google?.accounts?.oauth2 : undefined;
      if (!oauth2?.initTokenClient) {
        reject(new Error('Google Identity Services is still loading.'));
        return;
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'email profile openid',
        prompt: 'select_account',
        callback: async (tokenResponse) => {
          if (tokenResponse.error || !tokenResponse.access_token) {
            reject(new Error(tokenResponse.error_description || tokenResponse.error || 'access_denied'));
            return;
          }
          try {
            lastGisAccessToken = tokenResponse.access_token;
            const userCred = await signInFirebaseWithGoogleTokens(auth, {
              accessToken: tokenResponse.access_token,
            });
            resolve({
              uid: userCred.user.uid,
              name: userCred.user.displayName || 'Google User',
              email:
                userCred.user.email ||
                userCred.user.providerData?.[0]?.email ||
                'user@gmail.com',
              avatar: userCred.user.photoURL || undefined,
            });
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        },
        error_callback: (err) => {
          reject(new Error(err?.message || err?.type || 'popup_closed'));
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    });
  };

  const handleContinueWithGoogleClick = async () => {
    if (isAuthenticating) return;
    playSound('click');
    setAuthError(null);
    setIsAuthenticating(true);
    interactiveGoogleSignInActive = true;

    try {
      // Clear any previous Firebase / GIS / Native session so Google ALWAYS shows the explicit Account Chooser
      disableGoogleAutoSelectSafely();
      try {
        if (typeof navigator !== 'undefined' && navigator.credentials?.preventSilentAccess) {
          await navigator.credentials.preventSilentAccess();
        }
      } catch {
        // Ignore in unsupported browsers
      }
      if (getApps().length > 0 && auth.currentUser) {
        await signOut(auth).catch(() => {});
      }

      const isReactNativeRuntime =
        typeof navigator !== 'undefined' &&
        (navigator as unknown as { product?: string }).product === 'ReactNative';

      // 1. Native Google Sign-In (Android Credential Manager / Capacitor / React Native)
      if (
        Capacitor.isNativePlatform() ||
        isNativeGoogleBridgeAvailable() ||
        isReactNativeRuntime ||
        isEmbeddedMobileWebView()
      ) {
        try {
          const profile = await signInWithNativeGoogleSdk(auth);
          markExplicitGoogleSessionUid(profile.uid);
          completeWithSelectedAccount(profile);
          return;
        } catch (nativeErr) {
          if (isUserCancelledAuthError(nativeErr)) {
            interactiveGoogleSignInActive = false;
            setAuthError('Google sign-in was cancelled. Tap Continue with Google to choose your account.');
            setIsAuthenticating(false);
            return;
          }
          // If native bridge is absent in generic mobile WebView, allow web fallback below
          if (Capacitor.isNativePlatform() || isNativeGoogleBridgeAvailable()) {
            interactiveGoogleSignInActive = false;
            const errMsg = nativeErr instanceof Error ? nativeErr.message : '';
            setAuthError(
              errMsg || 'Native Google sign-in could not complete. Please check your Google account and try again.'
            );
            setIsAuthenticating(false);
            return;
          }
        }
      }

      // 2. Firebase Web Popup with explicit account selection prompt
      if (getApps().length > 0) {
        try {
          const provider = createGoogleProviderWithAccountPicker();
          const popupResult = await signInWithPopup(auth, provider);
          const user = popupResult.user;
          markExplicitGoogleSessionUid(user.uid);
          completeWithSelectedAccount({
            uid: user.uid,
            name: user.displayName || 'Google User',
            email: user.email || user.providerData?.[0]?.email || '',
            avatar: user.photoURL || undefined,
          });
          return;
        } catch (popupErr) {
          if (isUserCancelledAuthError(popupErr)) {
            interactiveGoogleSignInActive = false;
            setAuthError('Google sign-in was cancelled. Tap Continue with Google to choose your account.');
            setIsAuthenticating(false);
            return;
          }
        }
      }

      // 3. Google Identity Services OAuth2 token popup fallback
      const webClientId = getConfiguredGoogleClientId();
      if (webClientId && typeof window !== 'undefined' && window.google?.accounts?.oauth2?.initTokenClient) {
        try {
          const gisProfile = await signInViaGisTokenClient(webClientId);
          if (gisProfile.uid) {
            markExplicitGoogleSessionUid(gisProfile.uid);
          }
          completeWithSelectedAccount(gisProfile);
          return;
        } catch (gisErr) {
          if (isUserCancelledAuthError(gisErr)) {
            interactiveGoogleSignInActive = false;
            setAuthError('Google sign-in was cancelled. Tap Continue with Google to choose your account.');
            setIsAuthenticating(false);
            return;
          }
        }
      }

      // 4. Top-level Redirect Google Account Picker fallback
      if (getApps().length > 0 && !isCrossOriginIframe()) {
        try {
          localStorage.setItem(PENDING_GOOGLE_REDIRECT_KEY, '1');
        } catch {
          // Ignore storage restrictions
        }
        try {
          const provider = createGoogleProviderWithAccountPicker();
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          clearExplicitGoogleSession();
          interactiveGoogleSignInActive = false;
          const msg = redirectErr instanceof Error ? redirectErr.message : '';
          setAuthError(
            msg || 'Unable to open Google sign-in in this browser. Please try again.'
          );
          setIsAuthenticating(false);
          return;
        }
      }

      interactiveGoogleSignInActive = false;
      setIsAuthenticating(false);
      setAuthError('Google sign-in could not start in this environment. Please try again.');
    } catch (unexpectedErr) {
      interactiveGoogleSignInActive = false;
      setIsAuthenticating(false);
      const msg = unexpectedErr instanceof Error ? unexpectedErr.message : '';
      setAuthError(msg || 'Could not start Google sign-in. Please try again.');
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none"
        onClick={!blocking && onClose ? onClose : undefined}
      >
        <motion.div
          key="auth-gate-landing"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#250d40] via-[#16062a] to-[#0a0114] border border-purple-500/40 p-5 shadow-2xl flex flex-col items-center text-center relative"
        >
          {/* Close button (hidden when blocking whole app at root) */}
          {!blocking && onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Top Google & Shield Badge */}
          <div className="relative mb-3 mt-1">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 p-0.5 shadow-[0_0_20px_rgba(217,70,239,0.5)] flex items-center justify-center">
              <div className="w-full h-full rounded-2xl bg-[#140424] flex items-center justify-center">
                <svg className="w-8 h-8" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-[#140424] flex items-center justify-center text-white shadow">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Title */}
          <h3 className="text-base font-black text-white flex items-center gap-1.5">
            <span>Google Sign-In Required</span>
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
          </h3>

          <p className="text-xs text-purple-200/80 mt-1 leading-relaxed max-w-[270px]">
            Sign in with your Google account to enter live audio rooms.
          </p>

          {/* Target Room Preview Card */}
          {pendingRoom && (
            <div className="w-full my-3.5 p-3 rounded-2xl bg-black/40 border border-purple-500/25 flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-purple-900/60 border border-pink-500/40 flex items-center justify-center text-pink-300 flex-shrink-0">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] text-pink-400 font-bold uppercase tracking-wider block">
                  Entering Room
                </span>
                <span className="room-name text-xs font-bold text-white block truncate">
                  {renderUnicodeText(formatCleanRoomName(pendingRoom.name, 'Live Room'))}
                </span>
                <span className="text-[10px] text-purple-300/70 block">
                  {pendingRoom.category} • {pendingRoom.activeUsersCount || 1} Online
                </span>
              </div>
            </div>
          )}

          {/* Features Checklist */}
          <div className="w-full space-y-1.5 mb-4 mt-3 text-left px-2">
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Take any of the 8 audio seats</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Send gifts, reactions, and chat messages</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-purple-200">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Verified Google profile with ID</span>
            </div>
          </div>

          {/* Official Google Sign-In Button -> Opens Explicit Google Account Chooser */}
          <button
            type="button"
            onClick={handleContinueWithGoogleClick}
            disabled={isAuthenticating}
            className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-gray-100 disabled:opacity-75 text-gray-900 font-bold text-xs flex items-center justify-center gap-2.5 shadow-xl active:scale-98 transition-all cursor-pointer border border-gray-200"
          >
            {isAuthenticating ? (
              <div className="w-5 h-5 border-2 border-gray-400 border-t-blue-600 rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
            )}
            <span>
              {isAuthenticating ? 'Opening Google Accounts...' : 'Continue with Google'}
            </span>
          </button>

          {authError && (
            <p className="text-[11px] text-amber-300 font-medium mt-2.5 leading-snug">
              {authError}
            </p>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
