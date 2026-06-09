// Trusted / emergency contacts — synchronous in-memory cache.
//
// The source of truth is Supabase (see @shedrives/api `contacts`), but the SOS
// modal reads contacts synchronously during render, so we keep a cache here.
// The APP hydrates this cache (listTrustedContacts → setTrustedContacts) when
// the user enters the authenticated area, and the trusted-contacts screen keeps
// it in sync on add/remove. Keeping this file free of an @shedrives/api import
// preserves ui as a presentation-only package.
//
// Each app compiles its own copy of @shedrives/ui, so rider and driver get
// independent cache instances.

export type TrustedContact = {
  id: string;
  name: string;
  // WhatsApp / phone number the SOS alert is sent to.
  phone: string;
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

// --- Cache-only mutators ----------------------------------------------------
// The RIDER app persists to Supabase and calls setTrustedContacts. The DRIVER
// app's backend isn't wired yet, so its screen still uses these in-memory
// helpers. Remove once driver auth + backend land.
export function addTrustedContact(contact: Omit<TrustedContact, 'id'>): TrustedContact {
  const created: TrustedContact = { ...contact, id: `tc${Date.now()}` };
  contacts = [...contacts, created];
  return created;
}

export function removeTrustedContact(id: string): void {
  contacts = contacts.filter((c) => c.id !== id);
}
