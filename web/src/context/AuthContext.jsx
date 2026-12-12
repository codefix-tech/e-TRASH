import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { getFirebaseServices } from '../services/firebaseConfig';
import {
  fetchProfile,
  fetchUserActivity,
  getCollectionStatus,
  logoutUser,
  markCollectionVerified,
} from '../services/etrashService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);   // { uid, name, role, wardNo, houseNo, … }
  const [loading, setLoading] = useState(true);
  const [collectionStatus, setCollectionStatus] = useState({
    markedByCollector: false, collectorTime: null, verifiedByUser: false,
  });
  const [activity, setActivity] = useState({ complaints: [], closures: [], feedbacks: [] });
  const [toast, setToast]       = useState(null);

  /* ── Toast ── */
  const showToast = useCallback((message, type = 'default') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast((p) => (p && Date.now() - p.id >= 2900 ? null : p)), 3000);
  }, []);

  /* ── Activity refresh ── */
  const refreshActivity = useCallback(async (targetUser = user) => {
    if (!targetUser?.houseNo || targetUser.role === 'admin') return;
    try {
      const next = await fetchUserActivity({ houseNo: targetUser.houseNo, uid: targetUser.uid });
      setActivity(next);
    } catch { /* keep current */ }
  }, [user]);

  /* ── Firebase auth listener ── */
  useEffect(() => {
    const { auth } = getFirebaseServices();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await fetchProfile(fbUser.uid);
          setUser(profile);
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  /* ── Collection status + activity once logged in ── */
  useEffect(() => {
    if (!user?.houseNo || user.role === 'admin') return;
    const unsub = getCollectionStatus({ houseNo: user.houseNo }, setCollectionStatus);
    refreshActivity(user);
    return unsub;
  }, [user?.uid, user?.houseNo, user?.role]);

  const verifyTodayCollection = async () => {
    if (!user?.houseNo) return;
    const updated = await markCollectionVerified({ houseNo: user.houseNo });
    setCollectionStatus(updated);
    showToast(`Collection verified for House ${user.houseNo}! ✅`, 'success');
  };

  const signOut = async () => {
    await logoutUser();
    setUser(null);
    setActivity({ complaints: [], closures: [], feedbacks: [] });
    showToast('Signed out successfully');
  };

  return (
    <AuthContext.Provider value={{
      user, setUser, loading,
      collectionStatus, verifyTodayCollection,
      activity, refreshActivity,
      signOut, toast, showToast,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
