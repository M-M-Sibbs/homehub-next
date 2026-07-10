import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const GET = handle(async (req, { params }) => {
  const { id } = await params;
  const reviews = await q(
    `SELECT r.*, u.fullname, u.profile_picture FROM reviews r
     JOIN users u ON u.id = r.tenant_id WHERE r.property_id = $1 ORDER BY r.created_at DESC`, [id]);
  return j({ reviews });
});

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(['tenant']);
  const b = await req.json();
  if (!b.overall_rating) return bad('Overall rating is required');
  const prop = await one('SELECT id, landlord_id, title FROM properties WHERE id = $1', [id]);
  if (!prop) return bad('Listing not found', 404);

  await q(
    `INSERT INTO reviews (property_id, tenant_id, overall_rating, location_rating, security_rating,
       cleanliness_rating, value_rating, review_text)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (property_id, tenant_id) DO UPDATE SET
       overall_rating = EXCLUDED.overall_rating, location_rating = EXCLUDED.location_rating,
       security_rating = EXCLUDED.security_rating, cleanliness_rating = EXCLUDED.cleanliness_rating,
       value_rating = EXCLUDED.value_rating, review_text = EXCLUDED.review_text, created_at = NOW()`,
    [id, user.id, b.overall_rating, b.location_rating || null, b.security_rating || null,
     b.cleanliness_rating || null, b.value_rating || null, b.review_text || '']
  );
  await q('INSERT INTO notifications (user_id, type, content, link) VALUES ($1,$2,$3,$4)',
    [prop.landlord_id, 'review', `${user.fullname} reviewed "${prop.title}"`, `/listing/${id}`]);
  return j({ ok: true }, 201);
});
