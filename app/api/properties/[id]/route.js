import { q, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const GET = handle(async (req, { params }) => {
  const { id } = await params;
  const property = await one(
    `SELECT p.*,
      (SELECT ROUND(AVG(overall_rating)::numeric,1)::float FROM reviews WHERE property_id = p.id) AS avg_rating,
      (SELECT COUNT(*)::int FROM reviews WHERE property_id = p.id) AS review_count
     FROM properties p WHERE p.id = $1`, [id]);
  if (!property) return bad('Listing not found', 404);

  property.images = await q(
    'SELECT * FROM property_images WHERE property_id = $1 ORDER BY is_main DESC, id ASC', [id]);
  property.amenities = await q(
    `SELECT a.* FROM amenities a JOIN property_amenities pa ON pa.amenity_id = a.id
     WHERE pa.property_id = $1 ORDER BY a.category, a.amenity_name`, [id]);
  property.landlord = await one(
    'SELECT id, fullname, phone, profile_picture, bio, created_at FROM users WHERE id = $1',
    [property.landlord_id]);
  return j({ property });
});

async function ownedProperty(id, user) {
  const prop = await one('SELECT * FROM properties WHERE id = $1', [id]);
  if (!prop) { const e = new Error('Listing not found'); e.status = 404; throw e; }
  if (user.role !== 'admin' && prop.landlord_id !== user.id) {
    const e = new Error('Not your listing'); e.status = 403; throw e;
  }
  return prop;
}

export const PUT = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(['landlord', 'admin']);
  await ownedProperty(id, user);
  const b = await req.json();
  await q(
    `UPDATE properties SET title=$1, description=$2, property_type=$3, rent_price=$4, deposit=$5,
      bedrooms=$6, bathrooms=$7, floor_area=$8, yard_size=$9, distance_cbd=$10,
      distance_school=$11, distance_hospital=$12, province=$13, city=$14, suburb=$15, address=$16
     WHERE id=$17`,
    [b.title, b.description || '', b.property_type || 'House', Number(b.rent_price) || 0,
     b.deposit ? Number(b.deposit) : null, Number(b.bedrooms) || 1, Number(b.bathrooms) || 1,
     b.floor_area ? Number(b.floor_area) : null, b.yard_size ? Number(b.yard_size) : null,
     b.distance_cbd ? Number(b.distance_cbd) : null, b.distance_school ? Number(b.distance_school) : null,
     b.distance_hospital ? Number(b.distance_hospital) : null,
     b.province || '', b.city, b.suburb || '', b.address || '', id]
  );
  if (Array.isArray(b.amenity_ids)) {
    await q('DELETE FROM property_amenities WHERE property_id = $1', [id]);
    for (const aid of b.amenity_ids) {
      await q('INSERT INTO property_amenities (property_id, amenity_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
        [id, aid]);
    }
  }
  return j({ ok: true });
});

export const DELETE = handle(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(['landlord', 'admin']);
  await ownedProperty(id, user);
  await q('DELETE FROM properties WHERE id = $1', [id]);
  return j({ ok: true });
});
