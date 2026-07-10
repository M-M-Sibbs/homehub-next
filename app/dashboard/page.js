'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { api, money } from '@/lib/format';

export default function DashboardPage() {
  const { user, ready } = useAuth();
  const [properties, setProperties] = useState(null);

  const load = useCallback(() => {
    if (user) api('GET', '/api/properties?landlord_id=' + user.id)
      .then((d) => setProperties(d.properties)).catch(() => setProperties([]));
  }, [user]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  if (ready && (!user || user.role !== 'landlord')) return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-semibold">The dashboard is for landlord accounts.</p>
      <Link href="/login" className="btn-primary mt-4 inline-flex">Log in as a landlord</Link>
    </div>
  );

  const list = properties || [];
  const totalReviews = list.reduce((s, p) => s + (p.review_count || 0), 0);
  const rated = list.filter((p) => p.avg_rating != null);
  const avgRating = rated.length
    ? (rated.reduce((s, p) => s + p.avg_rating, 0) / rated.length).toFixed(1) : '—';

  async function del(id) {
    if (!confirm('Delete this listing permanently?')) return;
    try { await api('DELETE', '/api/properties/' + id); load(); } catch (e) { alert(e.message); }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="section-title">My listings</h1>
        <Link href="/dashboard/new" className="btn-primary btn-sm">+ Add a listing</Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[list.length, 'Active listings'], [totalReviews, 'Total reviews'], [avgRating, 'Average rating'],
          [money(list.reduce((s, p) => s + p.rent_price, 0)), 'Combined rent']].map(([v, l]) => (
          <div key={l} className="rounded-xl bg-bg-soft p-4 text-center">
            <p className="font-display text-xl font-bold">{v}</p>
            <p className="text-xs text-ink-soft">{l}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-3">
        {properties === null ? <p className="text-ink-soft">Loading…</p> :
         list.length === 0 ? (
          <div className="rounded-xl bg-bg-soft p-10 text-center">
            <p className="font-semibold">No listings yet</p>
            <Link href="/dashboard/new" className="btn-primary mt-4 inline-flex">Add your first listing</Link>
          </div>
        ) : list.map((p) => (
          <div key={p.id} className="card flex items-center gap-4 p-3">
            <img src={p.main_image || ''} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-bg-soft object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.title}</p>
              <p className="text-sm text-ink-soft">
                {[p.suburb, p.city].filter(Boolean).join(', ')} · {money(p.rent_price)}/mo ·{' '}
                {p.avg_rating != null ? `${p.avg_rating}★ (${p.review_count})` : 'No reviews'}
              </p>
            </div>
            <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
              p.status === 'approved' ? 'bg-verified-light text-verified' :
              p.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-primary-light text-primary'}`}>
              {p.status}
            </span>
            <div className="flex shrink-0 gap-1">
              <Link href={`/listing/${p.id}`} className="btn-ghost btn-sm">View</Link>
              <Link href={`/dashboard/edit/${p.id}`} className="btn-outline btn-sm">Edit</Link>
              <button className="btn-ghost btn-sm text-primary" onClick={() => del(p.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
