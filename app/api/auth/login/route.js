import bcrypt from 'bcryptjs';
import { one } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req) => {
  const { email, password } = await req.json();
  const row = await one('SELECT * FROM users WHERE email = $1', [String(email || '').toLowerCase().trim()]);
  if (!row || !(await bcrypt.compare(password || '', row.password_hash))) {
    return bad('Invalid email or password', 401);
  }
  const { password_hash, ...user } = row;
  await createSession(user);
  return j({ user });
});
