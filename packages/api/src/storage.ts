// Avatar upload/remove. Files live in the public `avatars` bucket, namespaced by
// user id (`<uid>/avatar.<ext>`) so RLS lets each user write only their folder.
//
// React Native's fetch/Blob handling is unreliable for binary uploads (the
// classic "0-byte file" bug), so we take a base64 string from the image picker
// and decode it to an ArrayBuffer — the approach Supabase recommends for RN.
import { decode } from 'base64-arraybuffer';

import { supabase } from './client';
import { updateMyProfile } from './profiles';

const BUCKET = 'avatars';

/**
 * Upload a profile photo and save its URL onto the user's profile.
 * Returns the public URL (cache-busted so a re-upload shows immediately).
 */
export async function uploadAvatar(params: {
  base64: string;
  contentType?: string; // e.g. 'image/jpeg' (from the picker asset)
}): Promise<string> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');
  const userId = auth.user.id;

  const contentType = params.contentType || 'image/jpeg';
  const ext = (contentType.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  const path = `${userId}/avatar.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, decode(params.base64), { contentType, upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  const url = `${data.publicUrl}?t=${Date.now()}`;
  await updateMyProfile({ avatar_url: url });
  return url;
}

const VERIFICATION_BUCKET = 'verification';

/**
 * Upload the face-scan selfie to the PRIVATE verification bucket and store its
 * object path on the profile (profiles.selfie_url). Returns the path. The photo
 * is for SheDrives review, not public display, so we keep a path (not a public
 * URL) — mint a signed URL later if it ever needs showing.
 */
export async function uploadSelfie(params: {
  base64: string;
  contentType?: string;
}): Promise<string> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');
  const userId = auth.user.id;

  const contentType = params.contentType || 'image/jpeg';
  const ext = (contentType.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  const path = `${userId}/selfie.${ext}`;

  const { error } = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .upload(path, decode(params.base64), { contentType, upsert: true });
  if (error) throw error;

  await updateMyProfile({ selfie_url: path });
  return path;
}

/** Delete the user's avatar file(s) and clear `avatar_url`. */
export async function removeAvatar(): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');
  const userId = auth.user.id;

  const { data: files } = await supabase.storage.from(BUCKET).list(userId);
  if (files && files.length > 0) {
    await supabase.storage.from(BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
  }
  await updateMyProfile({ avatar_url: null });
}
