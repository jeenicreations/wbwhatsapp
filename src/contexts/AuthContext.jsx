import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { ADMIN_EMAIL } from '../lib/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(fbUser);
      const emailLower = (fbUser.email || '').trim().toLowerCase();
      const isPrimaryAdmin = emailLower === ADMIN_EMAIL.toLowerCase();

      try {
        const empDoc = await getDoc(doc(db, 'employees', fbUser.uid));
        if (empDoc.exists()) {
          const data = empDoc.data();
          setProfile({
            id: empDoc.id,
            ...data,
            role: isPrimaryAdmin ? 'admin' : data.role || 'employee',
          });
        } else {
          const tokenRes = await fbUser.getIdTokenResult();
          const role =
            isPrimaryAdmin || tokenRes.claims.role === 'admin' ? 'admin' : 'employee';
          setProfile({
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
            email: fbUser.email,
            role,
            isActive: true,
            assignedBrands: role === 'admin' ? ['*'] : [],
          });
        }
      } catch {
        // If Firestore rules/doc aren't initialized yet, still honor verified Firebase Auth admin email
        setProfile({
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Admin',
          email: fbUser.email,
          role: isPrimaryAdmin ? 'admin' : 'employee',
          isActive: true,
          assignedBrands: isPrimaryAdmin ? ['*'] : [],
        });
      } finally {
        setLoading(false);
      }
    });

    return unsub;
  }, []);

  async function login(email, password) {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured. Please check your .env variables.');
    }
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const emailLower = (cred.user.email || '').trim().toLowerCase();
    return {
      user: cred.user,
      isAdmin: emailLower === ADMIN_EMAIL.toLowerCase(),
    };
  }

  async function resetPassword(email) {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  }

  async function logout() {
    if (!auth) return;
    await firebaseSignOut(auth);
  }

  const isAdmin =
    profile?.role === 'admin' ||
    (user?.email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isFirebaseConfigured,
        login,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
