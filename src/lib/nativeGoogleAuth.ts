import { Capacitor } from '@capacitor/core';
import {
  Auth,
  GoogleAuthProvider,
  UserCredential,
  signInWithCredential,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export interface NativeGoogleSignInProfile {
  uid: string;
  name: string;
  email: string;
  avatar?: string;
}

interface ReactNativeGoogleSigninUser {
  idToken?: string | null;
  serverAuthCode?: string | null;
  data?: {
    idToken?: string | null;
    user?: {
      id?: string;
      name?: string | null;
      email?: string;
      photo?: string | null;
    };
  } | null;
  user?: {
    id?: string;
    name?: string | null;
    email?: string;
    photo?: string | null;
  };
}

interface ReactNativeGoogleSigninModule {
  configure: (options: {
    webClientId: string;
    offlineAccess?: boolean;
    forceCodeForRefreshToken?: boolean;
  }) => void;
  hasPlayServices?: (options?: { showPlayServicesUpdateDialog?: boolean }) => Promise<boolean>;
  signIn: () => Promise<ReactNativeGoogleSigninUser>;
  signOut?: () => Promise<void>;
  revokeAccess?: () => Promise<void>;
}

interface AndroidNativeAuthBridge {
  signIn: (webClientId: string, requestId: string) => void;
  signOut?: () => void;
  signOutAsync?: (requestId: string) => void;
}

interface CapacitorGoogleAuthPlugin {
  initialize?: (options?: {
    clientId?: string;
    scopes?: string[];
    grantOfflineAccess?: boolean;
  }) => Promise<void>;
  signIn: (options?: {
    serverClientId?: string;
    scopes?: string[];
  }) => Promise<{
    authentication?: { idToken?: string; accessToken?: string };
    idToken?: string;
    accessToken?: string;
  }>;
  signOut?: () => Promise<void>;
}

interface CapacitorFirebaseAuthPlugin {
  signInWithGoogle: (options?: {
    scopes?: string[];
    useCredentialManager?: boolean;
  }) => Promise<{
    credential?: { idToken?: string; accessToken?: string };
  }>;
  signOut?: () => Promise<void>;
}

declare global {
  interface Window {
    GoogleSignin?: ReactNativeGoogleSigninModule;
    NuggetNativeAuth?: AndroidNativeAuthBridge;
    AndroidGoogleAuth?: AndroidNativeAuthBridge;
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
    __nuggetNativeAuthCallbacks?: Record<
      string,
      {
        resolve: (payload: { idToken?: string; accessToken?: string }) => void;
        reject: (err: Error) => void;
      }
    >;
  }
}

/**
 * Resolves the Web OAuth 2.0 Client ID configured for Firebase / Google Sign-In.
 * Uses VITE_GOOGLE_CLIENT_ID when explicitly provided, otherwise reads oAuthClientId
 * from firebase-applet-config.json without mutating config.
 */
export const getGoogleWebClientId = (): string | undefined => {
  const envRaw = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env?.VITE_GOOGLE_CLIENT_ID;
  const trimmedEnv = envRaw?.trim();
  if (trimmedEnv) return trimmedEnv;

  const configClientId = (
    firebaseConfig as { oAuthClientId?: string }
  ).oAuthClientId?.trim();
  return configClientId ? configClientId : undefined;
};

const getCapacitorPlugins = (): {
  GoogleAuth?: CapacitorGoogleAuthPlugin;
  FirebaseAuthentication?: CapacitorFirebaseAuthPlugin;
} => {
  if (typeof window === 'undefined') return {};
  const cap = (
    window as unknown as {
      Capacitor?: {
        Plugins?: {
          GoogleAuth?: CapacitorGoogleAuthPlugin;
          FirebaseAuthentication?: CapacitorFirebaseAuthPlugin;
        };
      };
    }
  ).Capacitor;
  return cap?.Plugins || {};
};

let legacyGoogleAuthInitialized = false;

/**
 * Synchronously checks whether a native Google Sign-In bridge (React Native SDK,
 * Android Credential Manager JavascriptInterface, Capacitor GoogleAuth/FirebaseAuth,
 * or ReactNativeWebView) is available in the current runtime.
 */
export const isNativeGoogleBridgeAvailable = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (window.GoogleSignin) return true;
  if (window.NuggetNativeAuth || window.AndroidGoogleAuth) return true;
  if (window.ReactNativeWebView?.postMessage) return true;
  if (Capacitor.isNativePlatform()) {
    const plugins = getCapacitorPlugins();
    if (plugins.GoogleAuth || plugins.FirebaseAuthentication) return true;
  }
  return false;
};

