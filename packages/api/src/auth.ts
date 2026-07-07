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
  if (error) {
    // With shouldCreateUser:false, GoTrue rejects an unknown number with the
    // confusing literal "Signups not allowed for otp". Reword it so the user
    // knows the real problem: that number isn't registered yet.
    if (/signups?\s+not\s+allowed/i.test(error.message)) {
      throw new Error('There’s no account with this number. Please sign up first.');
    }
    throw error;
  }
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
 * Soft pre-check: which app does this phone's account belong to? Riders and
 * drivers share one auth pool, so a driver's number would pass the login OTP
 * in the rider app (and vice versa) — this lets the login screen refuse the
 * number BEFORE spending an SMS. Fails open (null): the post-OTP role guard
 * is the real enforcement.
 */
export async function getPhoneRole(phone: string): Promise<'rider' | 'driver' | null> {
  const { data, error } = await supabase.rpc('phone_account_role', { p_phone: phone });
  if (error) return null;
  return data === 'rider' || data === 'driver' ? data : null;
}

// --- Google sign-in (augmented with phone) ---------------------------------
// The app is phone-first, so Google only AUTHENTICATES + prefills name/email/
// photo; the user still verifies a phone number, which stays the canonical id
// (SOS, the blocked-identity denylist and account uniqueness all key off it).
// The browser round-trip (expo-web-browser) lives in the calling screen so this
// shared layer keeps no Expo UI dependencies; here we only do the Supabase half.

/**
 * Begin Google OAuth: returns the provider URL the screen opens in a web browser.
 * `redirectTo` is the app's deep link (e.g. shedrives://auth-callback) that Google
 * returns to with a one-time `code`. `skipBrowserRedirect` keeps us in control of
 * opening the browser ourselves.
 */
export async function startGoogleOAuth(redirectTo: string): Promise<string> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      // Always show the account chooser so a shared device can switch accounts.
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
  if (!data?.url) throw new Error('Could not start Google sign-in. Please try again.');
  return data.url;
}

/**
 * Finish Google OAuth: exchange the `code` from the redirect URL for a session.
 * Returns whether the account still needs a phone number (true for a brand-new
 * Google account — auth.users.phone is null until they link one) plus the
 * Google email, so screens can explain a rejected login.
 *
 * On Android the same redirect can be delivered twice (once as the browser
 * result on the login screen, once as a deep link into the auth-callback
 * route). The code is single-use, so the duplicate call shares the first
 * call's promise instead of exchanging again and failing.
 */
type GoogleExchangeResult = { needsPhone: boolean; email: string | null };
let googleExchange: { code: string; promise: Promise<GoogleExchangeResult> } | null = null;

export function finishGoogleOAuth(code: string): Promise<GoogleExchangeResult> {
  if (googleExchange?.code === code) return googleExchange.promise;
  const promise = (async () => {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return {
      needsPhone: !data.session?.user?.phone,
      email: data.session?.user?.email ?? null,
    };
  })();
  googleExchange = { code, promise };
  // A failed exchange shouldn't poison retries of the whole sign-in flow.
  promise.catch(() => {
    if (googleExchange?.code === code) googleExchange = null;
  });
  return promise;
}

/**
 * True when some OTHER account carries this email but never verified it.
 * (GoTrue itself would happily auto-link an UNVERIFIED email; migration 0052
 * blocks that server-side, so unverified matches usually fail earlier with a
 * "Database error" the screens translate. This RPC covers the remaining
 * cases where GoTrue created a fresh user instead — it lets screens say
 * "verify your email first" rather than "no account found".) Best-effort: any
 * failure just means the generic message. Must be called while the failed
 * login's session is still active.
 */
export async function emailPendingVerification(email: string | null): Promise<boolean> {
  if (!email) return false;
  const { data, error } = await supabase.rpc('email_pending_verification', { p_email: email });
  return !error && data === true;
}

/**
 * Clean up after a Google sign-in that didn't match a SheDrives account: the
 * exchange left a brand-new phone-less auth user behind. Delete it so failed
 * attempts don't pile up junk accounts (self-deletion is NOT denylisted —
 * migration 0042 reserves the denylist for inspector deactivations); fall back
 * to a plain sign-out if the edge function is unavailable.
 */
export async function discardGoogleOnlyAccount(): Promise<void> {
  try {
    await deleteMyAccount();
  } catch {
    await supabase.auth.signOut().catch(() => {});
  }
}

/**
 * Start linking a phone number to the SIGNED-IN (Google-auth'd) user. Supabase
 * attaches it as a pending change and sends a 6-digit SMS code; confirm it with
 * `confirmPhoneLink`. Fails if the number already belongs to another account
 * (Supabase enforces phone uniqueness — the hard guard behind the soft pre-checks).
 */
export async function startPhoneLink(phone: string) {
  const { error } = await supabase.auth.updateUser({ phone });
  if (error) throw error;
}

/**
 * Confirm the phone-link code. On success the phone is attached to the auth user;
 * we mirror it onto the `profiles` row (the create-time trigger left it null for
 * a Google signup). Returns the refreshed session.
 */
export async function confirmPhoneLink(phone: string, token: string) {
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: 'phone_change' });
  if (error) throw error;
  const uid = data.user?.id;
  if (uid) {
    await supabase.from('profiles').update({ phone }).eq('id', uid);
  }
  return data.session;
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
