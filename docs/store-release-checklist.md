# SheDrives — Store Release Checklist

Everything needed to take **both** apps from "features green-lit" to **live on the App Store + Google Play**.
Two separate listings on each store:

| App | Folder | iOS bundle ID | Android package | Store display name |
|-----|--------|---------------|-----------------|--------------------|
| Rider | `apps/rider` | `ng.shedrives.rider` | `ng.shedrives.rider` | shedrives |
| Driver | `apps/driver` | `ng.shedrives.driver` | `ng.shedrives.driver` | SheDrives Driver |

**Legal entity — use verbatim at every store/KYB step:**
**SHEDRIVES NIGERIA LIMITED** · RC **9652405** · TIN **2622476553473** ·
**25 Adeleye Street, Gbagada, Lagos State, Nigeria 101001** · **+234 903 168 9799**

> **The company was re-registered.** Shareholder problems forced a fresh CAC registration on **3 Jul 2026**,
> and the name and phone number were changed at the same time. The original D-U-N-S request went in on the
> **old** registration, so D&B's record still carries the old details while the questionnaire the client
> returned carries the new ones. **This is the single cause of every address flip-flop in this file's
> history** — two companies' data were in play the whole time.

| | ⛔ Old — superseded | ✅ Current — use this |
|---|---|---|
| Legal name | SHE DRIVES LIMITED | **SHEDRIVES NIGERIA LIMITED** |
| RC number | 9225367 | **9652405** |
| TIN | 2622401159800 | **2622476553473** |
| Registered address | 10 Tapa Street, Bariga, Lagos 101282 | **25 Adeleye Street, Gbagada, Lagos 101001** |
| Telephone | 2349048423033 | **+234 903 168 9799** |
| Registered | 17 Jan 2026 | **3 Jul 2026** |
| Holds D-U-N-S 352294068? | ✅ **yes — on the wrong entity** | ❌ not yet |

> **The live question: does D-U-N-S 352294068 get updated to the new entity, or must a new number be
> issued?** That's D&B's call, not ours — a new RC number is legally a new entity (argues for a new
> D-U-N-S), but D&B also updates records when company details change. Asked directly in the reply
> to case **10593235_APPLE**. ⛔ **Never self-serve a second D-U-N-S** — duplicates get merged or flagged.
>
> Google cross-checks legal name **and** registration number **and** address against the D&B record. Name
> and RC are as load-bearing as the address — which is why the last submission failed.
>
> ⛔ **Obsolete — do not pursue:** every D&B-correction route we chased (D&B Nigeria office,
> `support.dnb.com/?CUST=APPLEDEV`, Case #10601239 replies, the US-only iUpdate form, and the
> **$537.50 "D-U-N-S Registered™ Seal"** upsell — a marketing badge, *not* required by any store).
> The stores need only the free D-U-N-S **number**.

---

## Phase −1 (prerequisite) — Fix the D&B record, then re-verify Google Play

Apple and Google verify the org against the **D&B record** and cross-check it against **(a)** the details
you enter and **(b)** the documents you upload. **Legal name, registration number, and address must all
agree across all three.** Ours currently disagree on name, RC *and* address — hence the failure.

**Google Play state (2026-07-15):** verification failed, appeal denied (ticket **7-2198000040798**,
notified 10 Jul 2026). ⚠️ **This is NOT a ban** — Google: *"your developer account will still be
accessible but you will be unable to publish any apps."* The account (**"SheDrives"**, Organisation, ID
`6980874042741959487`) persists and the **$25 is not lost**; it unlocks when verification passes.

⚠️ **The sidebar's "Android developer verification" is NOT the org identity check.** It's the newer
Google-wide requirement to register **package names**, and it's gated behind org verification — so it
just loops back to *"complete outstanding verifications on the home page."* The org check lives on the
**Home banner → "View details"**. It currently reads *"appeal sent / Google is verifying your identity"*,
meaning **no resubmit slot exists while an appeal is pending**. Nothing to do on Play right now — and
that forced wait matches the required order anyway.

