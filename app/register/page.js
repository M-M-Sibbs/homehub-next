'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';
import { api } from '@/lib/format';

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ fullname: '', email: '', phone: '', password: '' });
  const [role, setRole] = useState('tenant');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('POST', '/api/auth/register', { ...form, role });
      await refresh();
      router.push(role === 'landlord' ? '/dashboard' : '/');
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-ink-soft">Join HomeHub Zimbabwe today</p>
      {error && <p className="mt-4 rounded-lg bg-primary-light p-3 text-sm text-primary">{error}</p>}
      <div className="mt-6 grid grid-cols-2 gap-2">
        {[['tenant', "I'm looking to rent"], ['landlord', "I'm a landlord"]].map(([r, label]) => (
          <button key={r} type="button" onClick={() => setRole(r)}
            className={role === r ? 'chip-on justify-center py-3' : 'chip-off justify-center py-3'}>
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div><label className="label">Full name</label>
          <input className="input" required value={form.fullname} onChange={set('fullname')} /></div>
        <div><label className="label">Email address</label>
          <input className="input" type="email" required value={form.email} onChange={set('email')} /></div>
        <div><label className="label">Phone number</label>
          <input className="input" type="tel" required value={form.phone} onChange={set('phone')} /></div>
        <div><label className="label">Password</label>
          <input className="input" type="password" required minLength={6} value={form.password} onChange={set('password')} />
          <p className="mt-1 text-xs text-ink-soft">Use 6 or more characters.</p></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="mt-4 text-center text-sm">
        Already have an account? <Link className="font-semibold text-primary" href="/login">Log in</Link>
      </p>
    </div>
  );
}
