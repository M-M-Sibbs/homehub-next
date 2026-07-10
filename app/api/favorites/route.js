import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle, attachKeyAmenities, LIST_SELECT } from '@/lib/api';

export const GET = handle(async () => {
  const user = await requireUser();
  const rows = await q(
    `${LIST_SELECT} JOIN favorites f ON f.property_id = p.id
     WHERE f.tenant_id = $1 ORDER BY f.created_at DESC`, [user.id]);
  await attachKeyAmenities(rows);
  return j({ properties: rows });
});
