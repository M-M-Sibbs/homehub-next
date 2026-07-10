import { del } from '@vercel/blob';
import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const DELETE = handle(async (req, { params }) => {
  const { id, imageId } = await params;
  const user = await requireUser(['landlord', 'admin']);
  const prop = await one('SELECT * FROM properties WHERE id = $1', [id]);
  if (!prop) return bad('Listing not found', 404);
  if (user.role !== 'admin' && prop.landlord_id !== user.id) return bad('Not your listing', 403);

  const img = await one('SELECT * FROM property_images WHERE id = $1 AND property_id = $2', [imageId, id]);
  if (img) {
    await q('DELETE FROM property_images WHERE id = $1', [imageId]);
    try { if (img.image_url.includes('blob.vercel-storage.com')) await del(img.image_url); } catch {}
  }
  return j({ ok: true });
});
