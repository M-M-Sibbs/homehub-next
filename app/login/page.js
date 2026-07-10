'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';
import { api } from '@/lib/format';

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('POST', '/api/auth/login', { email, password });
      await refresh();
      router.push('/');
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-ink-soft">Log in to your HomeHub account</p>
      {error && <p className="mt-4 rounded-lg bg-primary-light p-3 text-sm text-primary">{error}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><label className="label">Email address</label>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label">Password</label>
          <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="mt-4 text-center text-sm">
        New to HomeHub? <Link className="font-semibold text-primary" href="/register">Create an account</Link>
      </p>
      <div className="mt-6 rounded-xl bg-bg-soft p-4 text-xs leading-relaxed text-ink-soft">
        <strong className="text-ink">Demo accounts</strong> (password: password123)<br />
        Landlord: tatenda.landlord@homehub.test<br />
        Tenant: farai.tenant@homehub.test<br />
        Admin: admin@homehub.test
      </div>
    </div>
  );
}
