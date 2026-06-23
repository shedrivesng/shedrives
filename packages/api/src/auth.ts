// Auth helpers shared by both apps. Riders (and later drivers) sign in with a
// Nigerian phone number + a 6-digit SMS OTP. Supabase handles sending the code
// and minting the session; we just wrap the calls so screens stay tidy.
//
// In development we use Supabase "test phone numbers" (Dashboard → Auth →
// Providers → Phone) which return a fixed code without a real SMS provider.
// Before launch, wire a real provider (Termii/Twilio) and nothing here changes.
import { supabase } from './client';

export type UserRole = 'rider' | 'driver';

/** Extra fields collected at sign-up. Stored as auth metadata, then copied into
 *  the `profiles` row by the `handle_new_user` DB trigger. */
export type SignUpDetails = {
  phone: string; // E.164, e.g. "+2348012345678"
  fullName?: string;
  email?: string;
  city?: string;
  role?: UserRole; // defaults to 'rider'
  referralCode?: string; // a referring driver's code (driver sign-up only)
};

/**
 * Start sign-up: send an OTP and attach the new user's details as metadata.
 * `shouldCreateUser` defaults to true here, so verifying the code creates the
 * account. The metadata is applied to that account on creation.
 */
export async function startPhoneSignUp({
  phone,
  fullName,
  email,
  city,
  role = 'rider',
  referralCode,
}: SignUpDetails) {
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: {
      shouldCreateUser: true,
      // referral_code is resolved to referred_by by the handle_new_user trigger.
      data: { role, full_name: fullName, email, city, phone, referral_code: referralCode },
    },
  });
  if (error) throw error;
}

/**
 * Start login: send an OTP to an EXISTING account only. `shouldCreateUser:false`
 * means an unknown number is rejected instead of silently creating an account.
 */
export async function startPhoneLogin(phone: string) {
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: false },
  });
  if (error) throw error;
}

/**
 * Soft pre-check: has this phone/email been blocked (e.g. after the owner
 * deleted their account)? Lets the sign-up screen show a friendly message
 * before sending an OTP. The DB trigger on auth.users is the hard guarantee —
 * this only improves the message, so it fails open if the check itself errors.
 */
export async function isIdentityBlocked(phone: string, email?: string | null): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_identity_blocked', {
    p_phone: phone,
    p_email: email ?? null,
  });
  if (error) return false;
  return data === true;
}

/**
 * Soft pre-check: is this phone/email ALREADY a live account? Sign-up uses
 * `shouldCreateUser: true`, so an existing number would otherwise be silently
 * logged in instead of told to sign in. This lets the sign-up screen stop them
 * with a clear message first. Fails open (Supabase still enforces phone
 * uniqueness, so no duplicate account can actually be created).
 */
export async function isIdentityRegistered(
  phone: string,
  email?: string | null,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('identity_exists', {
    p_phone: phone,
    p_email: email ?? null,
  });
  if (error) return false;
  return data === true;
}

/**
 * Verify the 6-digit code. On success Supabase sets the session (persisted via
 * AsyncStorage) and returns it. Works for both sign-up and login flows.
 */
export async function verifyPhoneOtp(phone: string, token: string) {
  const { data, error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: 'sms',
  });
  if (error) throw error;
  return data.session;
}

/** Sign the current user out and clear the stored session. */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/**
 * Permanently delete the signed-in user's account via the `delete-account` edge
 * function (cascades their profile + personal data; shared rides/reviews are
 * kept but unlinked). Signs out locally afterwards.
 */
export async function deleteMyAccount(): Promise<void> {
  const { data, error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  if (data?.error) throw new Error(data.error.message ?? 'Could not delete your account.');
  await supabase.auth.signOut();
}

/**
 * The persisted session (read from local storage), or null if signed out.
 * Used at app launch to route returning users straight to the app.
 */
export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Start verifying an email for the signed-in (phone-auth'd) user. Supabase
 * attaches the email to the account as a pending change and emails a 6-digit
 * code. Confirm it with `confirmEmailVerification`.
 */
export async function sendEmailVerification(email: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ email });
  if (error) throw error;
}

/**
 * Confirm the email-verification code. On success the email is verified on the
 * auth user; callers should then mark it on the profile (email + email_verified).
 */
export async function confirmEmailVerification(email: string, token: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email_change' });
  if (error) throw error;
}
