import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  const user = await getUser();
  if (!user) return j({ count: 0 });
  const row = await one(
    'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = 0', [user.id]);
  return j({ count: row.count });
});
