import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, apiAuth } from './api';
import { storage } from './storage';
import type { Gym, Me } from './types';

type Session = {
  ready: boolean;
  me: Me | null;
  actingGym: Gym | null;
  signIn: (token: string, me: Me) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  actAsGym: (gym: Gym | null) => void;
};

const Ctx = createContext<Session | null>(null);
const TOKEN_KEY = 'uplift.token';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [actingGym, setActingGym] = useState<Session['actingGym']>(null);

  const signOut = useCallback(async () => {
    apiAuth.setToken(null);
    apiAuth.setActingGym(null);
    setActingGym(null);
    setMe(null);
    await storage.remove(TOKEN_KEY);
  }, []);

  useEffect(() => {
    apiAuth.onUnauthorized(() => void signOut());
    (async () => {
      const saved = await storage.get(TOKEN_KEY);
      if (saved) {
        apiAuth.setToken(saved);
        try {
          setMe(await api<Me>('/auth/me'));
        } catch {
          await signOut();
        }
      }
      setReady(true);
    })();
  }, [signOut]);

  const value = useMemo<Session>(
    () => ({
      ready,
      me: me && actingGym ? { ...me, gym: actingGym } : me,
      actingGym,
      async signIn(token, profile) {
        apiAuth.setToken(token);
        await storage.set(TOKEN_KEY, token);
        setMe(profile);
      },
      signOut,
      async refresh() {
        setMe(await api<Me>('/auth/me'));
      },
      actAsGym(gym) {
        apiAuth.setActingGym(gym?.id ?? null);
        setActingGym(gym);
      },
    }),
    [ready, me, actingGym, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be used inside SessionProvider');
  return s;
}
