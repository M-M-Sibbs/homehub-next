import { put } from '@vercel/blob';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { j, bad, handle } from '@/lib/api';

export const POST = handle(async (req) => {
  const user = await requireUser();
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return bad('Avatar uploads need a Vercel Blob store connected to the project.', 501);
  const form = await req.formData();
  const file = form.get('avatar');
  if (!file || typeof file === 'string' || !file.size) return bad('No file uploaded');
  const blob = await put(`avatars/${user.id}/${file.name}`, file, { access: 'public', addRandomSuffix: true });
  await q('UPDATE users SET profile_picture = $1 WHERE id = $2', [blob.url, user.id]);
  return j({ profile_picture: blob.url });
});
