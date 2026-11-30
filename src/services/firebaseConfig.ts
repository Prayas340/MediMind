import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuthModule from 'firebase/auth';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  Persistence,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  Unsubscribe,
  User,
} from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const REMOTE_FIREBASE_CLIENT_CONFIG_URL =
  'https://medimind-7737d.web.app/firebase-client.json';

interface FirebaseClientConfigPayload {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  googleWebClientId?: string;
}

const firebaseEnvConfig: FirebaseClientConfigPayload = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() || '',
};

let resolvedGoogleWebClientId =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '';

function hasValidClientConfig(cfg: FirebaseClientConfigPayload): boolean {
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

export const isFirebaseConfigured = hasValidClientConfig(firebaseEnvConfig);

export const isGoogleSignInConfigured = Boolean(
  isFirebaseConfigured && (Platform.OS === 'web' || resolvedGoogleWebClientId)
);

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firebaseDb: Firestore | null = null;
let googleConfigured = false;
let initPromise: Promise<Auth | null> | null = null;

function initWithClientConfig(cfg: FirebaseClientConfigPayload): Auth | null {
  if (!hasValidClientConfig(cfg)) {
    return null;
  }

  if (firebaseAuth) {
    return firebaseAuth;
  }

  if (cfg.googleWebClientId && !resolvedGoogleWebClientId) {
    resolvedGoogleWebClientId = cfg.googleWebClientId;
  }

  firebaseApp =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          apiKey: cfg.apiKey,
          authDomain: cfg.authDomain,
          projectId: cfg.projectId,
          storageBucket: cfg.storageBucket,
          messagingSenderId: cfg.messagingSenderId,
          appId: cfg.appId,
        });

  if (Platform.OS === 'web') {
    firebaseAuth = getAuth(firebaseApp);
    void getRedirectResult(firebaseAuth).catch(() => null);
  } else {
    try {
      const getRNPersistence = (
        FirebaseAuthModule as unknown as {
          getReactNativePersistence?: (
            storage: typeof AsyncStorage
          ) => Persistence;
        }
      ).getReactNativePersistence;

      firebaseAuth = getRNPersistence
        ? initializeAuth(firebaseApp, {
            persistence: getRNPersistence(AsyncStorage),
          })
        : getAuth(firebaseApp);
    } catch {
      firebaseAuth = getAuth(firebaseApp);
    }
  }

  firebaseDb = getFirestore(firebaseApp);
  auth = firebaseAuth;
  db = firebaseDb;
  return firebaseAuth;
}

export let auth: Auth | null = null;
export let db: Firestore | null = null;

if (hasValidClientConfig(firebaseEnvConfig)) {
  initWithClientConfig(firebaseEnvConfig);
}

export function getFirestoreDb(): Firestore | null {
  return firebaseDb;
}

export async function ensureFirebaseInitialized(): Promise<Auth | null> {
  if (firebaseAuth) {
    return firebaseAuth;
  }

  if (hasValidClientConfig(firebaseEnvConfig)) {
    return initWithClientConfig(firebaseEnvConfig);
  }

  if (!initPromise) {
    initPromise = (async () => {
      try {
        const response = await fetch(REMOTE_FIREBASE_CLIENT_CONFIG_URL);
        if (!response.ok) {
          return null;
        }
        const remoteConfig =
          (await response.json()) as Partial<FirebaseClientConfigPayload>;
        const candidate: FirebaseClientConfigPayload = {
          apiKey: remoteConfig.apiKey?.trim() || '',
          authDomain: remoteConfig.authDomain?.trim() || '',
          projectId: remoteConfig.projectId?.trim() || '',
          storageBucket: remoteConfig.storageBucket?.trim() || '',
          messagingSenderId: remoteConfig.messagingSenderId?.trim() || '',
          appId: remoteConfig.appId?.trim() || '',
          googleWebClientId: remoteConfig.googleWebClientId?.trim() || '',
        };
        return initWithClientConfig(candidate);
      } catch {
        return null;
      }
    })();
  }

  return initPromise;
}

