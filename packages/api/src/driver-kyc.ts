// Persist the driver's 3-step KYC: upload every document to the PRIVATE
// `driver-docs` bucket, patch the driver's profile, and upsert their vehicle.
// Submitting KYC (re)sets verification_status to 'under_review' and clears any
// prior rejection_reason, so a REJECTED driver who fixes their details and
// resubmits is automatically re-queued for inspection (no longer stuck on the
// review wall). An inspector still has the final say — only they set 'verified'.
//
// Files arrive as base64 (read on the app side via expo-file-system) and are
// decoded to ArrayBuffers, the same RN-safe path as the rider avatar/selfie.
import { decode } from 'base64-arraybuffer';

import { supabase } from './client';
import { updateMyProfile } from './profiles';

const BUCKET = 'driver-docs';

/** One file ready to upload. */
export type DocInput = { base64: string; contentType: string };

export type DriverKycInput = {
  joinAs: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null; // ISO 'YYYY-MM-DD' or null
  gender: string | null;
  homeAddress: string;
  nin: string;
  licenseNumber: string;
  profilePhoto: DocInput;
  licenseFront: DocInput;
  licenseBack: DocInput;
  vehicle: {
    manufacturer: string;
    model: string;
    year: number;
    color: string;
    plate: string;
    interior: DocInput[];
    exterior: DocInput[];
    vehicleLicense: DocInput[];
  };
};

function extFor(contentType: string): string {
  if (contentType === 'application/pdf') return 'pdf';
  return (contentType.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
}

/** Upload one doc to `<uid>/<name>.<ext>` and return its storage path. */
async function uploadDoc(userId: string, name: string, doc: DocInput): Promise<string> {
  const path = `${userId}/${name}.${extFor(doc.contentType)}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, decode(doc.base64), { contentType: doc.contentType, upsert: true });
  if (error) throw error;
  return path;
}

export async function saveDriverKyc(input: DriverKycInput): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');
  const userId = auth.user.id;

  // Single-file docs.
  const [profilePhotoUrl, licenseFrontUrl, licenseBackUrl] = await Promise.all([
    uploadDoc(userId, 'profile-photo', input.profilePhoto),
    uploadDoc(userId, 'license-front', input.licenseFront),
    uploadDoc(userId, 'license-back', input.licenseBack),
  ]);

  // Multi-file vehicle docs (indexed so re-saving overwrites the same slots).
  const uploadMany = (prefix: string, docs: DocInput[]) =>
    Promise.all(docs.map((d, i) => uploadDoc(userId, `${prefix}-${i}`, d)));
  const [interiorPaths, exteriorPaths, vehicleLicensePaths] = await Promise.all([
    uploadMany('vehicle-interior', input.vehicle.interior),
    uploadMany('vehicle-exterior', input.vehicle.exterior),
    uploadMany('vehicle-license', input.vehicle.vehicleLicense),
  ]);

  // Also publish the profile photo to the PUBLIC `avatars` bucket so it becomes
  // the driver's displayable profile picture everywhere (sidebar, ride cards,
  // the rider's view of them). The private driver-docs copy above stays for the
  // inspector. This is set once at onboarding and is NOT editable afterwards —
  // the driver's Personal Info screen shows the avatar read-only.
  const avatarPath = `${userId}/avatar.${extFor(input.profilePhoto.contentType)}`;
  await supabase.storage.from('avatars').upload(avatarPath, decode(input.profilePhoto.base64), {
    contentType: input.profilePhoto.contentType,
    upsert: true,
  });
  const { data: avatarPub } = supabase.storage.from('avatars').getPublicUrl(avatarPath);
  const avatarUrl = `${avatarPub.publicUrl}?t=${Date.now()}`;

  // Patch the driver's profile (full_name derived for display elsewhere).
  await updateMyProfile({
    join_as: input.joinAs,
    first_name: input.firstName,
    last_name: input.lastName,
    full_name: `${input.firstName} ${input.lastName}`.trim(),
    date_of_birth: input.dateOfBirth,
    gender: input.gender,
    home_address: input.homeAddress || null,
    nin: input.nin,
    license_number: input.licenseNumber,
    profile_photo_url: profilePhotoUrl,
    avatar_url: avatarUrl,
    license_front_url: licenseFrontUrl,
    license_back_url: licenseBackUrl,
    kyc_completed_at: new Date().toISOString(),
    // Re-queue for inspection and wipe any previous rejection feedback. Harmless
    // on first sign-up (already 'under_review'); the unblock for resubmissions.
    verification_status: 'under_review',
    rejection_reason: null,
  });

  // One vehicle per driver (unique index on driver_id makes this an upsert).
  const { error } = await supabase.from('vehicles').upsert(
    {
      driver_id: userId,
      manufacturer: input.vehicle.manufacturer,
      model: input.vehicle.model,
      year: input.vehicle.year,
      color: input.vehicle.color,
      plate: input.vehicle.plate,
      interior_photos: interiorPaths,
      exterior_photos: exteriorPaths,
      vehicle_license_docs: vehicleLicensePaths,
    },
    { onConflict: 'driver_id' },
  );
  if (error) throw error;
}
