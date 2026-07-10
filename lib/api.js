import { NextResponse } from 'next/server';
import { q } from './db';

export const j = (data, status = 200) => NextResponse.json(data, { status });
export const bad = (message, status = 400) => NextResponse.json({ error: message }, { status });

export function handle(fn) {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (e) {
      return bad(e.message || 'Server error', e.status || 500);
    }
  };
}

// Attach key amenities (up to 3, preferred first) to a list of property rows
export async function attachKeyAmenities(rows) {
  if (!rows.length) return rows;
  const ids = rows.map((r) => r.id);
  const links = await q(
    `SELECT pa.property_id, a.amenity_name FROM property_amenities pa
     JOIN amenities a ON a.id = pa.amenity_id WHERE pa.property_id = ANY($1)`,
    [ids]
  );
  const preferred = ['Borehole', 'Solar Power', 'WiFi', 'Walled and Gated', 'Swimming Pool', 'Furnished'];
  const byProp = {};
  for (const l of links) (byProp[l.property_id] ||= []).push(l.amenity_name);
  for (const r of rows) {
    const names = (byProp[r.id] || []).sort((a, b) => {
      const ia = preferred.indexOf(a), ib = preferred.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    r.key_amenities = names.slice(0, 3);
  }
  return rows;
}

export const LIST_SELECT = `
  SELECT p.*,
    (SELECT ROUND(AVG(overall_rating)::numeric, 1)::float FROM reviews WHERE property_id = p.id) AS avg_rating,
    (SELECT COUNT(*)::int FROM reviews WHERE property_id = p.id) AS review_count,
    (SELECT image_url FROM property_images WHERE property_id = p.id ORDER BY is_main DESC, id ASC LIMIT 1) AS main_image
  FROM properties p`;
