import { q } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  const user = await getUser();
  if (!user) return j({ ids: [] });
  const rows = await q('SELECT property_id FROM favorites WHERE tenant_id = $1', [user.id]);
  return j({ ids: rows.map((r) => r.property_id) });
});