/**
 * Detects embedded Android / iOS WebViews where Firebase web signInWithPopup
 * would trigger reCAPTCHA challenges or disallowed_useragent errors.
 */
export const isEmbeddedMobileWebView = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  const ua = navigator.userAgent || '';
  const isAndroidWv = /Android/i.test(ua) && /; wv\)|Version\/\d+\.\d+\s+Chrome/i.test(ua);
  const isIosWv = /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua);
  return isAndroidWv || isIosWv || Boolean(window.ReactNativeWebView);
};

const tryLoadReactNativeGoogleSignin = async (): Promise<ReactNativeGoogleSigninModule | null> => {
  if (typeof window !== 'undefined' && window.GoogleSignin) {
    return window.GoogleSignin;
  }
  // Only attempt dynamic native module import inside a React Native runtime
  const isReactNativeRuntime =
    typeof navigator !== 'undefined' &&
    (navigator as unknown as { product?: string }).product === 'ReactNative';
  if (!isReactNativeRuntime) {
    return null;
  }
  try {
    const dynamicImport = new Function('specifier', 'return import(specifier)') as (
      specifier: string
    ) => Promise<{ GoogleSignin?: ReactNativeGoogleSigninModule }>;
    const mod = await dynamicImport('@react-native-google-signin/google-signin');
    return mod?.GoogleSignin || null;
  } catch {
    return null;
  }
};

const requestTokenFromAndroidBridge = (
  bridge: AndroidNativeAuthBridge,
  webClientId: string
): Promise<{ idToken?: string; accessToken?: string }> => {
  return new Promise((resolve, reject) => {
    const requestId = `nugget_auth_${Date.now()}`;
    if (!window.__nuggetNativeAuthCallbacks) {
      window.__nuggetNativeAuthCallbacks = {};
    }
    const timeout = window.setTimeout(() => {
      if (window.__nuggetNativeAuthCallbacks?.[requestId]) {
        delete window.__nuggetNativeAuthCallbacks[requestId];
      }
      reject(new Error('Native Google Sign-In timed out.'));
    }, 60000);

    window.__nuggetNativeAuthCallbacks[requestId] = {
      resolve: (payload) => {
        window.clearTimeout(timeout);
        delete window.__nuggetNativeAuthCallbacks?.[requestId];
        resolve(payload);
      },
      reject: (err) => {
        window.clearTimeout(timeout);
        delete window.__nuggetNativeAuthCallbacks?.[requestId];
        reject(err);
      },
    };

    try {
      bridge.signIn(webClientId, requestId);
    } catch (err) {
      window.clearTimeout(timeout);
      delete window.__nuggetNativeAuthCallbacks?.[requestId];
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
};

const requestTokenFromReactNativeWebView = (
  webClientId: string
): Promise<{ idToken?: string; accessToken?: string }> => {
  return new Promise((resolve, reject) => {
    if (!window.ReactNativeWebView?.postMessage) {
      reject(new Error('ReactNativeWebView bridge unavailable.'));
      return;
    }

    const requestId = `rn_google_auth_${Date.now()}`;
    const cleanup = () => {
      window.removeEventListener('message', onMessage as EventListener);
      document.removeEventListener('message', onMessage as EventListener);
      window.clearTimeout(timeout);
    };

    const onMessage = (event: MessageEvent) => {
      try {
        const raw = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!raw || raw.type !== 'GOOGLE_SIGN_IN_RESULT') return;
        if (raw.requestId && raw.requestId !== requestId) return;
        cleanup();
        if (raw.error) {
          reject(new Error(String(raw.error)));
          return;
        }
        resolve({
          idToken: raw.idToken,
          accessToken: raw.accessToken,
        });
      } catch {
        // Ignore unrelated postMessage payloads
      }
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('Native Google Sign-In cancelled or timed out.'));
    }, 60000);

    window.addEventListener('message', onMessage as EventListener);
    document.addEventListener('message', onMessage as EventListener);

    window.ReactNativeWebView.postMessage(
      JSON.stringify({
        type: 'GOOGLE_SIGN_IN',
        requestId,
        webClientId,
        offlineAccess: true,
      })
    );
  });
};

