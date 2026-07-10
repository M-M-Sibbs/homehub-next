import { put } from '@vercel/blob';
import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const conversation = await one('SELECT * FROM conversations WHERE id = $1', [id]);
  if (!conversation) return bad('Conversation not found', 404);
  if (conversation.tenant_id !== user.id && conversation.landlord_id !== user.id)
    return bad('Not allowed', 403);

  let text = null, attachmentUrl = null, attachmentName = null;
  const ctype = req.headers.get('content-type') || '';
  if (ctype.includes('multipart/form-data')) {
    const form = await req.formData();
    text = form.get('message') || null;
    const file = form.get('attachment');
    if (file && typeof file !== 'string' && file.size) {
      if (!process.env.BLOB_READ_WRITE_TOKEN)
        return bad('Attachments need a Vercel Blob store connected to the project.', 501);
      const blob = await put(`chat/${id}/${file.name}`, file, { access: 'public', addRandomSuffix: true });
      attachmentUrl = blob.url;
      attachmentName = file.name;
    }
  } else {
    const b = await req.json();
    text = b.message || null;
  }
  if (!text && !attachmentUrl) return bad('Message is empty');

  const message = await one(
    `INSERT INTO messages (conversation_id, sender_id, message, attachment_url, attachment_name)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [id, user.id, text, attachmentUrl, attachmentName]);

  const recipient = conversation.tenant_id === user.id ? conversation.landlord_id : conversation.tenant_id;
  await q('INSERT INTO notifications (user_id, type, content, link) VALUES ($1,$2,$3,$4)',
    [recipient, 'message', `New message from ${user.fullname}`, '/messages?c=' + id]);

  return j({ message }, 201);
});
