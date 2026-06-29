// Avatar + selfie uploads. Media now lives in Cloudinary (not Supabase Storage):
// the app asks the `cloudinary-sign` edge function for a scoped signature and
// uploads the bytes directly — see ./cloudinary. These wrappers keep the original
// signatures so the screens that call them don't change.
import {
  destroyAvatarOnCloudinary,
  uploadAvatarToCloudinary,
  uploadSelfieToCloudinary,
} from './cloudinary';
import { updateMyProfile } from './profiles';

/**
 * Upload a profile photo and save its URL onto the user's profile.
 * Returns the public Cloudinary URL (versioned, so a re-upload shows immediately).
 */
export async function uploadAvatar(params: {
  base64: string;
  contentType?: string; // e.g. 'image/jpeg' (from the picker asset)
}): Promise<string> {
  const url = await uploadAvatarToCloudinary(params.base64, params.contentType || 'image/jpeg');
  await updateMyProfile({ avatar_url: url });
  return url;
}

/**
 * Upload the face-scan selfie as a PRIVATE (authenticated) Cloudinary asset and
 * store its public_id on the profile (profiles.selfie_url). The photo is for
 * SheDrives review, not public display, so we keep the id — a signed delivery URL
 * is minted later (super admin) if it ever needs showing.
 */
export async function uploadSelfie(params: {
  base64: string;
  contentType?: string;
}): Promise<string> {
  const publicId = await uploadSelfieToCloudinary(
    params.base64,
    params.contentType || 'image/jpeg',
  );
  await updateMyProfile({ selfie_url: publicId });
  return publicId;
}

/** Delete the user's avatar from Cloudinary and clear `avatar_url`. */
export async function removeAvatar(): Promise<void> {
  await destroyAvatarOnCloudinary();
  await updateMyProfile({ avatar_url: null });
}
