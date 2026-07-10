'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/format';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [favIds, setFavIds] = useState(new Set());
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const d = await api('GET', '/api/auth/me');
      setUser(d.user);
      if (d.user) {
        api('GET', '/api/favorites/ids').then((f) => setFavIds(new Set(f.ids))).catch(() => {});
        api('GET', '/api/notifications/unread-count').then((n) => setUnread(n.count)).catch(() => {});
      } else {
        setFavIds(new Set());
        setUnread(0);
      }
    } catch { setUser(null); }
    setReady(true);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const toggleFav = async (id) => {
    if (!user) return false;
    const has = favIds.has(id);
    const next = new Set(favIds);
    has ? next.delete(id) : next.add(id);
    setFavIds(next);
    try { await api(has ? 'DELETE' : 'POST', `/api/properties/${id}/favorite`); }
    catch { setFavIds(favIds); }
    return true;
  };

  const logout = async () => {
    await api('POST', '/api/auth/logout');
    setUser(null); setFavIds(new Set()); setUnread(0);
  };

  const clearUnread = () => {
    if (unread > 0) { setUnread(0); api('POST', '/api/notifications/mark-read').catch(() => {}); }
  };

  return (
    <Ctx.Provider value={{ user, ready, favIds, unread, toggleFav, refresh, logout, clearUnread }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
