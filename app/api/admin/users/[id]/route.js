import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const DELETE = handle(async (req, { params }) => {
  const { id } = await params;
  await requireUser(['admin']);
  const target = await one('SELECT role FROM users WHERE id = $1', [id]);
  if (!target) return bad('User not found', 404);
  if (target.role === 'admin') return bad('Cannot remove an admin', 403);
  await q('DELETE FROM users WHERE id = $1', [id]);
  return j({ ok: true });
});
