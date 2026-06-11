// Profile data helpers shared by both apps. A `profiles` row is auto-created at
// sign-up (see the handle_new_user trigger); these functions read and update it.
// Row-Level Security guarantees a user can only ever touch their OWN row, so we
// never pass a user id around — `auth.uid()` on the server scopes every query.
import { supabase } from './client';

export type Profile = {
  id: string;
  role: 'rider' | 'driver';
  full_name: string | null;
  phone: string | null;
  email: string | null;
  email_verified: boolean;
  city: string | null;
  avatar_url: string | null;
  verification_status: string;
  // KYC (added in migration 0002)
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null; // ISO 'YYYY-MM-DD'
  gender: string | null;
  home_address: string | null;
  nin: string | null;
  next_of_kin_name: string | null;
  next_of_kin_phone: string | null;
  next_of_kin_relationship: string | null;
  selfie_url: string | null;
  kyc_completed_at: string | null;
  rating: number | null;
  // Driver KYC (added in migration 0012)
  join_as: string | null; // 'Car owner' | 'Dispatch rider'
  license_number: string | null;
  profile_photo_url: string | null; // private driver-docs path
  license_front_url: string | null; // private driver-docs path
  license_back_url: string | null; // private driver-docs path
  created_at: string;
  updated_at: string;
};

/** Fetch the signed-in user's profile, or null if not signed in. */
export async function getMyProfile(): Promise<Profile | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', auth.user.id)
    .single();
  if (error) throw error;
  return data as Profile;
}

/** Patch arbitrary columns on the signed-in user's profile. */
export async function updateMyProfile(patch: Partial<Profile>): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  // `.select()` makes the update return the affected rows. An UPDATE that
  // matches nothing succeeds silently in Postgres, so we check the count and
  // surface it — otherwise a missing profile row looks like a successful save.
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', auth.user.id)
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Your profile could not be found. Please sign in again.');
  }
}

/** Everything the rider KYC flow collects (next of kin included). */
export type RiderKycInput = {
  firstName: string;
  lastName: string;
  dateOfBirth: string | null; // ISO 'YYYY-MM-DD' or null
  gender: string;
  homeAddress: string;
  nin: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  nextOfKinRelationship: string;
};

/**
 * Save the rider's KYC details and stamp `kyc_completed_at`. Also fills
 * `full_name` from the first/last names so the rest of the app has a display
 * name (sign-up no longer asks for it).
 */
export async function saveRiderKyc(input: RiderKycInput): Promise<void> {
  await updateMyProfile({
    first_name: input.firstName,
    last_name: input.lastName,
    full_name: `${input.firstName} ${input.lastName}`.trim(),
    date_of_birth: input.dateOfBirth,
    gender: input.gender || null,
    home_address: input.homeAddress || null,
    nin: input.nin,
    next_of_kin_name: input.nextOfKinName,
    next_of_kin_phone: input.nextOfKinPhone,
    next_of_kin_relationship: input.nextOfKinRelationship,
    kyc_completed_at: new Date().toISOString(),
  });
}
