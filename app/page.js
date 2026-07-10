'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PropertyCard from '@/components/PropertyCard';
import { api } from '@/lib/format';

const QUICK = ['Borehole', 'Solar Power', 'Walled and Gated', 'WiFi'];

export default function HomePage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    api('GET', '/api/properties/featured/sections').then(setData).catch(() => setData({ recent: [], topRated: [], popularLocations: [] }));
  }, []);

  return (
    <div>
      <section className="bg-gradient-to-b from-primary-light to-white">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="mb-3 flex items-center gap-1.5 text-sm text-terracotta">
            📍 Harare · Bulawayo · Mutare · and beyond
          </p>
          <h1 className="max-w-xl text-4xl font-bold leading-tight md:text-5xl">
            Find a place to call <em className="not-italic text-primary">home</em> in Zimbabwe
          </h1>
          <p className="mt-3 max-w-lg text-ink-soft">
            Browse verified houses, cottages and apartments from real landlords. Filter by borehole,
            solar, security and the things that matter here.
          </p>
          <form
            className="mt-6 flex max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-lg"
            onSubmit={(e) => { e.preventDefault(); router.push('/listings' + (q ? `?q=${encodeURIComponent(q)}` : '')); }}
          >
            <input className="flex-1 px-5 py-4 text-sm outline-none" placeholder="City, suburb or property name"
              value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="m-2 rounded-xl bg-primary px-6 font-semibold text-white hover:bg-primary-dark">Search</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK.map((a) => (
              <Link key={a} href={`/listings?amenities=${encodeURIComponent(a)}`} className="chip-off bg-white">{a}</Link>
            ))}
          </div>
        </div>
      </section>

      <Section title="Recently listed" subtitle="Fresh homes added by landlords" seeAll="/listings?sort=newest">
        <Grid items={data?.recent} loading={!data} />
      </Section>

      {data?.popularLocations?.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-10">
          <h2 className="section-title mb-4">Explore by location</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {data.popularLocations.map((l) => (
              <Link key={l.suburb + l.city}
                href={`/listings?city=${encodeURIComponent(l.city)}&suburb=${encodeURIComponent(l.suburb)}`}
                className="min-w-40 rounded-xl bg-terracotta-light p-4 transition hover:shadow">
                <p className="font-semibold">{l.suburb}</p>
                <p className="text-xs text-ink-soft">{l.city} · {l.cnt} homes</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Section title="Top rated homes" subtitle="Loved by tenants" seeAll="/listings?sort=rating_desc">
        <Grid items={data?.topRated} loading={!data} />
      </Section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="grid gap-6 rounded-2xl bg-bg-soft p-8 sm:grid-cols-3">
          {[
            ['Verified', 'Listings are moderated so you only see real, available homes.'],
            ['Direct chat', 'Message landlords to agree terms before you commit.'],
            ['Local-first', 'Filters built for Zimbabwe — borehole, solar, distance to the CBD.'],
          ].map(([t, d]) => (
            <div key={t}>
              <h3 className="font-semibold text-verified">{t}</h3>
              <p className="mt-1 text-sm text-ink-soft">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-terracotta-light to-primary-light p-8">
          <div>
            <h2 className="text-2xl font-semibold">Have a property to rent out?</h2>
            <p className="mt-1 max-w-md text-sm text-ink-soft">
              List your house, cottage or apartment in minutes and chat with interested tenants directly.
            </p>
          </div>
          <Link href="/register" className="btn-primary">List your property</Link>
        </div>
      </section>
    </div>
  );
}

function Section({ title, subtitle, seeAll, children }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="text-sm text-ink-soft">{subtitle}</p>
        </div>
        <Link href={seeAll} className="text-sm font-semibold text-primary">View all →</Link>
      </div>
      {children}
    </section>
  );
}

function Grid({ items, loading }) {
  if (loading) return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {[0, 1, 2].map((i) => <div key={i} className="card h-72 animate-pulse bg-bg-soft" />)}
  </div>;
  if (!items?.length) return <p className="text-sm text-ink-soft">No listings yet.</p>;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => <PropertyCard key={p.id} p={p} />)}
    </div>
  );
}
