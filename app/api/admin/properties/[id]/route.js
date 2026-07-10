import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const DELETE = handle(async (req, { params }) => {
  const { id } = await params;
  await requireUser(['admin']);
  await q('DELETE FROM properties WHERE id = $1', [id]);
  return j({ ok: true });
});
