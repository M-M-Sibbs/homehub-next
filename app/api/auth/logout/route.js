import { destroySession } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const POST = handle(async () => {
  await destroySession();
  return j({ ok: true });
});
