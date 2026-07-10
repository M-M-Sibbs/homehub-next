import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req) => {
  const user = await requireUser(['tenant']);
  const { property_id } = await req.json();
  const prop = await one('SELECT * FROM properties WHERE id = $1', [property_id]);
  if (!prop) return bad('Listing not found', 404);
  if (prop.landlord_id === user.id) return bad('You cannot message yourself');

  let conversation = await one(
    'SELECT * FROM conversations WHERE property_id = $1 AND tenant_id = $2', [property_id, user.id]);
  if (!conversation) {
    conversation = await one(
      'INSERT INTO conversations (property_id, tenant_id, landlord_id) VALUES ($1,$2,$3) RETURNING *',
      [property_id, user.id, prop.landlord_id]);
    await q('INSERT INTO notifications (user_id, type, content, link) VALUES ($1,$2,$3,$4)',
      [prop.landlord_id, 'inquiry', `${user.fullname} is interested in "${prop.title}"`, '/messages?c=' + conversation.id]);
  }
  return j({ conversation });
});
