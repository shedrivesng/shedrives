// Trusted / emergency contacts — synchronous in-memory cache.
//
// The source of truth is Supabase (see @shedrives/api `contacts`), but the SOS
// modal reads contacts synchronously during render, so we keep a cache here.
// Both apps hydrate this cache (listTrustedContacts → setTrustedContacts) when
// the user enters the authenticated area, and the trusted-contacts screen keeps
// it in sync on add/remove. Keeping this file free of an @shedrives/api import
// preserves ui as a presentation-only package.
//
// Each app compiles its own copy of @shedrives/ui, so rider and driver get
// independent cache instances.

export type TrustedContact = {
  id: string;
  name: string;
  // Phone number the SOS alert is texted to.
  phone: string;
  // Optional relationship label (e.g. "Sister"), carried over from next of kin.
  relationship?: string | null;
};

let contacts: TrustedContact[] = [];

/** Current cached contacts (synchronous — used by the SOS modal). */
export function getTrustedContacts(): TrustedContact[] {
  return contacts;
}

/** Replace the cache. Called by the app after loading from / writing to Supabase. */
export function setTrustedContacts(next: TrustedContact[]): void {
  contacts = next;
}
