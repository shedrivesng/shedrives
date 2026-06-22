import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

// Supabase "Send SMS Hook": Auth generates the OTP and calls this function with
// it; we deliver it via Termii. Test phone numbers are short-circuited by Auth
// and never reach here. The app's OTP flow is unchanged — Supabase still owns
// generating/verifying the code, this hook is only the delivery channel.
//
// Termii (not a native Supabase SMS provider, so it has to ride the hook):
//   POST https://api.ng.termii.com/api/sms/send
//   body { to, from, sms, type:"plain", channel:"dnd", api_key }
//
// Secrets (Supabase Dashboard -> Edge Functions -> Manage secrets):
//   TERMII_API_KEY        - from Termii dashboard -> Settings -> API
//   TERMII_SENDER_ID      - approved Sender ID. "N-Alert" is the generic OTP
//                           sender (ACTIVE now); switch to "SheDrives" once that
//                           Sender ID is approved.
//   TERMII_CHANNEL        - optional; defaults to "dnd" (reaches Do-Not-Disturb
//                           numbers, required for transactional OTP in NG).
//   TERMII_BASE_URL       - optional; defaults to https://api.ng.termii.com
//   SEND_SMS_HOOK_SECRET  - signing secret Supabase shows when enabling the
//                           hook (v1,whsec_...). When set, requests are verified.

const API_KEY = Deno.env.get("TERMII_API_KEY") ?? "";
const SENDER_ID = Deno.env.get("TERMII_SENDER_ID") ?? "N-Alert";
const CHANNEL = Deno.env.get("TERMII_CHANNEL") ?? "dnd";
const BASE_URL = Deno.env.get("TERMII_BASE_URL") ?? "https://api.ng.termii.com";
const HOOK_SECRET = Deno.env.get("SEND_SMS_HOOK_SECRET") ?? "";

type HookPayload = {
  user: { phone: string };
  sms: { otp: string };
};

function jsonError(message: string, status = 500) {
  console.error(message);
  return new Response(JSON.stringify({ error: { message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const raw = await req.text();

  // Verify the request really came from Supabase Auth, when a secret is set.
  let payload: HookPayload;
  if (HOOK_SECRET) {
    try {
      const base64Secret = HOOK_SECRET.replace("v1,whsec_", "");
      const wh = new Webhook(base64Secret);
      payload = wh.verify(raw, Object.fromEntries(req.headers)) as HookPayload;
    } catch (_e) {
      return jsonError("Invalid signature.", 401);
    }
  } else {
    payload = JSON.parse(raw) as HookPayload;
  }

  const otp = payload?.sms?.otp;
  // Termii wants international format WITHOUT the leading "+" (e.g.
  // 2348012345678). Supabase already gives the number without it; strip a "+"
  // just in case.
  const to = (payload?.user?.phone ?? "").replace(/^\+/, "");
  if (!otp || !to) return jsonError("Missing phone or otp in payload.", 400);
  if (!API_KEY) return jsonError("TERMII_API_KEY is not configured.", 500);

  // Body matches the registered Sender-ID template so branded senders pass
  // Termii's content review ("SheDrives" Sender ID usecase). N-Alert is generic
  // and accepts it too.
  const sms = `Hello, your OTP code from SheDrives is ${otp}. Do not share this code with anyone.`;

  const res = await fetch(`${BASE_URL}/api/sms/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      to,
      from: SENDER_ID,
      sms,
      type: "plain",
      channel: CHANNEL,
      api_key: API_KEY,
    }),
  });

  const body = await res.json().catch(() => ({}));

  // Termii returns HTTP 200 with a `message_id` (and `code:"ok"`) on success;
  // failures come back non-2xx with a `message` (bad key, no balance, sender not
  // approved, DND on a non-dnd channel, etc.).
  if (!res.ok || !body?.message_id) {
    const detail = body?.message ?? `Termii responded ${res.status}`;
    return jsonError(`Termii send failed for ${to}: ${detail}`, 502);
  }

  console.log(`Termii OTP sent to ${to} (message_id ${body.message_id})`);
  return new Response(JSON.stringify({}), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
