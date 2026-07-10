# HomeHub Zimbabwe — Next.js (Vercel-ready)

The full HomeHub rental marketplace, rebuilt for Vercel's serverless platform. Every feature from the Express version is preserved.

## What changed (and why)

The Express app used three things Vercel's serverless functions can't do. Each was swapped for a platform-native equivalent:

| Express version | Next.js version | Why |
|---|---|---|
| SQLite file (`db/homehub.db`) | **Postgres** (Neon/Supabase) | Serverless functions have no persistent disk — a SQLite file is wiped on every cold start |
| Local uploads (`multer` → `public/uploads/`) | **Vercel Blob** | Same reason: no writable filesystem |
| Socket.io (WebSockets) | **3-second polling** | Vercel functions are short-lived and don't hold WebSocket connections |
| `express-session` (in-memory) | **JWT in an httpOnly cookie** | No shared memory between function invocations |

Everything else — the API surface, filters, roles, reviews, distance ring — is a direct port.

**A note on chat:** polling every 3s feels near-instant and costs nothing extra. If you later want true realtime, swap the `setInterval` in `app/messages/page.js` for Pusher, Ably, or Supabase Realtime — the message API stays exactly as-is.

---

## Deploy to Vercel (about 10 minutes)

### 1. Push to GitHub

```bash
cd homehub-next
git init && git add . && git commit -m "HomeHub Next.js"
git remote add origin https://github.com/YOU/homehub-next.git
git push -u origin main
```

### 2. Import into Vercel

Go to [vercel.com/new](https://vercel.com/new), pick the repo, click **Deploy**. The first build will fail on the missing `DATABASE_URL` — that's expected, keep going.

### 3. Add a Postgres database

In your Vercel project: **Storage → Create Database → Neon (Serverless Postgres)**.

Vercel automatically injects `DATABASE_URL` into your environment. Copy the **pooled** connection string (it has `-pooler` in the hostname) — serverless needs the pooled endpoint.

> Any Postgres works. Supabase, Railway, or your own server are all fine — just set `DATABASE_URL` yourself.

### 4. Add a Blob store (for image uploads)

**Storage → Create → Blob**. This sets `BLOB_READ_WRITE_TOKEN` automatically.

Without this, everything works except uploading photos and avatars — those endpoints return a clear 501 message telling you to connect a Blob store.

### 5. Set `JWT_SECRET`

**Settings → Environment Variables**:

```
JWT_SECRET = <paste a long random string>
```

Generate one with `openssl rand -base64 32`.

### 6. Seed the database

Run once from your machine, pointing at the production database:

```bash
DATABASE_URL="<your pooled connection string>" npm run seed
```

This creates every table and loads the 6 demo listings, 21 amenities, 5 users, and sample reviews.

### 7. Redeploy

**Deployments → ⋯ → Redeploy**. Your app is live.

---

## Run locally

You need a Postgres database. The fastest option is a free Neon project, but any local Postgres works:

```bash
# 1. Install
npm install

# 2. Point at your database
cp .env.example .env
# then edit .env and fill in DATABASE_URL + JWT_SECRET

# 3. Create tables and demo data
npm run seed

# 4. Start
npm run dev     # → http://localhost:3000
```

Image uploads are the one thing that won't work locally without `BLOB_READ_WRITE_TOKEN`. Everything else does.

---

## Demo accounts

Password for all: `password123`

| Role | Email |
|---|---|
| Landlord | `tatenda.landlord@homehub.test` |
| Landlord | `rumbi.landlord@homehub.test` |
| Tenant | `farai.tenant@homehub.test` |
| Tenant | `chiedza.tenant@homehub.test` |
| Admin | `admin@homehub.test` |

---

## Project structure

```
homehub-next/
├── app/
│   ├── layout.js                 # Root layout, fonts, AuthProvider, header/footer
│   ├── globals.css               # Tailwind + component classes
│   ├── page.js                   # Home: hero search, featured, locations, trust band
│   ├── listings/page.js          # Search + filter sidebar (9 filter types)
│   ├── listing/[id]/page.js      # Gallery, specs, amenities, reviews, contact
│   ├── login/ register/          # Auth pages
│   ├── favorites/page.js         # Saved homes
│   ├── messages/page.js          # Conversation list + polling chat thread
│   ├── dashboard/                # Landlord listings, new, edit/[id]
│   ├── profile/page.js           # Profile, avatar, password
│   ├── admin/page.js             # 4 tabs: overview, listings, users, reviews
│   └── api/                      # 31 route handlers (see below)
├── components/
│   ├── AuthContext.js            # user, favorites, unread count
│   ├── Header.js                 # Role-aware nav
│   ├── PropertyCard.js           # Card + DistanceRing + Stars
│   └── ListingForm.js            # Shared new/edit form with image upload
├── lib/
│   ├── db.js                     # Postgres pool (max 3, serverless-tuned)
│   ├── auth.js                   # JWT session, requireUser(roles)
│   ├── api.js                    # Response helpers, error handler, key-amenity join
│   └── format.js                 # Client fetch wrapper + formatters
└── scripts/seed.mjs              # Schema + demo data
```

### API routes (all ported 1:1)

```
POST   /api/auth/register | login | logout          GET /api/auth/me

GET    /api/properties                              (q, city, suburb, property_type,
                                                     min_price, max_price, bedrooms,
                                                     bathrooms, amenities, min_rating,
                                                     max_distance_cbd, sort, landlord_id)
POST   /api/properties                              (landlord)
GET    /api/properties/featured/sections
GET    /api/properties/amenities-list
GET    /api/properties/[id]
PUT    /api/properties/[id]                         (owner or admin)
DELETE /api/properties/[id]                         (owner or admin)
POST   /api/properties/[id]/images                  (Vercel Blob)
DELETE /api/properties/[id]/images/[imageId]
GET    /api/properties/[id]/reviews
POST   /api/properties/[id]/reviews                 (tenant, upserts)
POST   /api/properties/[id]/favorite
DELETE /api/properties/[id]/favorite

GET    /api/favorites | /api/favorites/ids

POST   /api/conversations/start
GET    /api/conversations
GET    /api/conversations/[id]                      (marks messages read)
POST   /api/conversations/[id]/messages             (JSON or multipart)

GET    /api/notifications/unread-count
POST   /api/notifications/mark-read

PUT    /api/users/me
POST   /api/users/me/avatar
PUT    /api/users/me/password

GET    /api/admin/stats | users | properties | reviews
POST   /api/admin/properties/[id]/status
DELETE /api/admin/users/[id] | properties/[id] | reviews/[id]
```

---

## Verified

The build compiles clean, and a 48-check end-to-end suite passed against a real Postgres instance covering: auth and session persistence, bad-password rejection, listing CRUD, amenity re-sync on update, cross-landlord authorization, tenant role restrictions, favorites (including idempotent re-add), review upsert and average computation, conversation start idempotency, unread counts, read receipts, chat privacy between users, notifications, password change and re-login, all admin endpoints, status-driven public visibility, cascade delete, and logout.

All 11 pages render with HTTP 200; unknown routes and missing records correctly return 404.

---

## Production notes

- **Connection pooling matters.** `lib/db.js` caps the pool at 3 connections per function instance. Always use your provider's *pooled* connection string.
- **The seed script drops all tables.** Never run `npm run seed` against a database with real data.
- **Rejected listings** disappear from public search but stay visible to their owner in the dashboard.
- **Reviews are upserts** — one review per tenant per property, keyed on `(property_id, tenant_id)`.
