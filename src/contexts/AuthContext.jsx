import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { INITIAL_EMPLOYEES } from '../lib/seedData';

const AuthContext = createContext(null);
const DEMO_SESSION_KEY = 'nexuslead_demo_session_v1';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }
        setUser(fbUser);
        try {
          const empDoc = await getDoc(doc(db, 'employees', fbUser.uid));
          if (empDoc.exists()) {
            setProfile({ id: empDoc.id, ...empDoc.data() });
          } else {
            // Fallback profile from auth token claim
            const tokenRes = await fbUser.getIdTokenResult();
            setProfile({
              id: fbUser.uid,
              name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
              email: fbUser.email,
              role: tokenRes.claims.role === 'admin' ? 'admin' : 'employee',
              isActive: true,
              assignedBrands: ['*'],
            });
          }
        } catch (err) {
          console.error('Failed loading employee profile:', err);
        } finally {
          setLoading(false);
        }
      });
      return unsub;
    }

    // Demo Mode session restore
    try {
      const saved = localStorage.getItem(DEMO_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setUser({ uid: parsed.id, email: parsed.email });
        setProfile(parsed);
      }
    } catch {
      // ignore corrupted session
    } finally {
      setLoading(false);
    }
  }, []);

  async function login(email, password) {
    if (isFirebaseConfigured) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return cred.user;
    }

    // Demo login matching seeded email or defaulting to admin/employee
    const employeesRaw = localStorage.getItem('nexuslead_demo_employees_v1');
    const employees = employeesRaw ? JSON.parse(employeesRaw) : INITIAL_EMPLOYEES;
    const found = employees.find(
      (e) => e.email.toLowerCase() === String(email || '').trim().toLowerCase()
    );
    const selected = found || INITIAL_EMPLOYEES[0];
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(selected));
    setUser({ uid: selected.id, email: selected.email });
    setProfile(selected);
    return selected;
  }

  function loginAsDemoRole(role = 'admin') {
    const employeesRaw = localStorage.getItem('nexuslead_demo_employees_v1');
    const employees = employeesRaw ? JSON.parse(employeesRaw) : INITIAL_EMPLOYEES;
    const target =
      role === 'admin'
        ? employees.find((e) => e.role === 'admin') || INITIAL_EMPLOYEES[0]
        : employees.find((e) => e.id === 'emp-01') ||
          employees.find((e) => e.role === 'employee') ||
          INITIAL_EMPLOYEES[1];
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(target));
    setUser({ uid: target.id, email: target.email });
    setProfile(target);
  }

  async function logout() {
    if (isFirebaseConfigured) {
      await firebaseSignOut(auth);
      return;
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setUser(null);
    setProfile(null);
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isFirebaseConfigured,
        login,
        loginAsDemoRole,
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
