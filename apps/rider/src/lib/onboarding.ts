// Local persistence for the rider onboarding flow so a half-finished sign-up
// survives the app being closed. The account itself is created at OTP (before
// the selfie + KYC), so without this a rider who quit mid-onboarding would come
// back straight to the home screen having never entered their details. We
// instead remember the selfie step and the KYC form inputs/step, and drop them
// back where they left off (mirrors the driver flow). Everything is wiped once
// KYC is actually submitted (see clearOnboarding).
//
// This is device-local draft data (not the source of truth) — the server row is
// only written on final submit, which is also when `kyc_completed_at` is stamped
// (the real "onboarding done" signal the splash router reads).
import AsyncStorage from '@react-native-async-storage/async-storage';

const DRAFT_KEY = 'rider_kyc_draft_v1';
const FACE_DONE_KEY = 'rider_face_done_v1';

// Mirrors the rider KYC form state. `step` is the form step they were on (1–2).
export type RiderKycDraft = {
  step: number;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  address: string;
  nin: string;
  kinName: string;
  kinPhone: string;
  kinRelationship: string;
};

export async function loadKycDraft(): Promise<RiderKycDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as RiderKycDraft) : null;
  } catch {
    return null;
  }
}

export async function saveKycDraft(draft: RiderKycDraft): Promise<void> {
  try {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Best-effort — a failed draft write shouldn't interrupt the form.
  }
}

/** Remember that the selfie step was completed, so a resume can skip it. */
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
export async function clearOnboarding(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([DRAFT_KEY, FACE_DONE_KEY]);
  } catch {
    // ignore
  }
}
