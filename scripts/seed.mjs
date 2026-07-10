// Seed script: creates schema + demo data in Postgres
// Usage: DATABASE_URL=postgres://... node scripts/seed.mjs
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false },
});

const run = (text, params) => pool.query(text, params);

async function main() {
  console.log('Dropping & recreating tables…');
  await run(`
    DROP TABLE IF EXISTS notifications, messages, conversations, favorites, reviews,
      property_images, property_amenities, amenities, properties, users CASCADE;

    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      fullname TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'tenant',
      profile_picture TEXT,
      bio TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE properties (
      id SERIAL PRIMARY KEY,
      landlord_id INT REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      property_type TEXT DEFAULT 'House',
      rent_price INT NOT NULL DEFAULT 0,
      deposit INT,
      bedrooms INT DEFAULT 1,
      bathrooms INT DEFAULT 1,
      floor_area INT,
      yard_size INT,
      distance_cbd REAL,
      distance_school REAL,
      distance_hospital REAL,
      province TEXT,
      city TEXT NOT NULL,
      suburb TEXT,
      address TEXT,
      status TEXT DEFAULT 'approved',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE amenities (
      id SERIAL PRIMARY KEY,
      amenity_name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      icon TEXT
    );

    CREATE TABLE property_amenities (
      property_id INT REFERENCES properties(id) ON DELETE CASCADE,
      amenity_id INT REFERENCES amenities(id) ON DELETE CASCADE,
      PRIMARY KEY (property_id, amenity_id)
    );

    CREATE TABLE property_images (
      id SERIAL PRIMARY KEY,
      property_id INT REFERENCES properties(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      room_label TEXT DEFAULT 'Other',
      is_main INT DEFAULT 0
    );

    CREATE TABLE reviews (
      id SERIAL PRIMARY KEY,
      property_id INT REFERENCES properties(id) ON DELETE CASCADE,
      tenant_id INT REFERENCES users(id) ON DELETE CASCADE,
      overall_rating INT NOT NULL,
      location_rating INT,
      security_rating INT,
      cleanliness_rating INT,
      value_rating INT,
      review_text TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (property_id, tenant_id)
    );

    CREATE TABLE favorites (
      tenant_id INT REFERENCES users(id) ON DELETE CASCADE,
      property_id INT REFERENCES properties(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (tenant_id, property_id)
    );

    CREATE TABLE conversations (
      id SERIAL PRIMARY KEY,
      property_id INT REFERENCES properties(id) ON DELETE CASCADE,
      tenant_id INT REFERENCES users(id) ON DELETE CASCADE,
      landlord_id INT REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (property_id, tenant_id)
    );

    CREATE TABLE messages (
      id SERIAL PRIMARY KEY,
      conversation_id INT REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id INT REFERENCES users(id) ON DELETE CASCADE,
      message TEXT,
      attachment_url TEXT,
      attachment_name TEXT,
      is_read INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE notifications (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      type TEXT,
      content TEXT,
      link TEXT,
      is_read INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  console.log('Seeding amenities…');
  const amenities = [
    ['Borehole', 'Water & Power', 'droplet'],
    ['Municipal Water', 'Water & Power', 'droplets'],
    ['Solar Power', 'Water & Power', 'sun'],
    ['ZESA Prepaid Meter', 'Water & Power', 'zap'],
    ['Backup Generator', 'Water & Power', 'zap-off'],
    ['WiFi', 'Connectivity', 'wifi'],
    ['Fiber Internet', 'Connectivity', 'cable'],
    ['Walled and Gated', 'Security', 'shield'],
    ['Electric Fence', 'Security', 'shield-check'],
    ['CCTV', 'Security', 'camera'],
    ['Swimming Pool', 'Outdoors', 'waves'],
    ['Garden', 'Outdoors', 'flower'],
    ['Garage', 'Parking', 'warehouse'],
    ['Carport', 'Parking', 'car'],
    ['Near Schools', 'Location', 'school'],
    ['Near Hospital', 'Location', 'cross'],
    ['Near Shops', 'Location', 'shopping-bag'],
    ['Near Transport', 'Location', 'bus'],
    ['Furnished', 'Comfort', 'sofa'],
    ['Air Conditioning', 'Comfort', 'wind'],
    ['Pet Friendly', 'Comfort', 'paw-print'],
  ];
  const aid = {};
  for (const [name, cat, icon] of amenities) {
    const r = await run(
      'INSERT INTO amenities (amenity_name, category, icon) VALUES ($1,$2,$3) RETURNING id',
      [name, cat, icon]
    );
    aid[name] = r.rows[0].id;
  }

  console.log('Seeding users…');
  const hash = await bcrypt.hash('password123', 10);
  const users = [
    ['Tatenda Moyo', 'tatenda.landlord@homehub.test', '+263 77 111 2222', 'landlord'],
    ['Rumbidzai Chikafu', 'rumbi.landlord@homehub.test', '+263 77 333 4444', 'landlord'],
    ['Farai Ncube', 'farai.tenant@homehub.test', '+263 78 555 6666', 'tenant'],
    ['Chiedza Marufu', 'chiedza.tenant@homehub.test', '+263 78 777 8888', 'tenant'],
    ['Admin User', 'admin@homehub.test', '+263 71 000 0000', 'admin'],
  ];
  const uid = {};
  for (const [fullname, email, phone, role] of users) {
    const r = await run(
      'INSERT INTO users (fullname, email, phone, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [fullname, email, phone, hash, role]
    );
    uid[email] = r.rows[0].id;
  }
  const tatenda = uid['tatenda.landlord@homehub.test'];
  const rumbi = uid['rumbi.landlord@homehub.test'];
  const farai = uid['farai.tenant@homehub.test'];
  const chiedza = uid['chiedza.tenant@homehub.test'];

  console.log('Seeding properties…');
  const U = (id) => `https://images.unsplash.com/${id}?w=1200&q=75`;
  const props = [
    {
      landlord: tatenda,
      title: '4-Bedroom Family House in Borrowdale',
      description:
        'Spacious family home in leafy Borrowdale with a large walled yard, borehole, solar backup and a sparkling pool. Walking distance to Borrowdale Village. Ideal for a family wanting security and space.',
      type: 'House', rent: 1500, deposit: 3000, bd: 4, ba: 3, floor: 320, yard: 2000,
      dcbd: 8.5, dsch: 1.2, dhosp: 4.0, province: 'Harare', city: 'Harare', suburb: 'Borrowdale',
      address: '12 Hogerty Hill Road',
      amenities: ['Borehole', 'Solar Power', 'WiFi', 'Walled and Gated', 'Electric Fence', 'CCTV', 'Swimming Pool', 'Garden', 'Garage', 'Near Schools', 'Furnished', 'ZESA Prepaid Meter', 'Municipal Water'],
      images: [
        [U('photo-1600585154340-be6161a56a0c'), 'Exterior'],
        [U('photo-1600210492486-724fe5c67fb0'), 'Living Room'],
        [U('photo-1556911220-bff31c812dba'), 'Kitchen'],
        [U('photo-1584622650111-993a426fbf0a'), 'Bathroom'],
      ],
    },
    {
      landlord: rumbi,
      title: 'Modern 2-Bed Apartment in Avondale',
      description:
        'Stylish second-floor apartment close to Avondale shops. Fiber-ready, prepaid ZESA, secure complex parking. Perfect for young professionals.',
      type: 'Apartment', rent: 850, deposit: 1700, bd: 2, ba: 2, floor: 110, yard: null,
      dcbd: 4.2, dsch: 2.0, dhosp: 1.5, province: 'Harare', city: 'Harare', suburb: 'Avondale',
      address: '7 King George Road',
      amenities: ['WiFi', 'Fiber Internet', 'Walled and Gated', 'CCTV', 'Carport', 'Near Shops', 'ZESA Prepaid Meter', 'Municipal Water', 'Air Conditioning'],
      images: [
        [U('photo-1522708323590-d24dbb6b0267'), 'Living Room'],
        [U('photo-1502672260266-1c1ef2d93688'), 'Bedroom'],
        [U('photo-1484154218962-a197022b5858'), 'Kitchen'],
      ],
    },
    {
      landlord: tatenda,
      title: 'Cozy Garden Cottage in Mount Pleasant',
      description:
        'Self-contained one-bed cottage on a quiet property near the university. Own entrance, shared borehole, lovely private garden corner. Water and WiFi included in rent.',
      type: 'Cottage', rent: 480, deposit: 480, bd: 1, ba: 1, floor: 55, yard: 150,
      dcbd: 6.8, dsch: 0.8, dhosp: 3.2, province: 'Harare', city: 'Harare', suburb: 'Mount Pleasant',
      address: '23 Fisher Avenue',
      amenities: ['Borehole', 'WiFi', 'Walled and Gated', 'Garden', 'Near Schools', 'Pet Friendly', 'Furnished'],
      images: [
        [U('photo-1568605114967-8130f3a36994'), 'Exterior'],
        [U('photo-1493809842364-78817add7ffb'), 'Living Room'],
        [U('photo-1600607687939-ce8a6c25118c'), 'Bedroom'],
      ],
    },
    {
      landlord: rumbi,
      title: 'Affordable 1-Bedroom Apartment, Eastlea',
      description:
        'Neat and secure one-bed flat close to town. Prepaid electricity, reliable municipal water, minutes from kombi routes. Great value for a single tenant or couple.',
      type: 'Apartment', rent: 220, deposit: 440, bd: 1, ba: 1, floor: 48, yard: null,
      dcbd: 3.5, dsch: 1.5, dhosp: 2.8, province: 'Harare', city: 'Harare', suburb: 'Eastlea',
      address: '4 Samora Machel Ave East',
      amenities: ['Municipal Water', 'ZESA Prepaid Meter', 'Walled and Gated', 'Near Transport', 'Near Shops'],
      images: [
        [U('photo-1560448204-e02f11c3d0e2'), 'Living Room'],
        [U('photo-1600566753086-00f18fb6b3ea'), 'Bathroom'],
      ],
    },
    {
      landlord: tatenda,
      title: 'Family Townhouse in Hillside, Bulawayo',
      description:
        'Three-bed townhouse in a secure Hillside complex. Solar geyser, carport, small private garden. Close to good schools and Hillside Dams.',
      type: 'Townhouse', rent: 320, deposit: 640, bd: 3, ba: 2, floor: 140, yard: 200,
      dcbd: 5.0, dsch: 0.9, dhosp: 3.5, province: 'Bulawayo', city: 'Bulawayo', suburb: 'Hillside',
      address: '15 Cecil Avenue',
      amenities: ['Solar Power', 'Municipal Water', 'Walled and Gated', 'Carport', 'Garden', 'Near Schools', 'Pet Friendly'],
      images: [
        [U('photo-1570129477492-45c003edd2be'), 'Exterior'],
        [U('photo-1600121848594-d8644e57abab'), 'Living Room'],
      ],
    },
    {
      landlord: rumbi,
      title: 'Studio Room in Hillside, Bulawayo',
      description:
        'Compact furnished studio with own bathroom, ideal for a student or young professional. Shared borehole water, safe neighbourhood, on a main kombi route.',
      type: 'Room', rent: 120, deposit: 120, bd: 1, ba: 1, floor: 28, yard: null,
      dcbd: 4.5, dsch: 1.1, dhosp: 4.2, province: 'Bulawayo', city: 'Bulawayo', suburb: 'Hillside',
      address: '31 Matopos Road',
      amenities: ['Borehole', 'Furnished', 'Near Transport', 'Near Schools', 'Walled and Gated'],
      images: [
        [U('photo-1507089947368-19c1da9775ae'), 'Bedroom'],
        [U('photo-1600607687920-4e2a09cf159d'), 'Bathroom'],
      ],
    },
  ];

  const pid = [];
  for (const p of props) {
    const r = await run(
      `INSERT INTO properties (landlord_id, title, description, property_type, rent_price, deposit,
        bedrooms, bathrooms, floor_area, yard_size, distance_cbd, distance_school, distance_hospital,
        province, city, suburb, address, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'approved') RETURNING id`,
      [p.landlord, p.title, p.description, p.type, p.rent, p.deposit, p.bd, p.ba, p.floor, p.yard,
       p.dcbd, p.dsch, p.dhosp, p.province, p.city, p.suburb, p.address]
    );
    const id = r.rows[0].id;
    pid.push(id);
    for (const name of p.amenities) {
      await run('INSERT INTO property_amenities (property_id, amenity_id) VALUES ($1,$2)', [id, aid[name]]);
    }
    for (let i = 0; i < p.images.length; i++) {
      await run(
        'INSERT INTO property_images (property_id, image_url, room_label, is_main) VALUES ($1,$2,$3,$4)',
        [id, p.images[i][0], p.images[i][1], i === 0 ? 1 : 0]
      );
    }
  }

  console.log('Seeding reviews…');
  const reviews = [
    [pid[0], farai, 5, 5, 5, 4, 4, 'Beautiful home, the borehole and solar meant we never worried about cuts. Landlord is responsive and fair.'],
    [pid[0], chiedza, 4, 5, 4, 4, 4, 'Lovely quiet street and great space for kids. Pool maintenance is included which is a bonus.'],
    [pid[1], farai, 5, 5, 4, 5, 4, 'Modern finishes, fiber was installed within a week of moving in. Very secure complex.'],
    [pid[2], chiedza, 5, 4, 5, 5, 5, 'The cottage is charming and the garden corner is my favourite spot. Great value with WiFi included.'],
    [pid[4], farai, 4, 4, 4, 4, 5, 'Solid family townhouse near excellent schools. Solar geyser saves a lot on power.'],
  ];
  for (const [propertyId, tenantId, o, l, s, c, v, text] of reviews) {
    await run(
      `INSERT INTO reviews (property_id, tenant_id, overall_rating, location_rating, security_rating,
        cleanliness_rating, value_rating, review_text) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [propertyId, tenantId, o, l, s, c, v, text]
    );
  }

  console.log('\nSeed complete. Demo accounts (password: password123):');
  console.log('  Landlord: tatenda.landlord@homehub.test');
  console.log('  Landlord: rumbi.landlord@homehub.test');
  console.log('  Tenant:   farai.tenant@homehub.test');
  console.log('  Tenant:   chiedza.tenant@homehub.test');
  console.log('  Admin:    admin@homehub.test');
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
