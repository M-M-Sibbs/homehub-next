'use client';
import Link from 'next/link';
import { useAuth } from './AuthContext';
import { money } from '@/lib/format';

export function DistanceRing({ km }) {
  if (km === null || km === undefined) return null;
  const C = 150.8;
  const closeness = Math.max(0, Math.min(1, 1 - km / 20));
  const offset = C * (1 - closeness);
  const label = Math.round(km * 10) / 10;
  return (
    <svg viewBox="0 0 56 56" className="absolute bottom-2 right-2 h-12 w-12 drop-shadow">
      <circle cx="28" cy="28" r="26" fill="white" fillOpacity="0.95" />
      <circle cx="28" cy="28" r="24" fill="none" stroke="#DDDDDD" strokeWidth="3" />
      <circle cx="28" cy="28" r="24" fill="none" stroke="#B86B3D" strokeWidth="3" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={offset} transform="rotate(-90 28 28)" />
      <text x="28" y="27" textAnchor="middle" fontSize="13" fontWeight="700" fill="#222">{label}</text>
      <text x="28" y="37" textAnchor="middle" fontSize="7" fill="#717171">km · CBD</text>
    </svg>
  );
}

export function Stars({ rating, size = 14 }) {
  return (
    <span className="inline-flex" style={{ fontSize: size }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} style={{ color: n <= Math.round(rating) ? '#FFB400' : '#DDDDDD' }}>★</span>
      ))}
    </span>
  );
}

export default function PropertyCard({ p }) {
  const { user, favIds, toggleFav } = useAuth();
  const fav = favIds.has(p.id);
  const showFav = user && user.role !== 'landlord';

  return (
    <Link href={`/listing/${p.id}`} className="card group block overflow-hidden transition hover:shadow-md">
      <div className="relative aspect-[4/3] bg-bg-soft">
        {p.main_image && (
          <img src={p.main_image} alt={p.title} loading="lazy"
            className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        )}
        <span className="absolute left-2.5 top-2.5 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold">
          {p.property_type}
        </span>
        {showFav && (
          <button
            aria-label="Save"
            onClick={(e) => { e.preventDefault(); toggleFav(p.id); }}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-lg shadow-sm"
          >
            <span className={fav ? 'text-primary' : 'text-ink-soft'}>{fav ? '♥' : '♡'}</span>
          </button>
        )}
        <DistanceRing km={p.distance_cbd} />
      </div>
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[15px] font-semibold">{p.title}</h3>
          {p.avg_rating != null && (
            <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold">
              <span className="text-star">★</span>{p.avg_rating}
            </span>
          )}
        </div>
        <p className="text-[13px] text-ink-soft">{[p.suburb, p.city].filter(Boolean).join(', ')}</p>
        <p className="text-[13px] text-ink-soft">
          {p.bedrooms} bed · {p.bathrooms} bath{p.floor_area ? ` · ${p.floor_area}m²` : ''}
        </p>
        {p.key_amenities?.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {p.key_amenities.slice(0, 2).map((a) => (
              <span key={a} className="rounded-full bg-bg-soft px-2 py-0.5 text-[11px]">{a}</span>
            ))}
          </div>
        )}
        <p className="mt-2 font-display text-[17px] font-bold">
          {money(p.rent_price)} <span className="text-xs font-normal text-ink-soft">/ month</span>
        </p>
      </div>
    </Link>
  );
}
