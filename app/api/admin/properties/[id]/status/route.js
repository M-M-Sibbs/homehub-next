import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  await requireUser(['admin']);
  const { status } = await req.json();
  if (!['pending', 'approved', 'rejected'].includes(status)) return bad('Invalid status');
  await q('UPDATE properties SET status = $1 WHERE id = $2', [status, id]);
  return j({ ok: true });
});
