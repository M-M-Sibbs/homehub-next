import { put } from '@vercel/blob';
import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(['landlord', 'admin']);
  const prop = await one('SELECT * FROM properties WHERE id = $1', [id]);
  if (!prop) return bad('Listing not found', 404);
  if (user.role !== 'admin' && prop.landlord_id !== user.id) return bad('Not your listing', 403);
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return bad('Image uploads need a Vercel Blob store. In your Vercel project: Storage → Create → Blob, then redeploy.', 501);
  }

  const form = await req.formData();
  const files = form.getAll('images');
  const labels = form.getAll('room_labels');
  const existing = await one('SELECT COUNT(*)::int AS c FROM property_images WHERE property_id = $1', [id]);
  let hasMain = existing.c > 0;
  const images = [];

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (typeof f === 'string' || !f.size) continue;
    const blob = await put(`properties/${id}/${f.name}`, f, { access: 'public', addRandomSuffix: true });
    const row = await one(
      'INSERT INTO property_images (property_id, image_url, room_label, is_main) VALUES ($1,$2,$3,$4) RETURNING *',
      [id, blob.url, labels[i] || 'Other', hasMain ? 0 : 1]);
    hasMain = true;
    images.push(row);
  }
  return j({ images }, 201);
});
