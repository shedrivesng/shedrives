// Thin wrapper around expo-local-authentication for the "Sign in with Face ID"
// setting. Requires a dev build (native module) — it won't work in Expo Go.
import * as LocalAuthentication from 'expo-local-authentication';

/** True only if the device has biometric hardware AND the user has enrolled. */
export async function isBiometricAvailable(): Promise<boolean> {
  const [hasHardware, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  return hasHardware && enrolled;
}

/** Prompt for Face ID / fingerprint. Returns whether it succeeded. */
export async function authenticate(promptMessage = 'Unlock SheDrives'): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    // Allow the device passcode as a fallback so users can't get permanently
    // locked out if biometrics fail.
    disableDeviceFallback: false,
  });
  return result.success;
}
