'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import PropertyCard from '@/components/PropertyCard';
import { api } from '@/lib/format';

export default function FavoritesPage() {
  const { user, ready } = useAuth();
  const [properties, setProperties] = useState(null);

  useEffect(() => {
    if (ready && user) api('GET', '/api/favorites').then((d) => setProperties(d.properties)).catch(() => setProperties([]));
  }, [ready, user]);

  if (ready && !user) return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-semibold">Please log in to view saved homes.</p>
      <Link href="/login" className="btn-primary mt-4 inline-flex">Log in</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="section-title">Saved homes</h1>
      <p className="mb-6 text-sm text-ink-soft">Properties you have bookmarked to revisit</p>
      {properties === null ? (
        <p className="text-ink-soft">Loading…</p>
      ) : properties.length === 0 ? (
        <div className="rounded-xl bg-bg-soft p-10 text-center">
          <p className="text-2xl">♡</p>
          <p className="mt-2 font-semibold">No saved homes yet</p>
          <p className="text-sm text-ink-soft">Tap the heart on any listing to save it here.</p>
          <Link href="/listings" className="btn-primary mt-4 inline-flex">Browse homes</Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => <PropertyCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}
