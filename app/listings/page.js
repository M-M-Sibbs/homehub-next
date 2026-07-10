'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import PropertyCard from '@/components/PropertyCard';
import { api } from '@/lib/format';

export default function ListingsPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-ink-soft">Loading…</div>}>
      <ListingsInner />
    </Suspense>
  );
}

const TYPES = ['House', 'Apartment', 'Cottage', 'Room', 'Townhouse'];
const SORTS = [
  ['', 'Recommended'],
  ['newest', 'Newest'],
  ['price_asc', 'Price ↑'],
  ['price_desc', 'Price ↓'],
  ['rating_desc', 'Top rated'],
];

function ListingsInner() {
  const sp = useSearchParams();
  const [f, setF] = useState({
    q: sp.get('q') || '',
    city: sp.get('city') || '',
    suburb: sp.get('suburb') || '',
    property_type: sp.get('property_type') || '',
    min_price: sp.get('min_price') || '',
    max_price: sp.get('max_price') || '',
    bedrooms: sp.get('bedrooms') || '',
    bathrooms: sp.get('bathrooms') || '',
    min_rating: sp.get('min_rating') || '',
    max_distance_cbd: sp.get('max_distance_cbd') || '',
    amenities: (sp.get('amenities') || '').split(',').filter(Boolean),
    sort: sp.get('sort') || '',
  });
  const [results, setResults] = useState(null);
  const [amenities, setAmenities] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const debounceRef = useRef();

  useEffect(() => {
    api('GET', '/api/properties/amenities-list').then((d) => setAmenities(d.amenities)).catch(() => {});
  }, []);

  const run = useCallback(async (filters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'amenities') { if (v.length) params.set(k, v.join(',')); }
      else if (v) params.set(k, v);
    });
    const qs = params.toString();
    window.history.replaceState({}, '', '/listings' + (qs ? '?' + qs : ''));
    try {
      const d = await api('GET', '/api/properties?' + qs);
      setResults(d.properties);
    } catch { setResults([]); }
  }, []);

  useEffect(() => { run(f); /* eslint-disable-next-line */ }, []);

  const update = (patch, debounce) => {
    const next = { ...f, ...patch };
    setF(next);
    clearTimeout(debounceRef.current);
    if (debounce) debounceRef.current = setTimeout(() => run(next), 400);
    else run(next);
  };

  const toggle = (key, value) => update({ [key]: f[key] === value ? '' : value });
  const toggleAmenity = (name) =>
    update({ amenities: f.amenities.includes(name) ? f.amenities.filter((a) => a !== name) : [...f.amenities, name] });

  const byCat = {};
  amenities.forEach((a) => (byCat[a.category] ||= []).push(a));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="input max-w-md flex-1"
          placeholder="City, suburb or property name"
          value={f.q}
          onChange={(e) => update({ q: e.target.value }, true)}
        />
        <button className="btn-outline btn-sm lg:hidden" onClick={() => setShowFilters(!showFilters)}>
          Filters {activeCount(f) > 0 && <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] text-white">{activeCount(f)}</span>}
        </button>
        <div className="flex gap-1.5 overflow-x-auto">
          {SORTS.map(([v, label]) => (
            <button key={v} onClick={() => update({ sort: v })}
              className={f.sort === v ? 'chip-on whitespace-nowrap' : 'chip-off whitespace-nowrap'}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex gap-8">
        <aside className={`${showFilters ? 'block' : 'hidden'} w-full shrink-0 lg:block lg:w-64`}>
          <FilterGroup title="Price (USD / month)">
            <div className="flex items-center gap-2">
              <input className="input" type="number" placeholder="Min" value={f.min_price}
                onChange={(e) => update({ min_price: e.target.value }, true)} />
              <span>–</span>
              <input className="input" type="number" placeholder="Max" value={f.max_price}
                onChange={(e) => update({ max_price: e.target.value }, true)} />
            </div>
          </FilterGroup>

          <FilterGroup title="Property type">
            <Chips items={TYPES} isOn={(t) => f.property_type === t} onTap={(t) => toggle('property_type', t)} />
          </FilterGroup>

          <FilterGroup title="Bedrooms">
            <Chips items={[1, 2, 3, 4]} label={(n) => `${n}+`} isOn={(n) => f.bedrooms === String(n)}
              onTap={(n) => toggle('bedrooms', String(n))} />
          </FilterGroup>

          <FilterGroup title="Bathrooms">
            <Chips items={[1, 2, 3]} label={(n) => `${n}+`} isOn={(n) => f.bathrooms === String(n)}
              onTap={(n) => toggle('bathrooms', String(n))} />
          </FilterGroup>

          <FilterGroup title="Minimum rating">
            <Chips items={[3, 4, 5]} label={(n) => `${n}★+`} isOn={(n) => f.min_rating === String(n)}
              onTap={(n) => toggle('min_rating', String(n))} />
          </FilterGroup>

          <FilterGroup title="Max distance to CBD">
            <Chips items={[5, 10, 15]} label={(n) => `≤ ${n}km`} isOn={(n) => f.max_distance_cbd === String(n)}
              onTap={(n) => toggle('max_distance_cbd', String(n))} />
          </FilterGroup>

          {Object.entries(byCat).map(([cat, list]) => (
            <FilterGroup key={cat} title={cat}>
              <Chips items={list.map((a) => a.amenity_name)} isOn={(n) => f.amenities.includes(n)} onTap={toggleAmenity} />
            </FilterGroup>
          ))}

          <button
            className="btn-outline btn-sm mt-2 w-full"
            onClick={() => {
              const cleared = { q: '', city: '', suburb: '', property_type: '', min_price: '', max_price: '', bedrooms: '', bathrooms: '', min_rating: '', max_distance_cbd: '', amenities: [], sort: '' };
              setF(cleared); run(cleared);
            }}
          >
            Clear all filters
          </button>
        </aside>

        <div className="min-w-0 flex-1">
          <p className="mb-4 text-sm text-ink-soft">
            {results === null ? 'Searching…' : `${results.length} home${results.length === 1 ? '' : 's'} found`}
          </p>
          {results === null ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => <div key={i} className="card h-72 animate-pulse bg-bg-soft" />)}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-xl bg-bg-soft p-10 text-center">
              <p className="font-semibold">No homes match your search</p>
              <p className="mt-1 text-sm text-ink-soft">Try widening your price range or removing some filters.</p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((p) => <PropertyCard key={p.id} p={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function activeCount(f) {
  return [f.property_type, f.min_price, f.max_price, f.bedrooms, f.bathrooms, f.min_rating, f.max_distance_cbd]
    .filter(Boolean).length + f.amenities.length;
}

function FilterGroup({ title, children }) {
  return (
    <div className="mb-5">
      <h4 className="mb-2 text-sm font-semibold">{title}</h4>
      {children}
    </div>
  );
}

function Chips({ items, isOn, onTap, label }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button key={String(it)} onClick={() => onTap(it)} className={isOn(it) ? 'chip-on' : 'chip-off'}>
          {label ? label(it) : it}
        </button>
      ))}
    </div>
  );
}
