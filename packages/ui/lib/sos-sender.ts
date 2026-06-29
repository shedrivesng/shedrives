// SOS backend sender — dependency-injection seam.
//
// The SOS modal lives in @shedrives/ui, which stays free of an @shedrives/api
// import (presentation-only — same rule as the trusted-contacts cache). So each
// app injects a sender at startup that fires the backend `sos-alert` fan-out;
// the modal calls whatever's injected, and falls back to the on-device SMS
// composer if nothing is set or the backend send fails.

export type SosSendResult = { sent: number; total: number };
export type SosSender = (locationLink: string | null) => Promise<SosSendResult>;

let sender: SosSender | null = null;

/** App startup injects the backend sender (or null on logout). */
export function setSosSender(fn: SosSender | null): void {
  sender = fn;
}

export function getSosSender(): SosSender | null {
  return sender;
}
