"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator, type Firestore } from "firebase/firestore";
import { getAuth, connectAuthEmulator, type Auth } from "firebase/auth";
import { getStorage, connectStorageEmulator, type FirebaseStorage } from "firebase/storage";

const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === "true";

// With emulators, always use the local demo project so test data never touches the live one.
const config = useEmulators
  ? { apiKey: "demo-key", projectId: "demo-gcube", storageBucket: "demo-gcube.appspot.com", authDomain: "demo-gcube.firebaseapp.com" } as Record<string, string | undefined>
  : {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    };

export const firebaseConfigured = Boolean(config.apiKey && config.projectId);

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;
let storage: FirebaseStorage | undefined;

export function getFirebaseApp(): FirebaseApp {
  if (!firebaseConfigured) {
    throw new Error("Firebase is not configured. Copy .env.example to .env.local and fill in your project's web config.");
  }
  if (!app) app = getApps()[0] ?? initializeApp(config);
  return app;
}

export function getDb(): Firestore {
  if (!db) {
    db = getFirestore(getFirebaseApp());
    if (useEmulators) connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return db;
}

export function getAuthClient(): Auth {
  if (!auth) {
    auth = getAuth(getFirebaseApp());
    if (useEmulators) connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}

export function getStorageClient(): FirebaseStorage {
  if (!storage) {
    storage = getStorage(getFirebaseApp());
    if (useEmulators) connectStorageEmulator(storage, "127.0.0.1", 9199);
  }
  return storage;
}

/** Google Analytics 4 via Firebase Analytics — only when a measurement ID is configured. */
let analyticsPromise: Promise<import("firebase/analytics").Analytics | null> | null = null;
export function getAnalyticsClient() {
  if (typeof window === "undefined" || !config.measurementId || useEmulators || !firebaseConfigured) {
    return Promise.resolve(null);
  }
  if (!analyticsPromise) {
    analyticsPromise = import("firebase/analytics").then(async ({ getAnalytics, isSupported }) =>
      (await isSupported()) ? getAnalytics(getFirebaseApp()) : null,
    ).catch(() => null);
  }
  return analyticsPromise;
}
