'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { api, initials } from '@/lib/format';

export default function ProfilePage() {
  const { user, ready, refresh } = useAuth();
  const [form, setForm] = useState({ fullname: '', phone: '', bio: '' });
  const [pass, setPass] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (user) setForm({ fullname: user.fullname, phone: user.phone || '', bio: user.bio || '' });
  }, [user]);

  if (ready && !user) return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-semibold">Please log in to view your profile.</p>
      <Link href="/login" className="btn-primary mt-4 inline-flex">Log in</Link>
    </div>
  );
  if (!user) return null;

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2500); };

  async function saveProfile(e) {
    e.preventDefault();
    try { await api('PUT', '/api/users/me', form); await refresh(); flash('Profile updated.'); }
    catch (err) { alert(err.message); }
  }

  async function uploadAvatar(e) {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData(); fd.append('avatar', file);
    try { await api('POST', '/api/users/me/avatar', fd, true); await refresh(); flash('Photo updated.'); }
    catch (err) { alert(err.message); }
  }

  async function changePassword(e) {
    e.preventDefault();
    try {
      await api('PUT', '/api/users/me/password', pass);
      setPass({ current_password: '', new_password: '' });
      flash('Password updated.');
    } catch (err) { alert(err.message); }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="section-title">Profile & settings</h1>
      {msg && <p className="mt-3 rounded-lg bg-verified-light p-3 text-sm text-verified">{msg}</p>}

      <div className="mt-6 flex items-center gap-4">
        {user.profile_picture ? (
          <img src={user.profile_picture} alt="" className="h-18 w-18 rounded-full object-cover" style={{ width: 72, height: 72 }} />
        ) : (
          <span className="flex items-center justify-center rounded-full bg-terracotta-light text-xl font-semibold"
            style={{ width: 72, height: 72 }}>{initials(user.fullname)}</span>
        )}
        <div>
          <label className="btn-outline btn-sm cursor-pointer">
            Change photo<input type="file" hidden accept="image/*" onChange={uploadAvatar} />
          </label>
          <p className="mt-1.5 text-xs text-ink-soft">{user.email} · {user.role}</p>
        </div>
      </div>

      <form onSubmit={saveProfile} className="mt-6 space-y-4">
        <div><label className="label">Full name</label>
          <input className="input" value={form.fullname} onChange={(e) => setForm({ ...form, fullname: e.target.value })} /></div>
        <div><label className="label">Phone number</label>
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div><label className="label">About you</label>
          <textarea className="input" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
        <button className="btn-primary">Save changes</button>
      </form>

      <h2 className="mt-10 text-lg font-semibold">Change password</h2>
      <form onSubmit={changePassword} className="mt-4 space-y-4">
        <div><label className="label">Current password</label>
          <input className="input" type="password" required value={pass.current_password}
            onChange={(e) => setPass({ ...pass, current_password: e.target.value })} /></div>
        <div><label className="label">New password</label>
          <input className="input" type="password" required minLength={6} value={pass.new_password}
            onChange={(e) => setPass({ ...pass, new_password: e.target.value })} /></div>
        <button className="btn-outline">Update password</button>
      </form>
    </div>
  );
}
