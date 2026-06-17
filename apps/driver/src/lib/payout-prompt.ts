// Throttle for the "add your payout account" nudge. SheDrives holds no money —
// the driver is paid directly — so until they add a payout account we remind
// them occasionally (at most once a day) rather than on every Home visit.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'driver:payout-prompt:lastShown';
const INTERVAL_MS = 24 * 60 * 60 * 1000; // once per day at most

/** True if the nudge hasn't been shown within the last day. */
export async function shouldShowPayoutPrompt(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return true;
    const last = Number(raw);
    return Number.isNaN(last) || Date.now() - last > INTERVAL_MS;
  } catch {
    return false; // storage unavailable — don't nag
  }
}

/** Record that the nudge was just shown. */
export async function markPayoutPromptShown(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, String(Date.now()));
  } catch {
    // best-effort; a missed write just means it may show again sooner
  }
}