/**
 * Exchanges a Google ID token and/or OAuth access token directly with Firebase Auth
 * via signInWithCredential — completely avoiding Firebase's web signInWithPopup
 * /__/auth/handler and eliminating reCAPTCHA bicycle verification challenges.
 */
export const signInFirebaseWithGoogleTokens = async (
  auth: Auth,
  tokens: { idToken?: string | null; accessToken?: string | null }
): Promise<UserCredential> => {
  if (!tokens.idToken && !tokens.accessToken) {
    throw new Error('Missing Google ID token or access token.');
  }
  const credential = GoogleAuthProvider.credential(
    tokens.idToken ?? null,
    tokens.accessToken ?? null
  );
  return await signInWithCredential(auth, credential);
};

/**
 * Performs Native Google Sign-In (Android Credential Manager bridge, React Native GoogleSignin SDK,
 * Capacitor native auth plugin, or ReactNativeWebView) and signs into Firebase
 * using GoogleAuthProvider.credential(...) + signInWithCredential(auth, credential).
 */
export const signInWithNativeGoogleSdk = async (
  auth: Auth
): Promise<NativeGoogleSignInProfile> => {
  const webClientId = getGoogleWebClientId();
  if (!webClientId) {
    throw new Error('Google Web Client ID is missing in Firebase configuration.');
  }

  // Always clear any cached native Google session first so the OS shows the full account chooser
  await signOutNativeGoogleSdk();

  // 1. @react-native-google-signin/google-signin Native SDK
  const rnGoogleSignin = await tryLoadReactNativeGoogleSignin();
  if (rnGoogleSignin) {
    rnGoogleSignin.configure({
      webClientId,
      offlineAccess: true,
    });
    if (typeof rnGoogleSignin.hasPlayServices === 'function') {
      await rnGoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    const signInResponse = await rnGoogleSignin.signIn();
    const idToken = signInResponse?.data?.idToken ?? signInResponse?.idToken;
    if (!idToken) {
      throw new Error('Google Sign-In cancelled or did not return an idToken.');
    }
    const credential = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, credential);
    const rnUser = signInResponse?.data?.user ?? signInResponse?.user;
    return {
      uid: result.user.uid,
      name: result.user.displayName || rnUser?.name || 'Google User',
      email: result.user.email || rnUser?.email || 'user@gmail.com',
      avatar: result.user.photoURL || rnUser?.photo || undefined,
    };
  }

  // 3. Android Native Credential Manager JavascriptInterface (AuthManager.kt)
  const androidBridge =
    typeof window !== 'undefined'
      ? window.NuggetNativeAuth || window.AndroidGoogleAuth
      : undefined;
  if (androidBridge) {
    const tokens = await requestTokenFromAndroidBridge(androidBridge, webClientId);
    const result = await signInFirebaseWithGoogleTokens(auth, tokens);
    return {
      uid: result.user.uid,
      name: result.user.displayName || 'Google User',
      email: result.user.email || 'user@gmail.com',
      avatar: result.user.photoURL || undefined,
    };
  }

  // 4. Other Capacitor Native Plugins fallback (FirebaseAuthentication / legacy bridge)
  if (Capacitor.isNativePlatform()) {
    const plugins = getCapacitorPlugins();
    if (plugins.FirebaseAuthentication) {
      const res = await plugins.FirebaseAuthentication.signInWithGoogle({
        scopes: ['email', 'profile'],
        useCredentialManager: true,
      });
      const result = await signInFirebaseWithGoogleTokens(auth, {
        idToken: res.credential?.idToken,
        accessToken: res.credential?.accessToken,
      });
      return {
        uid: result.user.uid,
        name: result.user.displayName || 'Google User',
        email: result.user.email || 'user@gmail.com',
        avatar: result.user.photoURL || undefined,
      };
    }

    if (plugins.GoogleAuth) {
      if (!legacyGoogleAuthInitialized && plugins.GoogleAuth.initialize) {
        await plugins.GoogleAuth.initialize({
          clientId: webClientId,
          scopes: ['profile', 'email'],
          grantOfflineAccess: true,
        });
        legacyGoogleAuthInitialized = true;
      }
      const capRes = await plugins.GoogleAuth.signIn({
        serverClientId: webClientId,
        scopes: ['email', 'profile'],
      });
      const result = await signInFirebaseWithGoogleTokens(auth, {
        idToken: capRes.authentication?.idToken ?? capRes.idToken,
        accessToken: capRes.authentication?.accessToken ?? capRes.accessToken,
      });
      return {
        uid: result.user.uid,
        name: result.user.displayName || 'Google User',
        email: result.user.email || 'user@gmail.com',
        avatar: result.user.photoURL || undefined,
      };
    }
  }

  // 5. React Native WebView postMessage bridge
  if (typeof window !== 'undefined' && window.ReactNativeWebView?.postMessage) {
    const tokens = await requestTokenFromReactNativeWebView(webClientId);
    const result = await signInFirebaseWithGoogleTokens(auth, tokens);
    return {
      uid: result.user.uid,
      name: result.user.displayName || 'Google User',
      email: result.user.email || 'user@gmail.com',
      avatar: result.user.photoURL || undefined,
    };
  }

  throw new Error('No native Google Sign-In bridge found in current environment.');
};

