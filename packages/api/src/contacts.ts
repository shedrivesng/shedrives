// Trusted (emergency) contacts CRUD. RLS scopes to the signed-in user. These are
// the people the SOS feature alerts, and — since migration 0034 — also where a
// rider's signup "emergency contact" (formerly next of kin) lives, so this table
// is the single source of truth for emergency contacts. The UI keeps a
// synchronous in-memory cache (packages/ui trusted-contacts store) for the SOS
// modal; the app hydrates that cache from here.
import { supabase } from './client';

export type TrustedContact = {
  id: string;
  name: string;
  phone: string;
  // Optional — carried over from next of kin (e.g. "Sister"). Null for contacts
  // added straight from the Emergency Contacts screen without one.
  relationship: string | null;
  created_at: string;
};

/** All of the signed-in user's trusted contacts, oldest first. */
export async function listTrustedContacts(): Promise<TrustedContact[]> {
  const { data, error } = await supabase
    .from('trusted_contacts')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as TrustedContact[];
}

export async function createTrustedContact(contact: {
  name: string;
  phone: string;
  relationship?: string | null;
}): Promise<TrustedContact> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('trusted_contacts')
    .insert({
      user_id: auth.user.id,
      name: contact.name,
      phone: contact.phone,
      relationship: contact.relationship ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as TrustedContact;
}

/**
 * Insert several trusted contacts at once (e.g. picked from the phonebook).
 * Returns the created rows, oldest first. Caller is responsible for deduping
 * against numbers the user already has.
 */
export async function createTrustedContacts(
  contacts: { name: string; phone: string; relationship?: string | null }[],
): Promise<TrustedContact[]> {
  if (contacts.length === 0) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const rows = contacts.map((c) => ({
    user_id: auth.user!.id,
    name: c.name,
    phone: c.phone,
    relationship: c.relationship ?? null,
  }));

  const { data, error } = await supabase
    .from('trusted_contacts')
    .insert(rows)
    .select('*');
  if (error) throw error;
  return (data ?? []) as TrustedContact[];
}

export async function updateTrustedContact(
  id: string,
  patch: { name?: string; phone?: string; relationship?: string | null },
): Promise<TrustedContact> {
  const { data, error } = await supabase
    .from('trusted_contacts')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as TrustedContact;
}

export async function deleteTrustedContact(id: string): Promise<void> {
  const { error } = await supabase.from('trusted_contacts').delete().eq('id', id);
  if (error) throw error;
}
