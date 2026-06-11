// Read a picked file (image or PDF) into base64 for upload to Supabase Storage.
//
// expo-document-picker / expo-image-picker hand us a local file:// URI (both our
// upload components set copyToCacheDirectory). React Native's Blob handling is
// unreliable for binary uploads, so — like the rider avatar/selfie path — we
// read the bytes as base64 and decode to an ArrayBuffer on the API side.
import { File } from 'expo-file-system';

export type UploadFile = { base64: string; contentType: string };

function contentTypeFromUri(uri: string): string {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  if (ext === 'pdf') return 'application/pdf';
  return 'image/jpeg';
}

/** Read one file URI into a base64 payload. */
export async function readUpload(uri: string): Promise<UploadFile> {
  const base64 = await new File(uri).base64();
  return { base64, contentType: contentTypeFromUri(uri) };
}

/** Read several file URIs in parallel. */
export function readUploads(uris: string[]): Promise<UploadFile[]> {
  return Promise.all(uris.map(readUpload));
}
