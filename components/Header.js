'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthContext';

export default function Header() {
  const { user, ready, unread, logout, clearUnread } = useAuth();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">⌂</span>
          HomeHub <span className="hidden text-sm font-medium text-terracotta sm:inline">Zimbabwe</span>
        </Link>

        <Link href="/listings"
          className="hidden flex-1 max-w-md items-center gap-3 rounded-full border border-line px-4 py-2 text-sm text-ink-soft shadow-sm hover:shadow md:flex">
          <span>Search homes across Zimbabwe</span>
          <span className="ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white">🔍</span>
        </Link>

        <nav className="ml-auto flex items-center gap-1 text-sm">
          {!ready ? null : user ? (
            <>
              {user.role === 'landlord' && <Link href="/dashboard" className="btn-ghost btn-sm hidden sm:inline-flex">Dashboard</Link>}
              {user.role === 'admin' && <Link href="/admin" className="btn-ghost btn-sm hidden sm:inline-flex">Admin</Link>}
              {user.role === 'tenant' && <Link href="/favorites" className="btn-ghost btn-sm hidden sm:inline-flex">Saved</Link>}
              <Link href="/messages" onClick={clearUnread} className="btn-ghost btn-sm relative">
                Messages
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </Link>
              <Link href="/profile" className="btn-ghost btn-sm">Profile</Link>
              <button className="btn-outline btn-sm" onClick={async () => { await logout(); router.push('/'); }}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">Log in</Link>
              <Link href="/register" className="btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
