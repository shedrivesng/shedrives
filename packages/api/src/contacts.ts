// Trusted (emergency) contacts CRUD. RLS scopes to the signed-in user. These are
// the people the SOS feature alerts. The UI keeps a synchronous in-memory cache
// (packages/ui trusted-contacts store) for the SOS modal; the app hydrates that
// cache from here.
import { supabase } from './client';

export type TrustedContact = {
  id: string;
  name: string;
  phone: string;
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
}): Promise<TrustedContact> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('trusted_contacts')
    .insert({ user_id: auth.user.id, name: contact.name, phone: contact.phone })
    .select('*')
    .single();
  if (error) throw error;
  return data as TrustedContact;
}

export async function deleteTrustedContact(id: string): Promise<void> {
  const { error } = await supabase.from('trusted_contacts').delete().eq('id', id);
  if (error) throw error;
}
