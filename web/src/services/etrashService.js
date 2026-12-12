import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { get, onValue, push, ref, remove, set, update } from 'firebase/database';
import { getFirebaseServices } from './firebaseConfig';

// ─────────────────────────────────────────────
//  Utilities
// ─────────────────────────────────────────────

export function formatTodayKey() {
  const now = new Date();
  const dd   = String(now.getDate()).padStart(2, '0');
  const mm   = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function generateHousesForWard(ward) {
  const wardNum = Number(ward) || 1;
  return Array.from({ length: 30 }, (_, i) => String(wardNum * 100 + i + 1));
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function toEmail(mobile) {
  const clean = mobile.trim();
  return clean.includes('@') ? clean : `${clean}@xyz.com`;
}

// ─────────────────────────────────────────────
//  Dehradun geo data
// ─────────────────────────────────────────────

export const DEHRADUN_CENTER = [30.3165, 78.0322];

export const DEHRADUN_WARDS = {
  '1':  { Name: 'Ramesh Kumar',   Mobile: '9811223344', ID: 'DDN-01', area: 'Clock Tower / Rajpur Road',   Latitude: 30.3244, Longitude: 78.0419 },
  '2':  { Name: 'Suresh Rawat',   Mobile: '9811223355', ID: 'DDN-02', area: 'Jakhan / Rajpur',              Latitude: 30.3656, Longitude: 78.0706 },
  '3':  { Name: 'Mahesh Bisht',   Mobile: '9811223366', ID: 'DDN-03', area: 'Ballupur / Chakrata Road',    Latitude: 30.3317, Longitude: 78.0112 },
  '4':  { Name: 'Vikram Negi',    Mobile: '9811223377', ID: 'DDN-04', area: 'Prem Nagar / IMA',            Latitude: 30.3347, Longitude: 77.9602 },
  '5':  { Name: 'Anil Joshi',     Mobile: '9811223388', ID: 'DDN-05', area: 'ISBT / Clement Town',         Latitude: 30.2877, Longitude: 77.9979 },
  '6':  { Name: 'Deepak Chauhan', Mobile: '9811223399', ID: 'DDN-06', area: 'Nehru Colony / Dharampur',    Latitude: 30.3046, Longitude: 78.0485 },
  '7':  { Name: 'Prakash Pant',   Mobile: '9811223400', ID: 'DDN-07', area: 'Sahastradhara Road',          Latitude: 30.3518, Longitude: 78.0844 },
  '8':  { Name: 'Rajesh Thapa',   Mobile: '9811223411', ID: 'DDN-08', area: 'Raipur / Ring Road',          Latitude: 30.3125, Longitude: 78.0938 },
  '9':  { Name: 'Harish Bora',    Mobile: '9811223422', ID: 'DDN-09', area: 'Patel Nagar / Railway Station',Latitude: 30.3122, Longitude: 78.0309 },
  '10': { Name: 'Naveen Kandari', Mobile: '9811223433', ID: 'DDN-10', area: 'Vasant Vihar / Indira Nagar', Latitude: 30.3198, Longitude: 78.0064 },
};

// ─────────────────────────────────────────────
//  Error translation
// ─────────────────────────────────────────────

export function translateFirebaseError(err) {
  const code = err?.code || '';
  const map = {
    'auth/email-already-in-use':   'This mobile number is already registered. Please sign in instead.',
    'auth/user-not-found':         'No account found for this mobile number. Please register first.',
    'auth/wrong-password':         'Incorrect password. Please try again.',
    'auth/invalid-credential':     'Incorrect mobile number or password.',
    'auth/invalid-email':          'Invalid mobile number format.',
    'auth/weak-password':          'Password must be at least 6 characters.',
    'auth/too-many-requests':      'Too many failed attempts. Please wait a few minutes.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'auth/user-disabled':          'This account has been disabled. Contact admin.',
    'auth/operation-not-allowed':  'Email/password sign-in not enabled in Firebase Console.',
  };
  if (map[code]) return map[code];
  const msg = String(err?.message || err || '')
    .replace(/^Firebase:\s*/i, '')
    .replace(/\s*\(auth\/[^)]+\)\s*\.?$/, '')
    .trim();
  return msg || 'Something went wrong. Please try again.';
}

// ─────────────────────────────────────────────
//  Auth — User
// ─────────────────────────────────────────────

export async function loginUser({ mobile, password }) {
  const email = toEmail(mobile);
  const { auth } = getFirebaseServices();
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return fetchProfile(cred.user.uid);
}

export async function fileToCompressedDataUrl(file, maxSize = 180) {
  const raw = await fileToDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

export async function registerUser({ name, mobile, password, wardNo, houseNo, avatarFile }) {
  const email = toEmail(mobile);
  const { auth, database } = getFirebaseServices();
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const uid  = cred.user.uid;

  let avatarUrl = '';
  if (avatarFile) {
    try {
      avatarUrl = await fileToCompressedDataUrl(avatarFile);
    } catch {
      avatarUrl = '';
    }
  }

  await set(ref(database, `Users/${uid}`), {
    name: name.trim(),
    mobile: email,
    wardNo: String(wardNo),
    houseNo: String(houseNo),
    password,
    role: 'user',
    avatarUrl,
    createdAt: Date.now(),
  });

  return {
    uid,
    name: name.trim(),
    mobile: email,
    phoneDisplay: mobile.trim().replace('@xyz.com', ''),
    wardNo: String(wardNo),
    houseNo: String(houseNo),
    password,
    role: 'user',
    avatarUrl,
  };
}

// ─────────────────────────────────────────────
//  Auth — Admin
// ─────────────────────────────────────────────

export async function loginAdmin({ mobile, password }) {
  const email = toEmail(mobile);
  const { auth } = getFirebaseServices();
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await fetchProfile(cred.user.uid);
  if (profile.role !== 'admin') {
    // Sign out immediately — not an admin
    await firebaseSignOut(auth);
    throw new Error('Access denied. This account does not have admin privileges.');
  }
  return profile;
}

// ─────────────────────────────────────────────
//  Profile
// ─────────────────────────────────────────────

export async function fetchProfile(uid) {
  const { database } = getFirebaseServices();
  const snap = await get(ref(database, `Users/${uid}`));
  const val  = snap.val() || {};

  const mobile = val.mobile || '';
  return {
    uid,
    name:         val.name  || 'Resident',
    mobile,
    phoneDisplay: mobile.includes('@') ? mobile.split('@')[0] : mobile,
    wardNo:       String(val.wardNo  || '1'),
    houseNo:      String(val.houseNo || '101'),
    password:     val.password || '',
    role:         val.role  || 'user',
    avatarUrl:    val.avatarUrl || '',
  };
}

// Keep old name as alias used by AuthContext
export const fetchFirebaseProfile = fetchProfile;

export async function logoutUser() {
  const { auth } = getFirebaseServices();
  await firebaseSignOut(auth);
}

export async function updateProfile({ uid, name, wardNo, houseNo, phoneDisplay, password, avatarFile }) {
  const { database } = getFirebaseServices();
  const updates = {
    name: name.trim(),
    houseNo: String(houseNo),
    mobile: toEmail(phoneDisplay),
    password,
    wardNo: String(wardNo),
  };
  if (avatarFile) {
    try {
      updates.avatarUrl = await fileToCompressedDataUrl(avatarFile);
    } catch {
      // Ignore image error
    }
  }
  await update(ref(database, `Users/${uid}`), updates);
  return fetchProfile(uid);
}

// ─────────────────────────────────────────────
//  Complaints
// ─────────────────────────────────────────────

export async function fetchUserActivity({ houseNo, uid }) {
  const { database } = getFirebaseServices();
  const [cmpSnap, legCmpSnap, clsSnap, legClsSnap, fbSnap, legFbSnap] = await Promise.all([
    get(ref(database, `Complaints/${houseNo}`)),
    get(ref(database, `Complaint/${houseNo}`)),
    get(ref(database, `ClosuresList/${houseNo}`)),
    get(ref(database, `Closures/${houseNo}`)),
    get(ref(database, `FeedbacksList/${uid}`)),
    get(ref(database, `Feedbacks/${uid}`)),
  ]);

  const toArr = (snap) =>
    snap.exists()
      ? Object.entries(snap.val()).map(([id, v]) => ({ id, ...v })).reverse()
      : [];

  const complaints = toArr(cmpSnap);
  if (!complaints.length && legCmpSnap.exists() && typeof legCmpSnap.val() === 'string') {
    complaints.push({ id: 'legacy', houseNo, category: 'General', priority: 'Normal', details: legCmpSnap.val(), status: 'Registered', createdAt: 'Synced' });
  }

  const closures = toArr(clsSnap);
  if (!closures.length && legClsSnap.exists() && typeof legClsSnap.val() === 'string') {
    closures.push({ id: 'legacy', houseNo, details: legClsSnap.val(), createdAt: 'Synced' });
  }

  const feedbacks = toArr(fbSnap);
  if (!feedbacks.length && legFbSnap.exists() && typeof legFbSnap.val() === 'string') {
    feedbacks.push({ id: 'legacy', uid, rating: 5, tags: [], details: legFbSnap.val(), createdAt: 'Synced' });
  }

  return { complaints, closures, feedbacks };
}

export async function submitComplaint({ houseNo, category, priority, details }) {
  const clean = details.trim();
  if (!clean) throw new Error('Please enter complaint details.');
  const entry = { houseNo: String(houseNo), category: category || 'Missed Pickup', priority: priority || 'Normal', details: clean, status: 'Registered', createdAt: new Date().toLocaleString() };
  const { database } = getFirebaseServices();
  await set(ref(database, `Complaint/${houseNo}`), `[${entry.category}] ${clean}`);
  const r = push(ref(database, `Complaints/${houseNo}`));
  await set(r, entry);
  return { id: r.key, ...entry };
}

export async function updateComplaintStatus({ houseNo, id, status }) {
  const { database } = getFirebaseServices();
  if (id !== 'legacy') await update(ref(database, `Complaints/${houseNo}/${id}`), { status });
}

export async function deleteComplaint({ houseNo, id }) {
  const { database } = getFirebaseServices();
  if (id === 'legacy') await remove(ref(database, `Complaint/${houseNo}`));
  else await remove(ref(database, `Complaints/${houseNo}/${id}`));
}

export async function submitClosure({ houseNo, fromDate, toDate, details }) {
  const clean = details.trim();
  if (!clean) throw new Error('Please enter closure information.');
  const entry = { houseNo: String(houseNo), fromDate: fromDate || '', toDate: toDate || '', details: clean, createdAt: new Date().toLocaleString() };
  const { database } = getFirebaseServices();
  await set(ref(database, `Closures/${houseNo}`), clean);
  const r = push(ref(database, `ClosuresList/${houseNo}`));
  await set(r, entry);
  return { id: r.key, ...entry };
}

export async function deleteClosure({ houseNo, id }) {
  const { database } = getFirebaseServices();
  if (id === 'legacy') await remove(ref(database, `Closures/${houseNo}`));
  else await remove(ref(database, `ClosuresList/${houseNo}/${id}`));
}

export async function submitFeedback({ uid, rating, tags, details }) {
  const clean = details.trim();
  if (!clean) throw new Error('Please enter your feedback.');
  const entry = { uid, rating: Number(rating) || 5, tags: tags || [], details: clean, createdAt: new Date().toLocaleString() };
  const { database } = getFirebaseServices();
  await set(ref(database, `Feedbacks/${uid}`), clean);
  const r = push(ref(database, `FeedbacksList/${uid}`));
  await set(r, entry);
  return { id: r.key, ...entry };
}

// ─────────────────────────────────────────────
//  Collection / Two-way Verification
// ─────────────────────────────────────────────

export function getCollectionStatus({ houseNo }, callback) {
  const todayKey = formatTodayKey();
  const { database } = getFirebaseServices();
  const colRef = ref(database, `Collection/${todayKey}/${houseNo}`);
  return onValue(colRef, (snap) => {
    if (snap.exists()) {
      callback({ markedByCollector: true, collectorTime: 'Today', verifiedByUser: Boolean(snap.val()?.verifiedByUser) });
    } else {
      callback({ markedByCollector: false, collectorTime: null, verifiedByUser: false });
    }
  });
}

export async function markCollectionVerified({ houseNo }) {
  const todayKey = formatTodayKey();
  const { database } = getFirebaseServices();
  await set(ref(database, `Collection/${todayKey}/${houseNo}/verifiedByUser`), true);
  return { markedByCollector: true, verifiedByUser: true };
}

// ─────────────────────────────────────────────
//  Collector tracking
// ─────────────────────────────────────────────

export function subscribeCollectorLocation({ wardNo }, callback) {
  const { database } = getFirebaseServices();
  const locRef = ref(database, `Location/${wardNo}`);
  return onValue(locRef, (snap) => {
    if (!snap.exists()) { callback(null); return; }
    const data = snap.val();
    callback({
      name: data.Name || '---',
      mobile: data.Mobile || '---',
      id: data.ID || '---',
      latitude: data.Latitude ? Number(data.Latitude) : null,
      longitude: data.Longitude ? Number(data.Longitude) : null,
      avatarUrl: data.avatarUrl || '',
    });
  });
}

// ─────────────────────────────────────────────
//  ADMIN — All complaints across all wards
// ─────────────────────────────────────────────

export async function fetchAllComplaints() {
  const { database } = getFirebaseServices();
  const snap = await get(ref(database, 'Complaints'));
  if (!snap.exists()) return [];
  const all = [];
  snap.forEach((houseSnap) => {
    houseSnap.forEach((item) => {
      all.push({ id: item.key, houseNo: houseSnap.key, ...item.val() });
    });
  });
  return all.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
}

export async function fetchAllFeedbacks() {
  const { database } = getFirebaseServices();
  const snap = await get(ref(database, 'FeedbacksList'));
  if (!snap.exists()) return [];
  const all = [];
  snap.forEach((userSnap) => {
    userSnap.forEach((item) => {
      all.push({ id: item.key, uid: userSnap.key, ...item.val() });
    });
  });
  return all.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
}

export async function fetchAllUsers() {
  const { database } = getFirebaseServices();
  const snap = await get(ref(database, 'Users'));
  if (!snap.exists()) return [];
  return Object.entries(snap.val()).map(([uid, v]) => ({ uid, ...v }));
}

export async function fetchCollectionSummaryToday() {
  const todayKey = formatTodayKey();
  const { database } = getFirebaseServices();
  const snap = await get(ref(database, `Collection/${todayKey}`));
  if (!snap.exists()) return { total: 0, verified: 0, pending: 0 };
  let total = 0, verified = 0;
  snap.forEach((h) => {
    total++;
    if (h.val()?.verifiedByUser) verified++;
  });
  return { total, verified, pending: total - verified };
}

export async function adminUpdateComplaintStatus({ houseNo, id, status }) {
  const { database } = getFirebaseServices();
  await update(ref(database, `Complaints/${houseNo}/${id}`), { status, updatedAt: new Date().toLocaleString() });
}

export async function adminMarkCollectionDone({ houseNo }) {
  const todayKey = formatTodayKey();
  const { database } = getFirebaseServices();
  await set(ref(database, `Collection/${todayKey}/${houseNo}`), {
    markedByCollector: true,
    collectorTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    verifiedByUser: false,
    markedAt: Date.now(),
  });
}

export async function adminUpdateCollectorLocation({ wardNo, latitude, longitude }) {
  const { database } = getFirebaseServices();
  await update(ref(database, `Location/${wardNo}`), { Latitude: latitude, Longitude: longitude, updatedAt: Date.now() });
}

export function listenAllComplaints(callback) {
  const { database } = getFirebaseServices();
  return onValue(ref(database, 'Complaints'), (snap) => {
    if (!snap.exists()) { callback([]); return; }
    const all = [];
    snap.forEach((hSnap) => {
      hSnap.forEach((item) => {
        all.push({ id: item.key, houseNo: hSnap.key, ...item.val() });
      });
    });
    callback(all.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)));
  });
}
