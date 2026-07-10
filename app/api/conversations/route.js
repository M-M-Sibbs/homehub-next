import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle } from '@/lib/api';

export const GET = handle(async () => {
  const user = await requireUser();
  const conversations = await q(
    `SELECT c.*,
      p.title AS property_title, p.rent_price,
      (SELECT image_url FROM property_images WHERE property_id = c.property_id ORDER BY is_main DESC, id LIMIT 1) AS property_image,
      t.fullname AS tenant_name, l.fullname AS landlord_name,
      (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1) AS last_message,
      (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1) AS last_message_at,
      (SELECT COUNT(*)::int FROM messages WHERE conversation_id = c.id AND sender_id <> $1 AND is_read = 0) AS unread_count
     FROM conversations c
     JOIN properties p ON p.id = c.property_id
     JOIN users t ON t.id = c.tenant_id
     JOIN users l ON l.id = c.landlord_id
     WHERE c.tenant_id = $1 OR c.landlord_id = $1
     ORDER BY (SELECT MAX(created_at) FROM messages WHERE conversation_id = c.id) DESC NULLS LAST,
       c.created_at DESC`, [user.id]);
  return j({ conversations });
});
