// Cloudinary uploads. The app never holds the Cloudinary secret: it asks the
// `cloudinary-sign` edge function for a scoped, short-lived signature, then POSTs
// the file bytes DIRECTLY to Cloudinary. The function derives every public_id
// from the caller's user id, so uploads always land in the user's own folder.
//
// Bytes go up as a `data:` URI built from the base64 the image/document pickers
// already give us — that sidesteps React Native's flaky Blob handling (the same
// reason the old Supabase path decoded base64 by hand).
import { supabase } from './client';

const FUNCTION = 'cloudinary-sign';

type Kind = 'avatar' | 'selfie' | 'driver-doc';

type SignedUpload = {
  slot: string;
  publicId: string;
  endpoint: string;
  params: Record<string, string>;
  signature: string;
};
type SignResponse = { cloudName: string; apiKey: string; uploads: SignedUpload[] };

/** Result of one upload. `secureUrl` is the public https URL (avatars only). */
export type CloudinaryAsset = { publicId: string; secureUrl: string; version: number };

async function requestSignatures(kind: Kind, slots?: string[]): Promise<SignResponse> {
  const { data, error } = await supabase.functions.invoke<SignResponse>(FUNCTION, {
    body: { kind, slots },
  });
  if (error) throw new Error(error.message || 'Could not prepare upload.');
  if (!data?.uploads?.length) throw new Error('Could not prepare upload.');
  return data;
}

/** POST one file's bytes to Cloudinary using a pre-signed descriptor. */
async function putToCloudinary(
  u: SignedUpload,
  apiKey: string,
  base64: string,
  contentType: string,
): Promise<CloudinaryAsset> {
  const form = new FormData();
  form.append('file', `data:${contentType};base64,${base64}`);
  form.append('api_key', apiKey);
  for (const [k, v] of Object.entries(u.params)) form.append(k, v);
  form.append('signature', u.signature);

  const res = await fetch(u.endpoint, { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.secure_url) {
    throw new Error(json?.error?.message ?? 'Upload failed. Please try again.');
  }
  return { publicId: json.public_id, secureUrl: json.secure_url, version: json.version };
}

/**
 * Upload the user's avatar (public). Returns the secure_url — it already carries
 * a version segment, so a re-upload busts the cache without a `?t=` hack.
 */
export async function uploadAvatarToCloudinary(
  base64: string,
  contentType: string,
): Promise<string> {
  const sig = await requestSignatures('avatar');
  const asset = await putToCloudinary(sig.uploads[0], sig.apiKey, base64, contentType);
  return asset.secureUrl;
}

/**
 * Upload the verification selfie (private/authenticated). Returns the public_id
 * to persist — a signed delivery URL is minted later (super admin), never here.
 */
export async function uploadSelfieToCloudinary(
  base64: string,
  contentType: string,
): Promise<string> {
  const sig = await requestSignatures('selfie');
  const asset = await putToCloudinary(sig.uploads[0], sig.apiKey, base64, contentType);
  return asset.publicId;
}

/** One driver-KYC file to upload, tagged with the slot that names its public_id. */
export type DriverDocUpload = { slot: string; base64: string; contentType: string };

/**
 * Upload a batch of driver-KYC documents (private/authenticated) in one signing
 * round-trip. Returns a map of slot -> public_id (the value to store on the row).
 */
export async function uploadDriverDocsToCloudinary(
  files: DriverDocUpload[],
): Promise<Record<string, string>> {
  if (files.length === 0) return {};
  const sig = await requestSignatures(
    'driver-doc',
    files.map((f) => f.slot),
  );
  const bySlot = new Map(sig.uploads.map((u) => [u.slot, u]));
  const entries = await Promise.all(
    files.map(async (f) => {
      const u = bySlot.get(f.slot);
      if (!u) throw new Error(`Missing signature for ${f.slot}.`);
      const asset = await putToCloudinary(u, sig.apiKey, f.base64, f.contentType);
      return [f.slot, asset.publicId] as const;
    }),
  );
  return Object.fromEntries(entries);
}

/** Delete the caller's avatar from Cloudinary (server-side, via the function). */
export async function destroyAvatarOnCloudinary(): Promise<void> {
  const { error } = await supabase.functions.invoke(FUNCTION, {
    body: { action: 'destroy', kind: 'avatar' },
  });
  if (error) throw new Error(error.message || 'Could not remove photo.');
}

/**
 * Mint short signed delivery URLs for the caller's OWN private KYC docs (which
 * are stored only as Cloudinary public_ids). Returns a `public_id -> viewable
 * URL` map; ids that aren't the caller's own are dropped server-side. Used by
 * the driver's read-only "My vehicle" page to display the photos submitted at
 * sign-up. Resolves to `{}` if the endpoint is unavailable so callers can
 * degrade gracefully rather than throw.
 */
export async function getSignedDocUrls(
  publicIds: string[],
): Promise<Record<string, string>> {
  const ids = publicIds.filter(Boolean);
  if (ids.length === 0) return {};
  const { data, error } = await supabase.functions.invoke<{
    urls: Record<string, string>;
  }>(FUNCTION, { body: { action: 'deliver', kind: 'driver-doc', publicIds: ids } });
  if (error) return {};
  return data?.urls ?? {};
}
