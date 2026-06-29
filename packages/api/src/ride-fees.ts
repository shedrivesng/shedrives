// Rider one-off fees paid via Paystack (currently just the deschedule fee).
// Two-step, server-authoritative flow handled by the `ride-fee` edge function:
//   1. initializeDescheduleFee(scheduledRideId) -> prices the fee server-side
//      (20% of the scheduled ride's fare), opens a BANK-only Paystack checkout
//      and returns the URL to open in a browser.
//   2. After the rider pays, verifyDescheduleFee(reference) confirms the charge
//      and the backend drops the scheduled ride (a webhook does the same as a
//      backstop for bank transfers that clear asynchronously).
import { supabase } from './client';

// A non-2xx edge-function response makes supabase-js throw a FunctionsHttpError
// whose `message` is generic. The real reason lives in the JSON body, reachable
// via `error.context` (the raw Response) — unwrap it so callers can surface the
// actual backend/Paystack message.
async function unwrapFunctionError(error: unknown): Promise<Error> {
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return new Error(body.error as string);
    } catch {
      // Body wasn't JSON — fall through to the original error.
    }
  }
  return error instanceof Error ? error : new Error('Request failed.');
}

export type DescheduleFeeSession = {
  authorizationUrl: string;
  reference: string;
  /** The fee being charged, in naira (priced server-side). */
  amount: number;
};

export type DescheduleFeeResult = {
  /** Paystack transaction status — 'success' once the money has landed. */
  status: string;
  scheduledRideId: string | null;
};

/**
 * Step 1: start a bank-only Paystack checkout for the deschedule fee of the
 * rider's scheduled ride. `callbackUrl` is the app's deep link Paystack returns
 * to once paid. The amount is priced server-side — never sent from here.
 */
export async function initializeDescheduleFee(
  scheduledRideId: string,
  callbackUrl: string
): Promise<DescheduleFeeSession> {
  const { data, error } = await supabase.functions.invoke('ride-fee', {
    body: { action: 'initialize', scheduledRideId, callbackUrl },
  });
  if (error) throw await unwrapFunctionError(error);
  if (data?.error) throw new Error(data.error);
  return {
    authorizationUrl: data.authorizationUrl,
    reference: data.reference,
    amount: data.amount,
  };
}

/**
 * Step 2: confirm the charge with Paystack. On success the backend has already
 * deleted the scheduled ride. A non-success status (e.g. a bank transfer still
 * clearing, or an abandoned checkout) leaves the ride in place — the webhook
 * removes it later if/when the transfer lands.
 */
export async function verifyDescheduleFee(reference: string): Promise<DescheduleFeeResult> {
  const { data, error } = await supabase.functions.invoke('ride-fee', {
    body: { action: 'verify', reference },
  });
  if (error) throw await unwrapFunctionError(error);
  if (data?.error) throw new Error(data.error);
  return { status: data.status, scheduledRideId: data.scheduledRideId ?? null };
}
