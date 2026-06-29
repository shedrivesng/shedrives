// Local persistence for the driver onboarding flow so a half-finished sign-up
// survives the app being closed. The account itself is created at OTP (before
// KYC), so without this a driver who quit mid-form would come back to the
// "under review" wall having never submitted. We instead save their KYC inputs +
// step and drop them back where they left off (Bolt-style). Everything is wiped
// once KYC is actually submitted (see clearOnboardingDraft).
//
// This is device-local draft data (not the source of truth) — the server row is
// only written on final submit. Local file URIs for picked photos survive an app
// restart, so storing them as strings is enough to restore the form.
import AsyncStorage from '@react-native-async-storage/async-storage';

const DRAFT_KEY = 'driver_kyc_draft_v1';
const FACE_DONE_KEY = 'driver_face_done_v1';

// Mirrors the KYC form state. `step` is the form step the driver was on (2–4).
export type KycDraft = {
  step: number;
  joinAs: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  address: string;
  nin: string;
  licenseNumber: string;
  profilePhoto: string | null;
  licenseFront: string | null;
  licenseBack: string | null;
  manufacturer: string;
  model: string;
  year: string;
  color: string;
  plate: string;
  interiorPhotos: string[];
  exteriorPhotos: string[];
  vehicleLicenseDocs: string[];
  inspectionReports: string[];
};

export async function loadKycDraft(): Promise<KycDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as KycDraft) : null;
  } catch {
    return null;
  }
}

export async function saveKycDraft(draft: KycDraft): Promise<void> {
  try {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Best-effort — a failed draft write shouldn't interrupt the form.
  }
}

/** Remember that the face/selfie step was completed, so a resume can skip it. */
export async function markFaceDone(): Promise<void> {
  try {
    await AsyncStorage.setItem(FACE_DONE_KEY, '1');
  } catch {
    // ignore
  }
}

export async function isFaceDone(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(FACE_DONE_KEY)) === '1';
  } catch {
    return false;
  }
}

/** Wipe all onboarding drafts — called once KYC is successfully submitted. */
export async function clearOnboardingDraft(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([DRAFT_KEY, FACE_DONE_KEY]);
  } catch {
    // ignore
  }
}