**Retries ARE allowed** — verification is not one-and-done; resubmit documents and Google re-reviews.
What's limited is the **appeal** path, and one is already spent. ⛔ **Don't ask Google "why were we
rejected"** — replies are deliberately generic (*"unable to verify the documents you provided"*) and
support will not name the mismatched field. ✅ But once D&B rules there **is** a specific, answerable
question worth raising: *"our company was re-registered with a new RC and name — how do we update the
organisation details / D-U-N-S on the account?"*

⚠️ **These checks are STRICTLY SEQUENTIAL, not parallel.** Play Console gates phone verification behind
the rest: *"Before you can verify your phone numbers, you must complete all other verification tasks…
This includes verifying your organisation and identity, and having your documents approved by Google."*
So the chain is:

**matching documents → identity/org verified → documents approved → phone verification → publishing unlocked**

Everything hangs off the first link.

Steps:
- [ ] **Reply to D&B** in-thread — case **10593235_APPLE**, subject `DUNS UPDATION_ SHE DRIVES
      LIMITED_10593235_APPLE`, contact `dxbgird@dnbsame.com` (G. Carolin Keziah, Apple-partnered data
      team). **Full disclosure — don't just answer their two questions:** state that the company was
      re-registered, give the old-vs-new table above, then:
  - Address 1 (25 Adeleye St, Gbagada) = **registered address + headquarters**, post code 101001
  - Address 2 (10 Tapa St, Bariga) = **previous registration, no longer in use — remove**
  - Phone 2349048423033 = **old registration → replace with +234 903 168 9799**
  - **Ask explicitly:** update D-U-N-S 352294068 to the new entity, or issue a new number?
  - Attach the **new CAC certificate + status report** (RC 9652405)
- [ ] ⚠️ Make sure someone answers **+234 903 168 9799** — **D&B validates by phoning a company officer**,
      and an unanswered line stalls the case silently. Brief whoever owns it. (If 2349048423033 is *still*
      a live company line, tell D&B that rather than "remove".)
- [ ] Get **written confirmation** from D&B, and the final D-U-N-S number
- [ ] Source a **utility bill showing Gbagada, issued within the last 6 months** — Google may want proof
      of address, and **Paystack requires ≤6 months old** (same doc serves both). Lead-time item — start early.
- [ ] Re-file the new entity's details (name/RC/TIN/address/phone) with **Paystack, Termii, Smile Identity**.
      ⚠️ Not during launch — Paystack re-review can pause payouts.
- [ ] **Only when name + RC + address agree across D&B, the Play account, and the uploaded documents**
      → submit **one** clean re-verification (Home banner → **View details**; if no resubmit path appears,
      reply to ticket **7-2198000040798**)
- [ ] Then, and only then → **verify phone numbers**
- [ ] ⚠️ Do **not** create a new Play account or payments profile — a new account re-reads the **same** D&B
      record (same failure) and costs another $25. Do **not** self-serve a second D-U-N-S — duplicates get
      merged/flagged. Let D&B decide the number.

---

## Phase 0 — Developer accounts

⚠️ **Blocked on Phase −1.** Don't enroll Apple until D&B has ruled on the D-U-N-S — enrolling under the
old legal name/RC reproduces the exact failure Google just handed us, and Apple is slower to unwind.

- [ ] **Apple Developer — Organization** at https://developer.apple.com/programs/enroll/
  - [ ] Account-holder Apple ID on a **company-controlled** email (e.g. `admin@shedrivesng.com`), fresh (not an existing personal Apple ID), 2FA on
  - [ ] Enter the **final** D-U-N-S + **SHEDRIVES NIGERIA LIMITED** / RC 9652405 / **Gbagada** — all must match the corrected D&B record exactly
  - [ ] Enroller is a company **director** (Apple checks authority to bind the company) — shareholders are Olawuyi Ayomide Loveth (80%) and Mbonu Helen Mmeri (20%)
  - [ ] Pay **$99/yr** (one membership covers both apps + TestFlight + App Store)
  - [ ] Wait for Apple verification call → App Store Connect access
