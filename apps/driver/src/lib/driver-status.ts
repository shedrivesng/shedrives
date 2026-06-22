// Shared driver availability state (online + on-break), lifted out of the Home
// screen so the Rides tab can read it too. The two screens live in different
// routes, so a module-scoped store with a subscribe hook keeps them in sync:
// Home toggles the state, and Rides reacts by hiding requests while the driver
// is offline or on a break.
//
// Online is PERSISTED (AsyncStorage) and defaults to ON: a driver who reopens
// the app stays receiving requests instead of silently dropping offline every
// launch (which made bookings invisible on the driver side). A break is always
// transient — it resets to off on each launch.
//
// Going offline always ends any break — a break only makes sense while online.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

type DriverStatus = {
  online: boolean;
  onBreak: boolean;
};

const STORAGE_KEY = 'driver-availability-online';

let state: DriverStatus = { online: true, onBreak: false };
const listeners = new Set<() => void>();

// Restore the persisted online preference on load (break stays reset).
AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    if (raw === '0' || raw === '1') {
      setState({ online: raw === '1', onBreak: false });
    }
  })
  .catch(() => {});

function emit() {
  for (const l of listeners) l();
}

function persist() {
  AsyncStorage.setItem(STORAGE_KEY, state.online ? '1' : '0').catch(() => {});
}

function setState(next: DriverStatus) {
  state = next;
  persist();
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
