import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  await requireUser(['admin']);
  const properties = await q(
    `SELECT p.id, p.title, p.city, p.rent_price, p.status, u.fullname AS landlord_name
     FROM properties p JOIN users u ON u.id = p.landlord_id ORDER BY p.id DESC`);
  return j({ properties });
});
