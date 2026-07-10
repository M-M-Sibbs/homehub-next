import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  await requireUser(['admin']);
  const counts = await one(`SELECT
    (SELECT COUNT(*)::int FROM users) AS total_users,
    (SELECT COUNT(*)::int FROM users WHERE role = 'tenant') AS tenants,
    (SELECT COUNT(*)::int FROM users WHERE role = 'landlord') AS landlords,
    (SELECT COUNT(*)::int FROM properties) AS total_properties,
    (SELECT COUNT(*)::int FROM properties WHERE status = 'pending') AS pending_properties,
    (SELECT COUNT(*)::int FROM reviews) AS total_reviews,
    (SELECT COALESCE(ROUND(AVG(rent_price))::int, 0) FROM properties) AS avg_rent`);
  const listings_by_city = await q(
    `SELECT city, COUNT(*)::int AS count FROM properties GROUP BY city ORDER BY count DESC`);
  return j({ ...counts, listings_by_city });
});
