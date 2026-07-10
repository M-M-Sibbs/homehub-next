import bcrypt from 'bcryptjs';
import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const PUT = handle(async (req) => {
  const me = await requireUser();
  const { current_password, new_password } = await req.json();
  if (!new_password || new_password.length < 6) return bad('New password must be at least 6 characters');
  const row = await one('SELECT password_hash FROM users WHERE id = $1', [me.id]);
  if (!(await bcrypt.compare(current_password || '', row.password_hash)))
    return bad('Current password is incorrect', 401);
  const hash = await bcrypt.hash(new_password, 10);
  await q('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, me.id]);
  return j({ ok: true });
});
