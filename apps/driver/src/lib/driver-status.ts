// Shared driver availability state (online + on-break), lifted out of the Home
// screen so the Rides tab can read it too. The two screens live in different
// routes, so a module-scoped store with a subscribe hook keeps them in sync:
// Home toggles the state, and Rides reacts by hiding requests while the driver
// is offline or on a break.
//
// Going offline always ends any break — a break only makes sense while online.
import { useSyncExternalStore } from 'react';

type DriverStatus = {
  online: boolean;
  onBreak: boolean;
};

let state: DriverStatus = { online: false, onBreak: false };
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function setState(next: DriverStatus) {
  state = next;
  emit();
}

/** Toggle/set online. Going offline also clears any active break. */
export function setOnline(online: boolean) {
  setState({ online, onBreak: online ? state.onBreak : false });
}

/** Start/end a break. Ignored while offline (a break needs the driver online). */
export function setOnBreak(onBreak: boolean) {
  if (onBreak && !state.online) return;
  setState({ ...state, onBreak });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Reactive read of the shared status. */
export function useDriverStatus(): DriverStatus {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Non-reactive snapshot (e.g. inside callbacks). */
export function getDriverStatus(): DriverStatus {
  return state;
}
