'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { api, money } from '@/lib/format';

const TABS = ['overview', 'properties', 'users', 'reviews'];

export default function AdminPage() {
  const { user, ready } = useAuth();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    setData(null);
    try {
      if (tab === 'overview') setData(await api('GET', '/api/admin/stats'));
      else if (tab === 'properties') setData(await api('GET', '/api/admin/properties'));
      else if (tab === 'users') setData(await api('GET', '/api/admin/users'));
      else setData(await api('GET', '/api/admin/reviews'));
    } catch { setData({}); }
  }, [tab]);

  useEffect(() => { if (ready && user?.role === 'admin') load(); }, [ready, user, load]);

  if (ready && (!user || user.role !== 'admin')) return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-semibold">Admin access only.</p>
      <Link href="/login" className="btn-primary mt-4 inline-flex">Log in as admin</Link>
    </div>
  );

  const act = async (fn) => { try { await fn(); load(); } catch (e) { alert(e.message); } };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="section-title">Admin panel</h1>
      <div className="mt-4 flex gap-2 border-b border-line">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm font-semibold capitalize ${
              tab === t ? 'border-b-2 border-primary text-primary' : 'text-ink-soft'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {data === null ? <p className="text-ink-soft">Loading…</p> : (
          <>
            {tab === 'overview' && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[['total_users', 'Total users'], ['tenants', 'Tenants'], ['landlords', 'Landlords'],
                    ['total_properties', 'Listings'], ['pending_properties', 'Pending'], ['total_reviews', 'Reviews']]
                    .map(([k, l]) => (
                    <Stat key={k} value={data[k] ?? 0} label={l} />
                  ))}
                  <Stat value={money(data.avg_rent ?? 0)} label="Average rent" />
                </div>
                <h2 className="mt-8 mb-2 text-lg font-semibold">Listings by city</h2>
                <Table head={['City', 'Listings']}
                  rows={(data.listings_by_city || []).map((c) => [c.city, c.count])} />
              </>
            )}

            {tab === 'properties' && (
              <Table head={['Title', 'Landlord', 'City', 'Rent', 'Status', '']}
                rows={(data.properties || []).map((p) => [
                  <Link key="t" href={`/listing/${p.id}`} className="font-semibold">{p.title}</Link>,
                  p.landlord_name, p.city, money(p.rent_price),
                  <StatusTag key="s" status={p.status} />,
                  <span key="a" className="flex gap-1 whitespace-nowrap">
                    {p.status !== 'approved' && (
                      <button className="btn-ghost btn-sm text-verified"
                        onClick={() => act(() => api('POST', `/api/admin/properties/${p.id}/status`, { status: 'approved' }))}>
                        Approve</button>
                    )}
                    {p.status !== 'rejected' && (
                      <button className="btn-ghost btn-sm text-amber-600"
                        onClick={() => act(() => api('POST', `/api/admin/properties/${p.id}/status`, { status: 'rejected' }))}>
                        Reject</button>
                    )}
                    <button className="btn-ghost btn-sm text-primary"
                      onClick={() => confirm('Delete listing?') && act(() => api('DELETE', `/api/admin/properties/${p.id}`))}>
                      Delete</button>
                  </span>,
                ])} />
            )}

            {tab === 'users' && (
              <Table head={['Name', 'Email', 'Phone', 'Role', '']}
                rows={(data.users || []).map((u) => [
                  <span key="n" className="font-semibold">{u.fullname}</span>,
                  u.email, u.phone, <span key="r" className="chip-off">{u.role}</span>,
                  u.role !== 'admin' ? (
                    <button key="d" className="btn-ghost btn-sm text-primary"
                      onClick={() => confirm('Remove this user?') && act(() => api('DELETE', `/api/admin/users/${u.id}`))}>
                      Remove</button>
                  ) : '',
                ])} />
            )}

            {tab === 'reviews' && (
              <Table head={['Property', 'By', 'Rating', 'Review', '']}
                rows={(data.reviews || []).map((r) => [
                  r.property_title, r.tenant_name, `${r.overall_rating}★`,
                  <span key="t" className="line-clamp-1 max-w-xs">{r.review_text}</span>,
                  <button key="d" className="btn-ghost btn-sm text-primary"
                    onClick={() => confirm('Remove review?') && act(() => api('DELETE', `/api/admin/reviews/${r.id}`))}>
                    Remove</button>,
                ])} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-xl bg-bg-soft p-4 text-center">
      <p className="font-display text-xl font-bold">{value}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}

function StatusTag({ status }) {
  const cls = status === 'approved' ? 'bg-verified-light text-verified'
    : status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-primary-light text-primary';
  return <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${cls}`}>{status}</span>;
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase text-ink-soft">
          <tr>{head.map((h, i) => <th key={i} className="px-3 py-2">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/60">
              {r.map((c, j) => <td key={j} className="px-3 py-2.5 align-middle">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="p-6 text-center text-sm text-ink-soft">Nothing here yet.</p>}
    </div>
  );
}
