import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const GET = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const conversation = await one('SELECT * FROM conversations WHERE id = $1', [id]);
  if (!conversation) return bad('Conversation not found', 404);
  if (conversation.tenant_id !== user.id && conversation.landlord_id !== user.id && user.role !== 'admin')
    return bad('Not allowed', 403);

  await q('UPDATE messages SET is_read = 1 WHERE conversation_id = $1 AND sender_id <> $2', [id, user.id]);

  const property = await one(
    `SELECT p.*, (SELECT image_url FROM property_images WHERE property_id = p.id ORDER BY is_main DESC, id LIMIT 1) AS main_image
     FROM properties p WHERE p.id = $1`, [conversation.property_id]);
  const otherId = conversation.tenant_id === user.id ? conversation.landlord_id : conversation.tenant_id;
  const other_user = await one(
    'SELECT id, fullname, phone, profile_picture FROM users WHERE id = $1', [otherId]);
  const messages = await q(
    'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY id ASC', [id]);
  return j({ conversation, property, other_user, messages });
});
