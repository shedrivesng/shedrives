// Saved places CRUD. RLS scopes every query to the signed-in user, so we never
// pass a user id — `auth.uid()` does the filtering server-side. The `icon` shown
// in the UI is derived from the label on the client; it isn't stored.
import { supabase } from './client';

export type SavedPlace = {
  id: string;
  label: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};

/** All of the signed-in user's saved places, oldest first. */
export async function listSavedPlaces(): Promise<SavedPlace[]> {
  const { data, error } = await supabase
    .from('saved_places')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SavedPlace[];
}

export type NewSavedPlace = {
  label: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
};

/** Add a place and return the created row. user_id is set from the session. */
export async function createSavedPlace(place: NewSavedPlace): Promise<SavedPlace> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('saved_places')
    .insert({
      user_id: auth.user.id,
      label: place.label,
      address: place.address,
      latitude: place.latitude ?? null,
      longitude: place.longitude ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as SavedPlace;
}

export async function deleteSavedPlace(id: string): Promise<void> {
  const { error } = await supabase.from('saved_places').delete().eq('id', id);
  if (error) throw error;
}
