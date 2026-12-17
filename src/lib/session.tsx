import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '@/firebase';
import { ensureUserProfile, fetchGymById } from './firestoreApi';
import type { Gym, Me } from './types';

type Session = {
  ready: boolean;
  firebaseUser: User | null;
  me: Me | null;
  actingGym: Gym | null;
  signInWithGoogle: () => Promise<Me>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  actAsGym: (gym: Gym | null) => void;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [actingGym, setActingGym] = useState<Gym | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);
      if (!u) {
        setMe(null);
        setActingGym(null);
        setReady(true);
        return;
      }
      try {
        const profile = await ensureUserProfile(u);
        setMe(profile);
      } catch (err) {
        console.error('Failed loading user profile:', err);
        setMe(null);
      } finally {
        setReady(true);
      }
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const profile = await ensureUserProfile(cred.user);
    setFirebaseUser(cred.user);
    setMe(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    setActingGym(null);
    setMe(null);
    await fbSignOut(auth);
  }, []);

  const refresh = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    const profile = await ensureUserProfile(current);
    setMe(profile);
    if (actingGym) {
      const updated = await fetchGymById(actingGym.id).catch(() => null);
      if (updated) setActingGym(updated);
    }
  }, [actingGym]);

  const value = useMemo<Session>(
    () => ({
      ready,
      firebaseUser,
      me: me && actingGym ? { ...me, gym: actingGym, needsGym: false } : me,
      actingGym,
      signInWithGoogle,
      signOut,
      refresh,
      actAsGym(gym) {
        setActingGym(gym);
      },
    }),
    [ready, firebaseUser, me, actingGym, signInWithGoogle, signOut, refresh],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be used inside SessionProvider');
  return s;
}
