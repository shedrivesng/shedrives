# Direct Debit (recurring bank billing) — how it works

_Driver subscriptions, SheDrives. Last updated 2026-06-14._

This document explains, in plain language, how SheDrives charges a driver's
subscription from their **bank account** on a recurring basis using Paystack
Direct Debit. It's written to help with (a) the Paystack go-live / compliance
form, and (b) briefing the client.

> **Status:** built and deployed, but **not yet usable** because Direct Debit
> must first be enabled on the SheDrives Paystack business account (Nigeria-only,
> approved per-business). Card billing is unaffected and already works.

---

## The one-line version

A driver authorises their bank **once**. Paystack gives us back a reusable
"mandate" token. From then on, SheDrives can charge that bank account on each
renewal **automatically, with no further action from the driver** — exactly the
way saved-card billing works, but with a bank account instead of a card.

## Why bank Direct Debit (vs cards)

- Many Nigerian drivers don't have a card they're comfortable using for
  recurring charges, but they do have a bank account.
- A mandate can't "expire" the way a card does, so renewals fail less often.
- The trade-off: a bank mandate is **not instant**. The bank has to approve it,
  which can take a few hours. So there's a short "Activating…" period before the
  first charge succeeds. After that first charge, it's fully automatic.

## Who handles what (important for compliance)

- **The driver enters their bank account number on Paystack's own secure page** —
  never inside the SheDrives app. SheDrives never sees, types, or stores a raw
  bank-account number.
- SheDrives stores only what Paystack returns for display + reuse: the bank
  name, the **last 4 digits**, and Paystack's reusable **authorization (mandate)
  token**. The token is what lets us re-charge; it is not the account number.
- All money movement happens through Paystack. SheDrives never touches funds
  directly.

---

## The flow, step by step

1. **Driver picks "Bank account"** on the subscription screen (the other option
   is "Card") and taps Subscribe.

2. **SheDrives asks Paystack to start a bank payment.** Our backend prices the
   plan server-side (the app never sends the amount) and calls Paystack's
   *Initialize Transaction*, restricted to the **bank** channel. Paystack returns
   a secure checkout URL.

3. **Driver authorises the mandate on Paystack's hosted page.** The app opens
   that URL. The driver enters their account number and consents to the mandate
   there. Consent is mandatory and is captured by Paystack.

4. **The "Activating…" waiting room.** When the driver returns to the app, the
   mandate exists but the first debit usually hasn't cleared yet. SheDrives marks
   the subscription **pending** and shows an "Activating…" banner.
   **Pending grants no access** — the driver is not treated as subscribed until
   money actually moves.

5. **First debit clears → subscription becomes Active, automatically.** Once the
   bank approves and the first charge succeeds, Paystack sends SheDrives a signed
   server-to-server notification (a *webhook*). Our backend verifies the
   signature, flips the subscription to **Active**, and saves the reusable
   mandate token. The driver does not need to be in the app for this.

6. **Every renewal after that is automatic.** A scheduled daily job finds
   subscriptions whose period has ended and re-charges the saved mandate via
   Paystack's *Charge Authorization*. No driver interaction; Paystack emails the
   receipt. (The same job renews saved cards — one engine, both instruments.)

## Lifecycle summary

```
pick "Bank account"
      │
      ▼
authorise mandate on Paystack page
      │
      ▼
subscription = PENDING  ("Activating…", no access)
      │   (first debit clears; Paystack webhook)
      ▼
subscription = ACTIVE  (mandate token saved)
      │   (daily renewal job, Charge Authorization)
      ▼
ACTIVE … ACTIVE … ACTIVE  (auto-charged each period)
```

## What must be true before this can be tested / go live

1. **Direct Debit enabled on the SheDrives Paystack business account.** This is
   the go-live / compliance step — request it from Paystack. Nigeria-only,
   approved per business.
2. **Live (or test) Paystack secret key** set as the `PAYSTACK_SECRET_KEY` edge
   secret.
3. **Webhook URL registered** in the Paystack dashboard so `charge.success`
   notifications reach our backend (this is what flips pending → active and
   confirms each renewal).

Until step 1 is done, choosing "Bank account" will error; "Card" keeps working.

---

## A note on the technical approach

Paystack offers two ways to set up a mandate. SheDrives uses the **bank channel
of the standard Initialize Transaction** (Paystack's documented "fastest way" to
create a mandate), which reuses the exact same, already-proven payment and
renewal machinery as cards. The alternative — a dedicated "Initialize
Authorization" endpoint that would let the account number be typed inside our own
app — was deliberately not used: it would make SheDrives handle raw account
numbers (a compliance liability), and its exact behaviour couldn't be verified.
If, after go-live, the client wants the in-app account-entry experience, it can
be revisited — but functionally the driver outcome is identical: authorise once,
auto-charged thereafter.
