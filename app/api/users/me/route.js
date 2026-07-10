import { one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const PUT = handle(async (req) => {
  const me = await requireUser();
  const b = await req.json();
  const user = await one(
    `UPDATE users SET fullname = $1, phone = $2, bio = $3 WHERE id = $4
     RETURNING id, fullname, email, phone, role, profile_picture, bio, created_at`,
    [b.fullname || me.fullname, b.phone || '', b.bio || '', me.id]);
  return j({ user });
});