export function ensureGoogleSignInConfigured(): void {
  if (Platform.OS === 'web' || googleConfigured || !resolvedGoogleWebClientId) {
    return;
  }
  GoogleSignin.configure({
    webClientId: resolvedGoogleWebClientId,
    offlineAccess: false,
  });
  googleConfigured = true;
}

async function assertAuthInstanceAsync(): Promise<Auth> {
  const instance = await ensureFirebaseInitialized();
  if (!instance) {
    throw new Error(
      'Unable to connect to authentication service right now. Please check your internet connection and retry.'
    );
  }
  return instance;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network unavailable. Check your internet connection and retry.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/unauthorized-domain':
      return 'This domain is awaiting authorization for Google Sign-In. You can sign in immediately with email and password.';
    case '10':
    case 'DEVELOPER_ERROR':
      return 'Google Sign-In configuration mismatch for this app signature. Please reinstall the latest MediMind APK or sign in with email and password.';
    case 'PLAY_SERVICES_NOT_AVAILABLE':
      return 'Google Play Services is unavailable or outdated on this device. Please update Google Play Services or use email sign-in.';
    default:
      return error instanceof Error
        ? error.message
        : 'Authentication failed. Please try again.';
  }
}

export function subscribeToAuthState(
  callback: (user: User | null) => void
): Unsubscribe {
  if (firebaseAuth) {
    return onAuthStateChanged(firebaseAuth, callback);
  }

  let cancelled = false;
  let unsubscribeInner: Unsubscribe = () => {};

  void ensureFirebaseInitialized().then((instance) => {
    if (cancelled) {
      return;
    }
    if (!instance) {
      callback(null);
      return;
    }
    unsubscribeInner = onAuthStateChanged(instance, callback);
  });

  return () => {
    cancelled = true;
    unsubscribeInner();
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const instance = await assertAuthInstanceAsync();
  const credential = await signInWithEmailAndPassword(
    instance,
    email.trim(),
    password
  );
  return credential.user;
}

export async function createAccountWithEmail(
  email: string,
  password: string
): Promise<User> {
  const instance = await assertAuthInstanceAsync();
  const credential = await createUserWithEmailAndPassword(
    instance,
    email.trim(),
    password
  );
  return credential.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const instance = await assertAuthInstanceAsync();
  await sendPasswordResetEmail(instance, email.trim());
}

export async function signInWithGoogle(): Promise<User | null> {
  const instance = await assertAuthInstanceAsync();

  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const result = await signInWithPopup(instance, provider);
      return result.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(instance, provider);
        return null;
      }
      throw error;
    }
  }

  if (!resolvedGoogleWebClientId) {
    throw new Error(
      'Google Sign-In is not configured for this application build.'
    );
  }

  ensureGoogleSignInConfigured();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const signInResult = await GoogleSignin.signIn();

  if (signInResult.type !== 'success') {
    return null;
  }

  const idToken = signInResult.data.idToken;
  if (!idToken) {
    throw new Error('Google Sign-In did not return an ID token.');
  }

  const googleCredential = GoogleAuthProvider.credential(idToken);
  const firebaseCredential = await signInWithCredential(
    instance,
    googleCredential
  );
  return firebaseCredential.user;
}

export async function signOutMediMind(): Promise<void> {
  if (Platform.OS !== 'web' && resolvedGoogleWebClientId) {
    try {
      ensureGoogleSignInConfigured();
      if (GoogleSignin.hasPreviousSignIn()) {
        await GoogleSignin.signOut();
      }
    } catch {
      // Proceed with Firebase signOut even if Google session cleanup fails.
    }
  }

  const instance = await ensureFirebaseInitialized();
  if (instance) {
    await signOut(instance);
  }
}
