import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

// Supabase "Send SMS Hook": Auth calls this function with the OTP it generated,
// and we deliver it via Twilio. Test phone numbers are short-circuited by Auth
// and never reach here.
//
// Secrets (Supabase Dashboard -> Edge Functions -> Manage secrets):
//   TWILIO_ACCOUNT_SID     - "AC..." from the Twilio console dashboard
//   TWILIO_AUTH_TOKEN      - Auth token from the same dashboard
//   TWILIO_FROM            - your Twilio number in E.164, e.g. "+12025550123"
//                            (OR set TWILIO_MESSAGING_SERVICE_SID instead)
//   TWILIO_MESSAGING_SERVICE_SID - optional; "MG..." Messaging Service SID,
//                            used instead of TWILIO_FROM if present
//   SEND_SMS_HOOK_SECRET   - signing secret Supabase shows when enabling the
//                            hook (v1,whsec_...). When set, requests are verified.

const ACCOUNT_SID = Deno.env.get("TWILIO_ACCOUNT_SID") ?? "";
const AUTH_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN") ?? "";
const FROM = Deno.env.get("TWILIO_FROM") ?? "";
const MESSAGING_SERVICE_SID = Deno.env.get("TWILIO_MESSAGING_SERVICE_SID") ?? "";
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
  // Twilio wants E.164 (with the leading +). Supabase gives us the number
  // without it, so add it back.
  const phone = "+" + (payload?.user?.phone ?? "").replace(/^\+/, "");
  if (!otp || phone === "+") return jsonError("Missing phone or otp in payload.", 400);
  if (!ACCOUNT_SID || !AUTH_TOKEN) return jsonError("Twilio credentials are not configured.", 500);
  if (!FROM && !MESSAGING_SERVICE_SID) {
    return jsonError("Set TWILIO_FROM or TWILIO_MESSAGING_SERVICE_SID.", 500);
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID}/Messages.json`;
  const form = new URLSearchParams({
    To: phone,
    Body: `Your SheDrives verification code is ${otp}. It expires in 10 minutes.`,
  });
  // Prefer a Messaging Service (handles sender selection) when configured.
  if (MESSAGING_SERVICE_SID) form.set("MessagingServiceSid", MESSAGING_SERVICE_SID);
  else form.set("From", FROM);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: "Basic " + btoa(`${ACCOUNT_SID}:${AUTH_TOKEN}`),
    },
    body: form.toString(),
  });

  const body = await res.json().catch(() => ({}));

  // Twilio returns HTTP 201 with a `sid` on success; otherwise a JSON
  // {code, message} (e.g. unverified trial number, no balance, bad number).
  if (!res.ok || !body?.sid) {
    const detail = body?.message ?? `Twilio responded ${res.status}`;
    return jsonError(`Twilio send failed for ${phone}: ${detail}`, 502);
  }

  console.log(`Twilio OTP sent to ${phone} (sid ${body.sid})`);
  return new Response(JSON.stringify({}), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
