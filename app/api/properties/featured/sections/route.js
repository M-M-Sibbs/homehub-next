import { q } from '@/lib/db';
import { j, handle, attachKeyAmenities, LIST_SELECT } from '@/lib/api';

export const GET = handle(async () => {
  const recent = await q(
    `${LIST_SELECT} WHERE p.status = 'approved' ORDER BY p.created_at DESC, p.id DESC LIMIT 6`);
  const topRated = await q(
    `${LIST_SELECT} WHERE p.status = 'approved'
      AND (SELECT COUNT(*) FROM reviews WHERE property_id = p.id) > 0
     ORDER BY (SELECT AVG(overall_rating) FROM reviews WHERE property_id = p.id) DESC LIMIT 6`);
  const popularLocations = await q(
    `SELECT city, suburb, COUNT(*)::int AS cnt FROM properties WHERE status = 'approved'
     GROUP BY city, suburb ORDER BY cnt DESC, suburb ASC LIMIT 6`);
  await attachKeyAmenities(recent);
  await attachKeyAmenities(topRated);
  return j({ recent, topRated, popularLocations });
});
