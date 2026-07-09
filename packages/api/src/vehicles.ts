// The signed-in driver's own vehicle. Read-only surface for the driver app's
// "My vehicle" page — the write side lives in driver-kyc.ts (KYC upsert). The
// photo columns hold Cloudinary public_ids for PRIVATE (type=authenticated)
// assets, so they aren't directly viewable: mint signed delivery URLs with
// getSignedDocUrls() (see cloudinary.ts) before rendering them.
import { supabase, getUserId } from './client';

export type MyVehicle = {
  manufacturer: string | null;
  model: string | null;
  year: number | null;
  color: string | null;
  plate: string | null;
  interior_photos: string[] | null;
  exterior_photos: string[] | null;
  vehicle_license_docs: string[] | null;
};

/** The caller's own vehicle row, or null if they haven't saved one yet. */
export async function getMyVehicle(): Promise<MyVehicle | null> {
  const userId = await getUserId();
  if (!userId) return null;
  const { data, error } = await supabase
    .from('vehicles')
    .select(
      'manufacturer, model, year, color, plate, interior_photos, exterior_photos, vehicle_license_docs',
    )
    .eq('driver_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as MyVehicle) ?? null;
}
