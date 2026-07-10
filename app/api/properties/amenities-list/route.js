import { q } from '@/lib/db';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  const amenities = await q('SELECT * FROM amenities ORDER BY category, amenity_name');
  return j({ amenities });
});
