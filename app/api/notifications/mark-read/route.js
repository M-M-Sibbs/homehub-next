import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const POST = handle(async () => {
  const user = await requireUser();
  await q('UPDATE notifications SET is_read = 1 WHERE user_id = $1', [user.id]);
  return j({ ok: true });
});