- [ ] **Google Play Console — Organization** at https://play.google.com/console/signup
  - [x] Choose **Organization** (personal accounts hit the 14-day / 20-tester gate — org skips it)
  - [x] Pay **$25 one-time** — done; account "SheDrives", ID `6980874042741959487`
  - [ ] ❌ Org verification **FAILED** — see Phase −1. Account alive, $25 safe, publishing restricted.

## Phase 1 — Android submit credentials (one-time, for `eas submit`)

Already wired in `apps/*/eas.json` → `submit.production.android.serviceAccountKeyPath` points at a shared
`google-play-service-account.json` at the **repo root** (gitignored — never commit it).

- [ ] In Play Console → **Setup → API access** → create/link a Google Cloud project
- [ ] Create a **service account**, grant it **Admin (or Release manager)** on the Play account
- [ ] Download its **JSON key**, save it to the repo root as **`google-play-service-account.json`**
- [ ] Confirm it's ignored: `git status` must NOT list the file
- [ ] (iOS needs no key file — `eas submit --platform ios` authenticates interactively / via App Store Connect API key)

## Phase 2 — Create the app shells in each console

You must create the listing **before** the first `eas submit` (the binary needs somewhere to land).

- [ ] **App Store Connect** → My Apps → **+** → New App → Rider (`ng.shedrives.rider`)
- [ ] App Store Connect → New App → Driver (`ng.shedrives.driver`)
- [ ] **Play Console** → Create app → Rider (`ng.shedrives.rider`)
- [ ] Play Console → Create app → Driver (`ng.shedrives.driver`)

---

## Phase 3 — Store-listing content (fill once per app, per store)

Fill for **Rider** and **Driver** separately. Screenshots/copy differ per app but the *fields* are identical.

### Shared across both stores
- [ ] **Privacy policy URL** (host the existing legal copy at a public URL, e.g. shedrivesng.com/privacy)
- [ ] **Support email** (`support@shedrivesng.com`) + support URL
- [ ] **App description** (short + full)
- [ ] **Category** (Maps & Navigation / Travel)
- [ ] **Reviewer test login** — a working women-verified account so Apple/Google reviewers can get past sign-up gender gating. Note it in the review-notes field. **This is the #1 rejection cause for a gated app.**

### Apple — App Store Connect
- [ ] App icon 1024×1024 (no alpha)
- [ ] Screenshots: 6.7" **and** 6.5" iPhone (≥1 each; 3–5 recommended)
- [ ] Promotional text + keywords + subtitle
- [ ] **Privacy nutrition labels** (declare: location, contacts, photos, identifiers — matches what the app collects)
- [ ] Age rating questionnaire
- [ ] Export-compliance answer (uses standard HTTPS encryption → usually "exempt")
- [ ] Sign-in demo account in **App Review Information**

### Google — Play Console
- [ ] App icon 512×512
- [ ] Feature graphic 1024×500
- [ ] Phone screenshots ≥2 (+ 7" / 10" tablet optional)
- [ ] Short description (≤80 chars) + full description
- [ ] **Data safety** form (location, contacts, photos, personal info — match app behavior)
- [ ] **Content rating** (IARC) questionnaire
- [ ] **App access** → provide reviewer login (women-verified test account)
- [ ] **Permissions** → justify background/foreground **location** (ride tracking) in the declaration
- [ ] Target audience + ads declaration (no ads → declare none)

---

## Phase 4 — Build & submit (when features are signed off)

Run per app. `production` profile builds a store binary (`.ipa` / `.aab`) and auto-increments the build number.

