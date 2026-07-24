// Profile data helpers shared by both apps. A `profiles` row is auto-created at
// sign-up (see the handle_new_user trigger); these functions read and update it.
// Row-Level Security guarantees a user can only ever touch their OWN row, so we
// never pass a user id around — `auth.uid()` on the server scopes every query.
import { supabase, getUserId } from './client';
import { createTrustedContact } from './contacts';

export type Profile = {
  id: string;
  role: 'rider' | 'driver';
  full_name: string | null;
  phone: string | null;
  email: string | null;
  email_verified: boolean;
  // Notification pref (migration 0055): send this user ride-update emails.
  // Server-side truth so email delivery can check it before sending.
  email_updates: boolean;
  city: string | null;
  avatar_url: string | null;
  verification_status: string;
  // Inspector review feedback (added in migration 0032). rejection_reason is set
  // when verification_status='rejected'; is_active flips to false when an
  // approved driver is deactivated, with deactivation_reason explaining why.
  rejection_reason: string | null;
  is_active: boolean;
  deactivation_reason: string | null;
  // KYC (added in migration 0002)
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null; // ISO 'YYYY-MM-DD'
  gender: string | null;
  home_address: string | null;
  nin: string | null;
  // Set by the verify-nin edge function once the NIN is confirmed with Smile
  // Identity and the official name matches the registered name (migration 0038).
  nin_verified: boolean;
  // Next of kin was merged into trusted_contacts (the Emergency Contacts screen)
  // in migration 0034 — the columns no longer exist on profiles.
  selfie_url: string | null;
  kyc_completed_at: string | null;
  rating: number | null;
  // Driver KYC (added in migration 0012)
  join_as: string | null; // 'Car owner' | 'Dispatch rider'
  license_number: string | null;
  profile_photo_url: string | null; // private driver-docs path
  license_front_url: string | null; // private driver-docs path
  license_back_url: string | null; // private driver-docs path
  // Driver payout account (added in migration 0018). SheDrives holds no money —
  // this is just where the driver is paid directly.
  payout_bank_name: string | null;
  payout_account_number: string | null;
  payout_account_name: string | null;
  // Referrals (added in migration 0020). referral_code is the driver's own
  // shareable code; referred_by is who referred them (drivers only).
  referral_code: string | null;
  referred_by: string | null;
  subscription_status: string; // 'inactive' | 'active'
  // Assigned ride tier (added in migration 0021). Set by a super admin after
  // vehicle inspection; null until assigned. References ride_types.id.
  ride_type_id: string | null;
  created_at: string;
  updated_at: string;
};

export type PayoutAccount = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

/** The signed-in driver's payout account, or null if they haven't added one. */
export async function getPayoutAccount(): Promise<PayoutAccount | null> {
  const profile = await getMyProfile();
  if (!profile?.payout_account_number) return null;
  return {
    bankName: profile.payout_bank_name ?? '',
    accountNumber: profile.payout_account_number,
    accountName: profile.payout_account_name ?? '',
  };
}

/** Save (or replace) the signed-in driver's payout account. */
export async function savePayoutAccount(account: PayoutAccount): Promise<void> {
  await updateMyProfile({
    payout_bank_name: account.bankName,
    payout_account_number: account.accountNumber,
    payout_account_name: account.accountName,
  });
}

// A non-2xx edge-function response makes supabase-js throw a FunctionsHttpError
// whose `message` is generic. The real reason lives in the JSON body (via
// `error.context`) - unwrap it so callers see the actual Paystack message.
async function unwrapFunctionError(error: unknown): Promise<Error> {
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return new Error(body.error as string);
    } catch {
      // Body wasn't JSON - fall through to the original error.
    }
  }
  return error instanceof Error ? error : new Error('Request failed.');
}

export type Bank = { name: string; code: string };

/** Nigerian banks (name + code) for the payout account dropdown (via Paystack). */
export async function listBanks(): Promise<Bank[]> {
  const { data, error } = await supabase.functions.invoke('paystack', {
    body: { action: 'banks' },
  });
  if (error) throw await unwrapFunctionError(error);
  if (data?.error) throw new Error(data.error);
  return (data?.banks ?? []) as Bank[];
}

