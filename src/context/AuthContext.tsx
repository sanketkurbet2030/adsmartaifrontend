import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, testFirestoreConnection } from '../firebase/config';
import { createOrUpdateUserProfile, getUserProfile } from '../firebase/firestore';
import { logoutUser } from '../firebase/auth';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  isDemoMode: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  refreshUserProfile: () => Promise<void>;
  signOutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const loadOrInitProfile = useCallback(async (firebaseUser: User) => {
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        setUserProfile(existing);
      } else {
        const displayName =
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'ADSMART Member';
        const email = firebaseUser.email || 'member@adsmart.local';
        await createOrUpdateUserProfile(firebaseUser.uid, {
          displayName,
          email,
          currency: 'INR',
          themePreference: 'obsidian',
          emailAlertsEnabled: true,
          weeklyDigestEnabled: true,
          onboardingCompleted: false,
        });
        const created = await getUserProfile(firebaseUser.uid);
        setUserProfile(created);
      }
    } catch (err) {
      console.error('Failed to load or initialize user profile:', err);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsDemoMode(false);
        await loadOrInitProfile(firebaseUser);
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadOrInitProfile]);

  const refreshUserProfile = useCallback(async () => {
    if (user) {
      await loadOrInitProfile(user);
    }
  }, [user, loadOrInitProfile]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
  }, []);

  const signOutAll = useCallback(async () => {
    setIsDemoMode(false);
    if (auth.currentUser) {
      await logoutUser();
    }
    setUser(null);
    setUserProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        authReady,
        isDemoMode,
        enterDemoMode,
        exitDemoMode,
        refreshUserProfile,
        signOutAll,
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
