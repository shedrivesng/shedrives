import { parse } from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

// Lets the in-app browser hand the OAuth result back to the app. Harmless on
// native; required so the auth session resolves cleanly. Living here (imported
// by both login screens) means it runs once per app without each screen
// remembering to call it.
WebBrowser.maybeCompleteAuthSession();

/**
 * Make an Expo Go dev redirect acceptable to Supabase. GoTrue hard-rejects any
 * redirect URL whose host is an IP address UNLESS it's loopback (RFC 8252) —
 * it never even consults the Redirect URLs allowlist for IP hosts — so the
 * exp://<lan-ip>:8081/… URLs Expo Go produces can never be allowed as-is.
 * Swapping the host for 127.0.0.1 passes validation, and the app still
 * receives the redirect because the in-app auth session matches it by SCHEME
 * (exp://), not host. Production scheme URLs (shedrives://…) are untouched.
 */
export function devSafeRedirect(url: string): string {
  return url.replace(/^exp:\/\/\d[\d.]*(:\d+)?/, 'exp://127.0.0.1$1');
}

/**
 * Server-side guards reject a Google sign-in that (a) would link to an
 * account whose email was never verified (migration 0052 — otherwise a
 * stranger's Gmail typo'd at sign-up would let that Gmail's owner log into
 * the account) or (b) matches no account at all (migration 0053 — Google is
 * login-only, so it must never create one). Supabase words those rejections
 * unhelpfully — "Error creating identity" for (a), "Database error ..." for
 * (b) — so translate them into what the user can actually act on.
 */
export function friendlyGoogleAuthError(message: string): string {
  if (/error creating identity/i.test(message)) {
    return 'Can’t log in: this email hasn’t been verified on SheDrives. Log in with your phone number and verify it under Personal Info first.';
  }
  if (/database error/i.test(message)) {
    return 'No SheDrives account found for this Google email. Please sign up with your phone number first.';
  }
  return message;
}

/**
 * Drive the OAuth browser round-trip: open the provider `url` in a secure
 * in-app browser and wait for the redirect back to `redirectTo`.
 *
 * Returns the one-time `code` from the redirect, or null when there is nothing
 * for the caller to do — the user closed the browser, or (on Android) the
 * redirect arrived through the deep-link route instead of the browser result,
 * in which case the auth-callback screen finishes the exchange.
 *
 * Throws when the provider redirected back with an explicit error so screens
 * can show the real reason instead of failing silently.
 */
export async function runOAuthBrowserSession(
  url: string,
  redirectTo: string
): Promise<string | null> {
  const result = await WebBrowser.openAuthSessionAsync(url, redirectTo);
  if (result.type !== 'success' || !result.url) return null; // dismissed / handed off
  const params = parse(result.url).queryParams ?? {};
  if (typeof params.code === 'string' && params.code) return params.code;
  const description = params.error_description ?? params.error;
  if (typeof description === 'string' && description) {
    // Query strings encode spaces as '+'; parse() only decodes %-escapes.
    throw new Error(friendlyGoogleAuthError(description.replace(/\+/g, ' ')));
  }
  throw new Error('Google sign-in didn’t complete. Please try again.');
}
