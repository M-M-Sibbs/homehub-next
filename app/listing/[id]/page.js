'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { Stars } from '@/components/PropertyCard';
import { api, money, timeAgo, initials } from '@/lib/format';

export default function DetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, favIds, toggleFav } = useAuth();
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const load = () => {
    api('GET', `/api/properties/${id}`).then((d) => setP(d.property)).catch((e) => setError(e.message));
    api('GET', `/api/properties/${id}/reviews`).then((d) => setReviews(d.reviews)).catch(() => {});
  };
  useEffect(load, [id]);

  if (error) return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Listing not found</h1>
      <Link href="/listings" className="btn-primary mt-6 inline-flex">Browse other homes</Link>
    </div>
  );
  if (!p) return <div className="p-16 text-center text-ink-soft">Loading…</div>;

  const fav = favIds.has(p.id);
  const isOwner = user?.id === p.landlord_id;
  const imgs = p.images || [];

  async function contact() {
    if (!user) return router.push('/login');
    if (user.role === 'landlord') return alert('Switch to a tenant account to message landlords.');
    try {
      const d = await api('POST', '/api/conversations/start', { property_id: p.id });
      router.push('/messages?c=' + d.conversation.id);
    } catch (e) { alert(e.message); }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">{p.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            {p.avg_rating != null && (
              <span className="flex items-center gap-1 font-semibold text-ink">
                <span className="text-star">★</span>{p.avg_rating} · {p.review_count} review{p.review_count === 1 ? '' : 's'}
              </span>
            )}
            <span>📍 {[p.suburb, p.city, p.province].filter(Boolean).join(', ')}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {user && user.role !== 'landlord' && (
            <button className="btn-ghost btn-sm" onClick={() => toggleFav(p.id)}>
              <span className={fav ? 'text-primary' : ''}>{fav ? '♥ Saved' : '♡ Save'}</span>
            </button>
          )}
          <button className="btn-ghost btn-sm"
            onClick={() => { navigator.clipboard?.writeText(location.href); alert('Link copied'); }}>
            ↗ Share
          </button>
        </div>
      </div>

      {/* Gallery */}
      <div className="mt-5 grid h-72 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl md:h-96">
        {imgs.slice(0, 5).map((img, i) => (
          <button key={img.id} onClick={() => setGalleryOpen(true)}
            className={`relative overflow-hidden bg-bg-soft ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
            <img src={img.image_url} alt={img.room_label || ''} className="h-full w-full object-cover transition hover:scale-105" />
            {img.room_label && (
              <span className="absolute bottom-2 left-2 rounded bg-black/50 px-2 py-0.5 text-[11px] text-white">
                {img.room_label}
              </span>
            )}
          </button>
        ))}
        {imgs.length === 0 && <div className="col-span-4 row-span-2 flex items-center justify-center text-ink-soft">No photos yet</div>}
      </div>
      {imgs.length > 1 && (
        <button className="btn-outline btn-sm mt-3" onClick={() => setGalleryOpen(true)}>
          Show all {imgs.length} photos
        </button>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          {/* Landlord */}
          {p.landlord && (
            <div className="flex items-center gap-4 border-b border-line pb-6">
              <Avatar name={p.landlord.fullname} src={p.landlord.profile_picture} size={52} />
              <div>
                <p className="font-semibold">Hosted by {p.landlord.fullname}</p>
                <p className="text-sm text-ink-soft">{p.bedrooms} bedrooms · {p.bathrooms} bathrooms · {p.property_type}</p>
              </div>
            </div>
          )}

          <section>
            <h2 className="section-title mb-3">About this home</h2>
            <p className="whitespace-pre-line leading-relaxed text-ink-soft">{p.description || 'No description provided.'}</p>
          </section>

          <section>
            <h2 className="section-title mb-3">What this place offers</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {p.amenities.map((a) => (
                <p key={a.id} className="flex items-center gap-2 text-sm">
                  <span className="text-verified">✓</span> {a.amenity_name}
                </p>
              ))}
              {p.amenities.length === 0 && <p className="text-sm text-ink-soft">No amenities listed.</p>}
            </div>
          </section>

          <section>
            <h2 className="section-title mb-3">Specifications</h2>
            <div className="flex flex-wrap gap-3">
              <Spec label={`${p.bedrooms} bedroom${p.bedrooms === 1 ? '' : 's'}`} />
              <Spec label={`${p.bathrooms} bathroom${p.bathrooms === 1 ? '' : 's'}`} />
              {p.floor_area && <Spec label={`${p.floor_area} m² floor area`} />}
              {p.yard_size && <Spec label={`${p.yard_size} m² yard`} />}
            </div>
          </section>

          {(p.distance_cbd != null || p.distance_school != null || p.distance_hospital != null) && (
            <section>
              <h2 className="section-title mb-3">Getting around</h2>
              <div className="flex flex-wrap gap-3">
                {p.distance_cbd != null && <DistCard v={p.distance_cbd} label="to city centre" />}
                {p.distance_school != null && <DistCard v={p.distance_school} label="to nearest school" />}
                {p.distance_hospital != null && <DistCard v={p.distance_hospital} label="to nearest hospital" />}
              </div>
            </section>
          )}

          <section>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="section-title">Reviews</h2>
              {p.avg_rating != null && <span className="font-semibold"><span className="text-star">★</span> {p.avg_rating}</span>}
            </div>
            {reviews.length === 0 ? (
              <p className="text-sm text-ink-soft">No reviews yet.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {reviews.map((r) => (
                  <div key={r.id} className="card p-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.fullname} src={r.profile_picture} size={36} />
                      <div>
                        <p className="text-sm font-semibold">{r.fullname}</p>
                        <p className="text-xs text-ink-soft">{timeAgo(r.created_at)}</p>
                      </div>
                    </div>
                    <div className="mt-2"><Stars rating={r.overall_rating} /></div>
                    {r.review_text && <p className="mt-1.5 text-sm leading-relaxed">{r.review_text}</p>}
                  </div>
                ))}
              </div>
            )}
            {user?.role === 'tenant' && (
              <button className="btn-outline btn-sm mt-4" onClick={() => setReviewOpen(true)}>★ Write a review</button>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <div>
          <div className="card sticky top-24 p-6">
            <p className="font-display text-2xl font-bold">
              {money(p.rent_price)} <span className="text-sm font-normal text-ink-soft">/ month</span>
            </p>
            <p className="mt-1 text-sm text-ink-soft">{p.deposit ? `Deposit: ${money(p.deposit)}` : 'No deposit specified'}</p>
            {isOwner ? (
              <Link href={`/dashboard/edit/${p.id}`} className="btn-outline mt-5 w-full">✎ Edit your listing</Link>
            ) : (
              <>
                <button className="btn-primary mt-5 w-full" onClick={contact}>💬 Contact landlord</button>
                <p className="mt-3 text-center text-xs text-ink-soft">
                  Chat to agree terms before you commit. No payment is taken on HomeHub.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Gallery modal */}
      {galleryOpen && (
        <Modal onClose={() => setGalleryOpen(false)} wide>
          <h2 className="mb-4 text-lg font-semibold">{p.title} — {imgs.length} photos</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {imgs.map((img) => (
              <figure key={img.id}>
                <img src={img.image_url} alt="" className="w-full rounded-lg" />
                <figcaption className="mt-1 text-xs text-ink-soft">{img.room_label}</figcaption>
              </figure>
            ))}
          </div>
        </Modal>
      )}

      {reviewOpen && (
        <ReviewModal propertyId={p.id} onClose={() => setReviewOpen(false)} onDone={() => { setReviewOpen(false); load(); }} />
      )}
    </div>
  );
}

function Spec({ label }) {
  return <span className="rounded-lg bg-bg-soft px-4 py-2.5 text-sm">{label}</span>;
}

function DistCard({ v, label }) {
  return (
    <div className="rounded-xl bg-bg-soft px-5 py-3 text-center">
      <p className="font-display text-lg font-bold">{v}km</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}

function Avatar({ name, src, size }) {
  return src ? (
    <img src={src} alt="" style={{ width: size, height: size }} className="rounded-full object-cover" />
  ) : (
    <span style={{ width: size, height: size }}
      className="flex items-center justify-center rounded-full bg-terracotta-light text-sm font-semibold">
      {initials(name)}
    </span>
  );
}

function Modal({ children, onClose, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 ${wide ? 'max-w-3xl' : 'max-w-md'}`}
        onClick={(e) => e.stopPropagation()}>
        <button className="float-right text-xl text-ink-soft" onClick={onClose}>✕</button>
        {children}
      </div>
    </div>
  );
}

const CATS = [
  ['overall_rating', 'Overall'],
  ['location_rating', 'Location'],
  ['security_rating', 'Security'],
  ['cleanliness_rating', 'Cleanliness'],
  ['value_rating', 'Value'],
];

function ReviewModal({ propertyId, onClose, onDone }) {
  const [ratings, setRatings] = useState({});
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!ratings.overall_rating) return alert('Please give an overall rating.');
    setBusy(true);
    try {
      await api('POST', `/api/properties/${propertyId}/reviews`, { ...ratings, review_text: text });
      onDone();
    } catch (e) { alert(e.message); setBusy(false); }
  }

  return (
    <Modal onClose={onClose}>
      <h2 className="mb-4 text-lg font-semibold">Rate this home</h2>
      {CATS.map(([key, label]) => (
        <div key={key} className="mb-3 flex items-center justify-between">
          <span className="text-sm">{label}</span>
          <span className="text-xl">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setRatings({ ...ratings, [key]: n })}
                className={n <= (ratings[key] || 0) ? 'text-star' : 'text-line'}>★</button>
            ))}
          </span>
        </div>
      ))}
      <textarea className="input mt-2" rows={3} placeholder="Share your experience…"
        value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn-primary mt-4 w-full" disabled={busy} onClick={submit}>
        {busy ? 'Posting…' : 'Submit review'}
      </button>
    </Modal>
  );
}
