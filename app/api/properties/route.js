import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, handle, attachKeyAmenities, LIST_SELECT } from '@/lib/api';

export const GET = handle(async (req) => {
  const sp = new URL(req.url).searchParams;
  const conds = [];
  const vals = [];
  const add = (frag, v) => { vals.push(v); conds.push(frag.replaceAll('?', '$' + vals.length)); };

  const landlordId = sp.get('landlord_id');
  if (landlordId) add('p.landlord_id = ?', Number(landlordId));
  else add('p.status = ?', 'approved');

  if (sp.get('q')) add('(p.title ILIKE ? OR p.city ILIKE ? OR p.suburb ILIKE ? OR p.address ILIKE ?)', `%${sp.get('q')}%`);
  if (sp.get('city')) add('p.city ILIKE ?', sp.get('city'));
  if (sp.get('suburb')) add('p.suburb ILIKE ?', sp.get('suburb'));
  if (sp.get('property_type')) add('p.property_type = ?', sp.get('property_type'));
  if (sp.get('min_price')) add('p.rent_price >= ?', Number(sp.get('min_price')));
  if (sp.get('max_price')) add('p.rent_price <= ?', Number(sp.get('max_price')));
  if (sp.get('bedrooms')) add('p.bedrooms >= ?', Number(sp.get('bedrooms')));
  if (sp.get('bathrooms')) add('p.bathrooms >= ?', Number(sp.get('bathrooms')));
  if (sp.get('max_distance_cbd')) add('p.distance_cbd <= ?', Number(sp.get('max_distance_cbd')));
  if (sp.get('min_rating'))
    add('(SELECT AVG(overall_rating) FROM reviews WHERE property_id = p.id) >= ?', Number(sp.get('min_rating')));

  for (const name of (sp.get('amenities') || '').split(',').filter(Boolean)) {
    add(
      `EXISTS (SELECT 1 FROM property_amenities pa JOIN amenities a ON a.id = pa.amenity_id
        WHERE pa.property_id = p.id AND a.amenity_name = ?)`,
      name
    );
  }

  const sortMap = {
    newest: 'p.created_at DESC, p.id DESC',
    price_asc: 'p.rent_price ASC',
    price_desc: 'p.rent_price DESC',
    rating_desc: '(SELECT AVG(overall_rating) FROM reviews WHERE property_id = p.id) DESC NULLS LAST',
  };
  const order = sortMap[sp.get('sort')] || 'p.id DESC';

  const rows = await q(`${LIST_SELECT} WHERE ${conds.join(' AND ')} ORDER BY ${order}`, vals);
  await attachKeyAmenities(rows);
  return j({ properties: rows, count: rows.length });
});

export const POST = handle(async (req) => {
  const user = await requireUser(['landlord']);
  const b = await req.json();
  if (!b.title?.trim() || !b.city?.trim() || !b.rent_price) {
    const e = new Error('Title, city and rent price are required'); e.status = 400; throw e;
  }
  const rows = await q(
    `INSERT INTO properties (landlord_id, title, description, property_type, rent_price, deposit,
      bedrooms, bathrooms, floor_area, yard_size, distance_cbd, distance_school, distance_hospital,
      province, city, suburb, address, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'approved') RETURNING *`,
    [user.id, b.title.trim(), b.description || '', b.property_type || 'House',
     Number(b.rent_price) || 0, b.deposit ? Number(b.deposit) : null,
     Number(b.bedrooms) || 1, Number(b.bathrooms) || 1,
     b.floor_area ? Number(b.floor_area) : null, b.yard_size ? Number(b.yard_size) : null,
     b.distance_cbd ? Number(b.distance_cbd) : null, b.distance_school ? Number(b.distance_school) : null,
     b.distance_hospital ? Number(b.distance_hospital) : null,
     b.province || '', b.city.trim(), b.suburb || '', b.address || '']
  );
  const property = rows[0];
  for (const aid of b.amenity_ids || []) {
    await q('INSERT INTO property_amenities (property_id, amenity_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [property.id, aid]);
  }
  return j({ property }, 201);
});