/**
 * Resolve the real account name from an account number + bank code (via
 * Paystack). Throws a friendly error if the account can't be verified.
 */
export async function resolveAccountName(
  accountNumber: string,
  bankCode: string,
): Promise<string> {
  const { data, error } = await supabase.functions.invoke('paystack', {
    body: { action: 'resolve', accountNumber, bankCode },
  });
  if (error) throw await unwrapFunctionError(error);
  if (data?.error) throw new Error(data.error);
  if (!data?.accountName) throw new Error('Could not verify that account.');
  return data.accountName as string;
}

/** Fetch the signed-in user's profile, or null if not signed in. */
export async function getMyProfile(): Promise<Profile | null> {
  // Cached-session id (no auth-server round-trip); RLS still scopes the read.
  const uid = await getUserId();
  if (!uid) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', uid)
    .single();
  if (error) throw error;
  return data as Profile;
}

/** Patch arbitrary columns on the signed-in user's profile. */
export async function updateMyProfile(patch: Partial<Profile>): Promise<void> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  // `.select()` makes the update return the affected rows. An UPDATE that
  // matches nothing succeeds silently in Postgres, so we check the count and
  // surface it — otherwise a missing profile row looks like a successful save.
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', uid)
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Your profile could not be found. Please sign in again.');
  }
}

/**
 * Whether the signed-in user wants ride-update emails. Reads only the one
 * column (not the whole profile); defaults to true when signed out so the
 * Settings toggle renders sensibly before auth resolves.
 */
export async function getEmailUpdatesPref(): Promise<boolean> {
  const uid = await getUserId();
  if (!uid) return true;

  const { data, error } = await supabase
    .from('profiles')
    .select('email_updates')
    .eq('id', uid)
    .single();
  if (error) throw error;
  return (data?.email_updates as boolean) ?? true;
}

/** Save the ride-update-emails preference to the user's profile. */
export async function setEmailUpdatesPref(enabled: boolean): Promise<void> {
  await updateMyProfile({ email_updates: enabled });
}

/** Everything the rider KYC flow collects, plus their first emergency contact. */
export type RiderKycInput = {
  firstName: string;
  lastName: string;
  dateOfBirth: string | null; // ISO 'YYYY-MM-DD' or null
  gender: string;
  homeAddress: string;
  nin: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string;
};

/**
 * Save the rider's KYC details and stamp `kyc_completed_at`. Also fills
 * `full_name` from the first/last names so the rest of the app has a display
 * name (sign-up no longer asks for it). The emergency contact captured here is
 * the rider's first trusted contact, so it's written to trusted_contacts — the
 * single source of truth for the Emergency Contacts screen (migration 0034).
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
    kyc_completed_at: new Date().toISOString(),
  });

  if (input.emergencyContactName && input.emergencyContactPhone) {
    await createTrustedContact({
      name: input.emergencyContactName,
      phone: input.emergencyContactPhone,
      relationship: input.emergencyContactRelationship || null,
    });
  }
}

export type NinVerification = {
  // The lookup itself succeeded (the NIN exists at the provider).
  verified: boolean;
  // The official name on the NIN matches the name the user registered with.
  matched: boolean;
  officialName?: string;
  reason?: string;
};

/**
 * Verify an 11-digit NIN against the identity provider (Smile Identity) and confirm the
 * official name matches `fullName`. Runs server-side in the `verify-nin` edge
 * function, which also stamps `nin_verified` on the profile when it matches.
 * Throws only on transport/unexpected errors — a "wrong NIN" or "name doesn't
 * match" comes back as `{ verified/matched: false, reason }`.
 */
export async function verifyNin(nin: string, fullName: string): Promise<NinVerification> {
  const { data, error } = await supabase.functions.invoke('verify-nin', {
    body: { nin, fullName },
  });
  if (error) throw new Error('Could not verify your NIN right now. Please try again later.');
  if (data?.error) throw new Error(data.error);
  return data as NinVerification;
}
