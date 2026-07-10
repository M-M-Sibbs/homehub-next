import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  await requireUser(['admin']);
  const users = await q(
    'SELECT id, fullname, email, phone, role, created_at FROM users ORDER BY id');
  return j({ users });
});
