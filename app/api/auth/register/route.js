import bcrypt from 'bcryptjs';
import { q, one } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req) => {
  const { fullname, email, phone, password, role } = await req.json();
  if (!fullname?.trim() || !email?.trim() || !password) return bad('All fields are required');
  if (password.length < 6) return bad('Password must be at least 6 characters');
  if (!['tenant', 'landlord'].includes(role)) return bad('Invalid role');

  const existing = await one('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
  if (existing) return bad('An account with that email already exists');

  const hash = await bcrypt.hash(password, 10);
  const rows = await q(
    `INSERT INTO users (fullname, email, phone, password_hash, role)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING id, fullname, email, phone, role, profile_picture, bio, created_at`,
    [fullname.trim(), email.toLowerCase().trim(), phone || '', hash, role]
  );
  const user = rows[0];
  await createSession(user);
  return j({ user }, 201);
});
