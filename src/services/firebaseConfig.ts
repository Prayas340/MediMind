import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuthModule from 'firebase/auth';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  Persistence,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  Unsubscribe,
  User,
} from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseEnvConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() || '',
};

const googleWebClientId =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '';

export const isFirebaseConfigured = Boolean(
  firebaseEnvConfig.apiKey &&
    firebaseEnvConfig.authDomain &&
    firebaseEnvConfig.projectId &&
    firebaseEnvConfig.appId
);

export const isGoogleSignInConfigured = Boolean(
  isFirebaseConfigured && (Platform.OS === 'web' || googleWebClientId)
);

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let googleConfigured = false;

function getOrInitAuth(): Auth | null {
  if (!isFirebaseConfigured) {
    return null;
  }

  if (firebaseAuth) {
    return firebaseAuth;
  }

  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseEnvConfig);

  if (Platform.OS === 'web') {
    firebaseAuth = getAuth(firebaseApp);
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

  return firebaseAuth;
}

export const auth: Auth | null = getOrInitAuth();
export const db: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null;

export function ensureGoogleSignInConfigured(): void {
  if (Platform.OS === 'web' || googleConfigured || !googleWebClientId) {
    return;
  }
  GoogleSignin.configure({
    webClientId: googleWebClientId,
    offlineAccess: false,
  });
  googleConfigured = true;
}

function assertAuthInstance(): Auth {
  const instance = getOrInitAuth();
  if (!instance) {
    throw new Error(
      'Authentication service is unavailable for this build. Ensure Firebase client configuration is provided.'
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
  const instance = getOrInitAuth();
  if (!instance) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(instance, callback);
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const instance = assertAuthInstance();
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
  const instance = assertAuthInstance();
  const credential = await createUserWithEmailAndPassword(
    instance,
    email.trim(),
    password
  );
  return credential.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const instance = assertAuthInstance();
  await sendPasswordResetEmail(instance, email.trim());
}

export async function signInWithGoogle(): Promise<User | null> {
  const instance = assertAuthInstance();

  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(instance, provider);
    return result.user;
  }

  if (!googleWebClientId) {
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
  if (Platform.OS !== 'web' && googleWebClientId) {
    try {
      ensureGoogleSignInConfigured();
      if (GoogleSignin.hasPreviousSignIn()) {
        await GoogleSignin.signOut();
      }
    } catch {
      // Proceed with Firebase signOut even if Google session cleanup fails.
    }
  }

  const instance = getOrInitAuth();
  if (instance) {
    await signOut(instance);
  }
}
