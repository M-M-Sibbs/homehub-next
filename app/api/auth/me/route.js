import { getUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  const user = await getUser();
  return j({ user });
});
