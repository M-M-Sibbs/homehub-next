'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthContext';
import { api } from '@/lib/format';

const TYPES = ['House', 'Cottage', 'Apartment', 'Room', 'Townhouse'];
const ROOM_LABELS = ['Exterior', 'Living Room', 'Bedroom', 'Kitchen', 'Bathroom', 'Yard', 'Other'];

export default function ListingForm({ editId }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [form, setForm] = useState({
    title: '', description: '', property_type: 'House', rent_price: '', deposit: '',
    province: '', city: '', suburb: '', address: '',
    bedrooms: '1', bathrooms: '1', floor_area: '', yard_size: '',
    distance_cbd: '', distance_school: '', distance_hospital: '',
  });
  const [amenities, setAmenities] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]); // { file, label, url }
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!!editId);

  useEffect(() => {
    api('GET', '/api/properties/amenities-list').then((d) => setAmenities(d.amenities)).catch(() => {});
    if (editId) {
      api('GET', '/api/properties/' + editId).then((d) => {
        const p = d.property;
        setForm({
          title: p.title, description: p.description || '', property_type: p.property_type,
          rent_price: String(p.rent_price), deposit: p.deposit ? String(p.deposit) : '',
          province: p.province || '', city: p.city, suburb: p.suburb || '', address: p.address || '',
          bedrooms: String(p.bedrooms), bathrooms: String(p.bathrooms),
          floor_area: p.floor_area ? String(p.floor_area) : '', yard_size: p.yard_size ? String(p.yard_size) : '',
          distance_cbd: p.distance_cbd ?? '', distance_school: p.distance_school ?? '',
          distance_hospital: p.distance_hospital ?? '',
        });
        setSelected(new Set(p.amenities.map((a) => a.id)));
        setExistingImages(p.images || []);
        setLoading(false);
      }).catch(() => { alert('Listing not found'); router.push('/dashboard'); });
    }
  }, [editId, router]);

  if (ready && (!user || user.role !== 'landlord')) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="font-semibold">Only landlord accounts can manage listings.</p>
        <Link href="/login" className="btn-primary mt-4 inline-flex">Log in as a landlord</Link>
      </div>
    );
  }
  if (loading) return <div className="p-16 text-center text-ink-soft">Loading…</div>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const byCat = {};
  amenities.forEach((a) => (byCat[a.category] ||= []).push(a));

  function addFiles(fileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    setNewFiles((prev) => [...prev, ...files.map((file) => ({
      file, label: 'Other', url: URL.createObjectURL(file),
    }))]);
  }

  async function removeExisting(imgId) {
    try {
      await api('DELETE', `/api/properties/${editId}/images/${imgId}`);
      setExistingImages(existingImages.filter((i) => i.id !== imgId));
    } catch (e) { alert(e.message); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form, amenity_ids: Array.from(selected) };
      let propId = editId;
      if (editId) await api('PUT', '/api/properties/' + editId, payload);
      else {
        const d = await api('POST', '/api/properties', payload);
        propId = d.property.id;
      }
      if (newFiles.length) {
        const fd = new FormData();
        newFiles.forEach((nf) => { fd.append('images', nf.file); fd.append('room_labels', nf.label); });
        await api('POST', `/api/properties/${propId}/images`, fd, true);
      }
      router.push('/listing/' + propId);
    } catch (err) {
      alert(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="section-title mb-6">{editId ? 'Edit listing' : 'Add a new listing'}</h1>
      <form onSubmit={submit} className="space-y-8">
        <Section title="Basic information">
          <Field label="Property title *">
            <input className="input" required value={form.title} onChange={set('title')}
              placeholder="e.g. Modern 3-bedroom house in Mount Pleasant" />
          </Field>
          <Field label="Description">
            <textarea className="input" rows={4} value={form.description} onChange={set('description')}
              placeholder="Describe the home, the neighbourhood and what makes it special." />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Property type *">
              <select className="input" value={form.property_type} onChange={set('property_type')}>
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Monthly rent (USD) *">
              <input className="input" type="number" min="0" required value={form.rent_price} onChange={set('rent_price')} />
            </Field>
            <Field label="Deposit (USD)">
              <input className="input" type="number" min="0" value={form.deposit} onChange={set('deposit')} />
            </Field>
          </div>
        </Section>

        <Section title="Location">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Province"><input className="input" value={form.province} onChange={set('province')} placeholder="Harare" /></Field>
            <Field label="City *"><input className="input" required value={form.city} onChange={set('city')} placeholder="Harare" /></Field>
            <Field label="Suburb"><input className="input" value={form.suburb} onChange={set('suburb')} placeholder="Borrowdale" /></Field>
          </div>
          <Field label="Street address">
            <input className="input" value={form.address} onChange={set('address')} placeholder="12 Hogerty Hill Road" />
          </Field>
        </Section>

        <Section title="Specifications">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Bedrooms"><input className="input" type="number" min="0" value={form.bedrooms} onChange={set('bedrooms')} /></Field>
            <Field label="Bathrooms"><input className="input" type="number" min="0" value={form.bathrooms} onChange={set('bathrooms')} /></Field>
            <Field label="Floor area (m²)"><input className="input" type="number" min="0" value={form.floor_area} onChange={set('floor_area')} /></Field>
            <Field label="Yard size (m²)"><input className="input" type="number" min="0" value={form.yard_size} onChange={set('yard_size')} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Field label="km to CBD"><input className="input" type="number" min="0" step="0.1" value={form.distance_cbd} onChange={set('distance_cbd')} /></Field>
            <Field label="km to school"><input className="input" type="number" min="0" step="0.1" value={form.distance_school} onChange={set('distance_school')} /></Field>
            <Field label="km to hospital"><input className="input" type="number" min="0" step="0.1" value={form.distance_hospital} onChange={set('distance_hospital')} /></Field>
          </div>
        </Section>

        <Section title="Amenities & benefits">
          {Object.entries(byCat).map(([cat, list]) => (
            <div key={cat} className="mb-3">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">{cat}</p>
              <div className="flex flex-wrap gap-1.5">
                {list.map((a) => {
                  const on = selected.has(a.id);
                  return (
                    <button key={a.id} type="button" className={on ? 'chip-on' : 'chip-off'}
                      onClick={() => {
                        const next = new Set(selected);
                        on ? next.delete(a.id) : next.add(a.id);
                        setSelected(next);
                      }}>
                      {a.amenity_name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </Section>

        <Section title="Photos">
          <p className="mb-3 text-sm text-ink-soft">
            Upload photos of the house and individual rooms. The first photo becomes the main image.
          </p>
          <div className="flex flex-wrap gap-3">
            {existingImages.map((img) => (
              <div key={img.id} className="relative">
                <img src={img.image_url} alt="" className="h-24 w-24 rounded-lg object-cover" />
                <button type="button" onClick={() => removeExisting(img.id)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs shadow">✕</button>
                <p className="mt-0.5 w-24 truncate text-center text-[10px] text-ink-soft">{img.room_label}</p>
              </div>
            ))}
            {newFiles.map((nf, i) => (
              <div key={i} className="relative">
                <img src={nf.url} alt="" className="h-24 w-24 rounded-lg object-cover" />
                <button type="button"
                  onClick={() => setNewFiles(newFiles.filter((_, j) => j !== i))}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs shadow">✕</button>
                <select className="mt-0.5 w-24 rounded border border-line text-[10px]"
                  value={nf.label}
                  onChange={(e) => setNewFiles(newFiles.map((x, j) => j === i ? { ...x, label: e.target.value } : x))}>
                  {ROOM_LABELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            ))}
            <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line text-ink-soft hover:border-primary hover:text-primary">
              <span className="text-xl">+</span>
              <span className="text-[11px]">Add photos</span>
              <input type="file" hidden multiple accept="image/jpeg,image/png,image/webp"
                onChange={(e) => addFiles(e.target.files)} />
            </label>
          </div>
        </Section>

        <div className="flex justify-end gap-3">
          <Link href="/dashboard" className="btn-ghost">Cancel</Link>
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Saving…' : editId ? 'Save changes' : 'Publish listing'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="card p-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, children }) {
  return <div><label className="label">{label}</label>{children}</div>;
}
