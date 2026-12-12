import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const CUSTOM_CONFIG_KEY = 'etrash_custom_firebase_config_v1';
const DB_STATUS_KEY = 'etrash_db_status_v1'; // 'ok' | 'deactivated' | 'unknown'

// Project: e-trash-fc2e2 (active project)
const DEFAULT_FIREBASE_CONFIG = {
  apiKey:         import.meta.env.VITE_FIREBASE_API_KEY         || 'AIzaSyBogIxwphBl5nsgRRplkqRxjufa8xwb1GM',
  authDomain:     import.meta.env.VITE_FIREBASE_AUTH_DOMAIN     || 'e-trash-fc2e2.firebaseapp.com',
  databaseURL:    import.meta.env.VITE_FIREBASE_DATABASE_URL    || 'https://e-trash-fc2e2-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId:      import.meta.env.VITE_FIREBASE_PROJECT_ID      || 'e-trash-fc2e2',
  storageBucket:  import.meta.env.VITE_FIREBASE_STORAGE_BUCKET  || 'e-trash-fc2e2.firebasestorage.app',
  appId:          import.meta.env.VITE_FIREBASE_APP_ID          || '1:723358242844:web:1fadc2e485c50ad6fa67d9',
};

/** Mark database as deactivated/unavailable so the app can auto-fall back to demo mode */
export function markDatabaseDeactivated() {
  try { localStorage.setItem(DB_STATUS_KEY, 'deactivated'); } catch { /* noop */ }
}
export function markDatabaseOk() {
  try { localStorage.setItem(DB_STATUS_KEY, 'ok'); } catch { /* noop */ }
}
export function isDatabaseDeactivated() {
  try { return localStorage.getItem(DB_STATUS_KEY) === 'deactivated'; } catch { return false; }
}

export function getCustomFirebaseConfig() {
  try {
    const raw = localStorage.getItem(CUSTOM_CONFIG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getActiveFirebaseConfig() {
  return getCustomFirebaseConfig() || DEFAULT_FIREBASE_CONFIG;
}

export function saveCustomFirebaseConfig(nextConfig) {
  const cleaned = {
    apiKey: String(nextConfig.apiKey || '').trim(),
    authDomain: String(nextConfig.authDomain || '').trim(),
    databaseURL: String(nextConfig.databaseURL || '').trim(),
    projectId: String(nextConfig.projectId || '').trim(),
    storageBucket: String(nextConfig.storageBucket || '').trim(),
    appId: String(nextConfig.appId || '').trim(),
  };
  if (!cleaned.apiKey || !cleaned.projectId || !cleaned.databaseURL) {
    throw new Error('API Key, Project ID, and Database URL are required.');
  }
  localStorage.setItem(CUSTOM_CONFIG_KEY, JSON.stringify(cleaned));
  return getFirebaseServices();
}

export function resetCustomFirebaseConfig() {
  localStorage.removeItem(CUSTOM_CONFIG_KEY);
  return getFirebaseServices();
}

export function getFirebaseServices() {
  const config = getActiveFirebaseConfig();
  const appName = `etrash:${config.projectId}:${config.apiKey.slice(-6)}`;
  const existing = getApps().find((a) => a.name === appName);
  const app = existing ? getApp(appName) : initializeApp(config, appName);

  return {
    app,
    auth: getAuth(app),
    database: getDatabase(app),
    storage: getStorage(app),
    config,
    isCustomOverride: Boolean(getCustomFirebaseConfig()),
  };
}
