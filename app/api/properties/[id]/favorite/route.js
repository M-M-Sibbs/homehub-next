import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(['tenant', 'admin']);
  await q('INSERT INTO favorites (tenant_id, property_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
    [user.id, id]);
  return j({ ok: true });
});

export const DELETE = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(['tenant', 'admin']);
  await q('DELETE FROM favorites WHERE tenant_id = $1 AND property_id = $2', [user.id, id]);
  return j({ ok: true });
});
