import React, { createContext, useContext } from 'react';
import { isFirebaseConfigured } from '../lib/firebase';
import { ADMIN_EMAIL } from '../lib/constants';

const AuthContext = createContext(null);

const DIRECT_ADMIN_PROFILE = {
  id: 'admin',
  name: 'Admin',
  email: ADMIN_EMAIL,
  role: 'admin',
  isActive: true,
  assignedBrands: ['*'],
};

export function AuthProvider({ children }) {
  return (
    <AuthContext.Provider
      value={{
        user: { uid: 'admin', email: ADMIN_EMAIL },
        profile: DIRECT_ADMIN_PROFILE,
        loading: false,
        isAdmin: true,
        isFirebaseConfigured,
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