const requestSignOutFromAndroidBridge = async (
  bridge: AndroidNativeAuthBridge | undefined
): Promise<void> => {
  if (!bridge) return;
  if (typeof bridge.signOutAsync === 'function' && typeof window !== 'undefined') {
    await new Promise<void>((resolve) => {
      const requestId = `nugget_signout_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      if (!window.__nuggetNativeAuthCallbacks) {
        window.__nuggetNativeAuthCallbacks = {};
      }
      const timeout = window.setTimeout(() => {
        if (window.__nuggetNativeAuthCallbacks?.[requestId]) {
          delete window.__nuggetNativeAuthCallbacks[requestId];
        }
        resolve();
      }, 1500);

      window.__nuggetNativeAuthCallbacks[requestId] = {
        resolve: () => {
          window.clearTimeout(timeout);
          delete window.__nuggetNativeAuthCallbacks?.[requestId];
          resolve();
        },
        reject: () => {
          window.clearTimeout(timeout);
          delete window.__nuggetNativeAuthCallbacks?.[requestId];
          resolve();
        },
      };

      try {
        bridge.signOutAsync?.(requestId);
      } catch {
        window.clearTimeout(timeout);
        delete window.__nuggetNativeAuthCallbacks?.[requestId];
        bridge.signOut?.();
        resolve();
      }
    });
    return;
  }

  bridge.signOut?.();
};

/**
 * Signs out of any active Native Google Sign-In session and revokes access so the
 * user is always presented with the direct Google account picker on next login.
 */
export const signOutNativeGoogleSdk = async (): Promise<void> => {
  try {
    const rnGoogleSignin = await tryLoadReactNativeGoogleSignin();
    if (rnGoogleSignin?.revokeAccess) {
      await rnGoogleSignin.revokeAccess().catch(() => {});
    }
    if (rnGoogleSignin?.signOut) {
      await rnGoogleSignin.signOut();
    }
  } catch {
    // Ignore native sign-out cleanup errors
  }

  try {
    if (typeof window !== 'undefined') {
      await requestSignOutFromAndroidBridge(window.NuggetNativeAuth);
      if (window.AndroidGoogleAuth && window.AndroidGoogleAuth !== window.NuggetNativeAuth) {
        await requestSignOutFromAndroidBridge(window.AndroidGoogleAuth);
      }
      if (window.ReactNativeWebView?.postMessage) {
        window.ReactNativeWebView.postMessage(
          JSON.stringify({ type: 'GOOGLE_SIGN_OUT' })
        );
      }
    }
  } catch {
    // Ignore WebView bridge cleanup errors
  }

  try {
    if (Capacitor.isNativePlatform()) {
      const plugins = getCapacitorPlugins();
      await plugins.GoogleAuth?.signOut?.();
      await plugins.FirebaseAuthentication?.signOut?.();
    }
  } catch {
    // Ignore Capacitor sign-out cleanup errors
  }
};