```bash
# Rider
cd apps/rider
eas build  --platform ios     --profile production
eas submit --platform ios     --profile production      # → App Store Connect → TestFlight
eas build  --platform android --profile production
eas submit --platform android --profile production      # → Play internal track (draft)

# Driver — same, from apps/driver
cd ../driver
eas build  --platform ios     --profile production
eas submit --platform ios     --profile production
eas build  --platform android --profile production
eas submit --platform android --profile production
```

**Android track behavior (set in `eas.json`):** first uploads land on the **internal** track as a **draft**
so nothing goes public by accident. To ship: in Play Console promote the release → **Production**
(or change `track` to `"production"` and `releaseStatus` to `"completed"` in `apps/*/eas.json`).

**iOS:** `eas submit` pushes to **TestFlight** first. Test with the team, then in App Store Connect
**Submit for Review** → Release.

## Phase 5 — Go live

- [ ] TestFlight smoke-test both apps on a real iPhone
- [ ] Play internal-track smoke-test both apps on a real Android device
- [ ] Apple: Submit for Review (≈1–3 days) → Release
- [ ] Google: Promote internal → Production, submit (≈few hours–2 days) → Release
- [ ] Both apps live on both stores 🎉

---

### Quick status
_Update as you go:_

| Step | Rider | Driver |
|------|-------|--------|
| App Store Connect app created | ☐ | ☐ |
| Play Console app created | ☐ | ☐ |
| Listing content complete (Apple) | ☐ | ☐ |
| Listing content complete (Google) | ☐ | ☐ |
| First TestFlight build up | ☐ | ☐ |
| First Play internal build up | ☐ | ☐ |
| Live — App Store | ☐ | ☐ |
| Live — Google Play | ☐ | ☐ |

_Accounts: Apple Org ☐ · Google Play Org ☐ · Service-account key saved ☐_

---

## Appendix — ⛔ OBSOLETE: D&B address-correction request (DO NOT SEND)

> **Superseded 2026-07-15.** Gbagada is the final address (confirmed by CAC Status Report) and the D&B
> record already shows it. This draft asked D&B to change the address to *Bariga*, i.e. **the wrong
> direction**. The live D&B thread is now case **10593235_APPLE** with `dxbgird@dnbsame.com` — see
> Phase −1 for what to actually send. Kept only as a record of the dead end (US-only iUpdate form →
> D&B Nigeria "cannot trace" → D&B-for-Apple portal → $537.50 Seal upsell). **Do not send this.**

> **Subject:** Address correction request — D-U-N-S 352294068 (SHE DRIVES LIMITED, Case #10601239)
>
> Dear Dun & Bradstreet team,
>
> I am writing on behalf of **SHE DRIVES LIMITED**, a company registered in Nigeria, to request a
> correction to the registered address held on our Dun & Bradstreet company record.
>
> Company details for identification:
> - Legal name: SHE DRIVES LIMITED
> - D-U-N-S Number: 352294068
> - D&B Case Number: 10601239
> - CAC Registration (RC) Number: 9225367
> - TIN: 2622401159800
>
> The address currently on our D&B file (in the Gbagada area of Lagos) is incorrect. Please update it
> to our official CAC-registered address:
>
> **10 Tapa Street, Bariga, Lagos State, Nigeria**
>
> I have attached our CAC Certificate of Incorporation, which confirms this registered address. Please
> update the record accordingly and send me written confirmation once the change is complete, as we
> need the D&B record to match our incorporation documents for a business-verification process.
>
> Thank you for your assistance. I am happy to provide any further documentation or to verify by phone.
>
> Kind regards,
> [Your full name]
> [Your role — e.g. Director], SHE DRIVES LIMITED
> [Phone number] · [Email]

_Note: the exact wrong street on file is believed to be "25 Adeleye Street, Gbagada" — if you can see
the current address in any D&B correspondence, quote it so they locate the record faster._
