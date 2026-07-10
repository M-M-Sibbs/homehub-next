import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { one } from './db';

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-me');
const COOKIE = 'hh_session';

export async function createSession(user) {
  const token = await new SignJWT({ uid: user.id, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(secret);
  const c = await cookies();
  c.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
}

export async function destroySession() {
  const c = await cookies();
  c.set(COOKIE, '', { maxAge: 0, path: '/' });
}

export async function getUser() {
  try {
    const c = await cookies();
    const token = c.get(COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secret);
    return await one(
      'SELECT id, fullname, email, phone, role, profile_picture, bio, created_at FROM users WHERE id = $1',
      [payload.uid]
    );
  } catch {
    return null;
  }
}

export async function requireUser(roles) {
  const user = await getUser();
  if (!user) { const e = new Error('Please log in'); e.status = 401; throw e; }
  if (roles && !roles.includes(user.role)) { const e = new Error('Not allowed'); e.status = 403; throw e; }
  return user;
}
