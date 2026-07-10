import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  await requireUser(['admin']);
  const reviews = await q(
    `SELECT r.id, r.overall_rating, r.review_text, p.title AS property_title, u.fullname AS tenant_name
     FROM reviews r JOIN properties p ON p.id = r.property_id JOIN users u ON u.id = r.tenant_id
     ORDER BY r.id DESC`);
  return j({ reviews });
});
