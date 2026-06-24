// Backend SOS fan-out. Calls the `sos-alert` edge function, which texts ALL of
// the signed-in user's trusted contacts via Termii (paid by SheDrives, so it
// works with no airtime and needs no "Send" tap on the device).
import { supabase } from './client';

export type SosResult = {
  sent: number;
  failed: number;
  total: number;
  // 'no_contacts' when the user hasn't added any trusted contacts yet.
  reason?: string;
};

/** Fire the SOS alert to the caller's trusted contacts. `locationLink` is an
 * optional maps URL of their current position to include in the message. */
export async function sendSosAlert(locationLink?: string | null): Promise<SosResult> {
  const { data, error } = await supabase.functions.invoke('sos-alert', {
    body: { locationLink: locationLink ?? null },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as SosResult;
}
