// Persist the driver's 3-step KYC: upload every document to Cloudinary as
// PRIVATE (authenticated) assets, patch the driver's profile, and upsert their
// vehicle. Submitting KYC (re)sets verification_status to 'under_review' and
// clears any prior rejection_reason, so a REJECTED driver who fixes their details
// and resubmits is automatically re-queued for inspection (no longer stuck on the
// review wall). An inspector still has the final say — only they set 'verified'.
//
// Files arrive as base64 (read on the app side via expo-file-system) and are
// uploaded straight to Cloudinary via a signed edge-function descriptor; the
// stored value for each private doc is its Cloudinary public_id.
import {
  uploadAvatarToCloudinary,
  uploadDriverDocsToCloudinary,
  type DriverDocUpload,
} from './cloudinary';
import { supabase } from './client';
import { updateMyProfile } from './profiles';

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

export async function saveDriverKyc(input: DriverKycInput): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');
  const userId = auth.user.id;

  // Build the full slot list. Multi-file docs are indexed so a re-save overwrites
  // the same slots (Cloudinary upload uses overwrite=true on a stable public_id).
  const docs: DriverDocUpload[] = [
    { slot: 'profile-photo', ...input.profilePhoto },
    { slot: 'license-front', ...input.licenseFront },
    { slot: 'license-back', ...input.licenseBack },
    ...input.vehicle.interior.map((d, i) => ({ slot: `vehicle-interior-${i}`, ...d })),
    ...input.vehicle.exterior.map((d, i) => ({ slot: `vehicle-exterior-${i}`, ...d })),
    ...input.vehicle.vehicleLicense.map((d, i) => ({ slot: `vehicle-license-${i}`, ...d })),
  ];

  // Upload every private doc (one signing round-trip) and, in parallel, publish a
  // PUBLIC copy of the profile photo as the driver's displayable avatar (shown in
  // the sidebar, ride cards, and the rider's view). The avatar is set once at
  // onboarding and stays read-only on the driver's Personal Info screen.
  const [bySlot, avatarUrl] = await Promise.all([
    uploadDriverDocsToCloudinary(docs),
    uploadAvatarToCloudinary(input.profilePhoto.base64, input.profilePhoto.contentType),
  ]);

  // Re-assemble the multi-file lists in order from the slot -> public_id map.
  const collect = (prefix: string, n: number) =>
    Array.from({ length: n }, (_, i) => bySlot[`${prefix}-${i}`]);
  const interiorPaths = collect('vehicle-interior', input.vehicle.interior.length);
  const exteriorPaths = collect('vehicle-exterior', input.vehicle.exterior.length);
  const vehicleLicensePaths = collect('vehicle-license', input.vehicle.vehicleLicense.length);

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
    profile_photo_url: bySlot['profile-photo'],
    avatar_url: avatarUrl,
    license_front_url: bySlot['license-front'],
    license_back_url: bySlot['license-back'],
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
