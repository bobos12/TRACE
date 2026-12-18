# Site ↔ Terms of Service v2026-12: consistency audit (NOT DEPLOYED)

Date: 2026-12-17. Scope: everything in this repo that a customer reads before or while buying, measured against
the published Terms of Service v2026-12 (`content/site.en.json` → `pages.legal.terms`, commit e4fe804).
Nothing was committed, pushed or deployed, and nothing was changed in Stripe, the CRM or any signed agreement.

**Not changed, on purpose:** prices, plan contents, the 4-month and 12-month commitments, the website ownership
model, the Terms of Service text (only its page title), the founding and year-end offers, the "$0 until live"
billing promise (see open issue 1), and any signed customer agreement.

---

## 1. Change log

### Ownership and leaving (requests 1–3)

| Where | Before | After |
|---|---|---|
| Bail-bonds FAQ "Who owns it?" (`content/bail-bonds.json`) | "You do, from day one: the domain, **the code**, the content, the Google profile and every account we set up. **If you ever leave, you take everything with you.**" | Customer keeps domain, branding, content, Google Business Profile, leads and records, and can export data; code and design belong to Trace Studio Tech LLC, licensed while subscribed, stay with Trace on exit. |
| Home trust promises + bail-bonds "What every agency gets" | "Stop after any phase, keep everything" | "Your domain, content and data go with you if you leave" |
| Home "Why TRACE" · fixed price | "…Stop after any phase and keep everything we built." | "A written scope and a fixed price before work starts, and every plan term shown before you pay." |
| Home "Why TRACE" · support | "…on a simple monthly plan — **or a clean handover**. Your choice." | "…on a simple monthly plan. If you ever leave, your domain, content and data go with you." |
| About · story | "…a fixed price per phase, and **everything we build handed over to you**." | "…a fixed price per phase, and your domain, brand and data always in your name." |
| About · principle "Fixed price per phase" | "Stop after any phase and keep everything we built up to that point." | "On a custom project, stop after any paid phase and keep what that phase delivered, as your signed agreement states." |
| Pricing FAQ "Who owns the website and the data?" | Short licence sentence | Names everything the customer keeps; says the code, design and systems belong to Trace Studio Tech LLC, aren't transferred on exit; buyout separately. |
| Ellison & Reyes concept demo (`public/demos/ellison-reyes/index.html`) | "Ownership: **You own 100% of the code**"; "30% to start. **You own the full code at delivery.**" | "Your domain, brand and data stay yours"; custom build: code ownership as the signed agreement states; monthly plan: licensed, domain/content/data stay yours. |
| ABB Bonding proposal (`public/demos/abb-bonding-plan/index.html`) | "4-month minimum… You own your domain and your data." | Monthly vs yearly commitments, yearly non-refundable, what stays theirs, website licensed by Trace Studio Tech LLC, link to Terms. |
| AI chat assistant rules (`src/lib/chat/knowledge.ts`) | No rule; the knowledge base included the bail FAQ "you take everything with you" | New rule: never say a subscriber owns the site/code or can take it; state commitments, refunds and ownership only as the plan terms say; no refund promises. Now fed the plan terms. |

### Monthly vs annual, refunds (requests 4–5)

| Where | Before | After |
|---|---|---|
| Pricing "Subscription plans" box → "Plan terms" | Yearly: one sentence, "billed annually in advance"; "Payments are non-refundable except where required by law" | Monthly: 4-month minimum from first payment, remaining minimum due on early cancel, then monthly. Yearly: fixed 12-month commitment, billed annually in advance, **non-refundable and not prorated on early cancellation**, renewal can be turned off. Software: no minimum. Licence vs what stays the customer's. "Doesn't limit refunds required by law or signed agreements." Link to full Terms. |
| Pricing promise row | "4-month minimum, then cancel anytime" | "Monthly: 4-month minimum, then month to month" + new "Yearly: a fixed 12-month term, paid in advance" |
| Yearly price line on each plan | "$4,500 billed yearly · save $900" | "$4,500 billed yearly · 12-month term · save $900" |
| Pricing FAQ "Is there a contract?" | Said website plans become "month to month" after 4 months; yearly only "two months free" | Monthly vs yearly spelled out, yearly paid in advance and not refunded on early cancel, software no minimum, link to Terms. |
| Pricing FAQ (new) "Can I get a refund?" | — | Billing errors/duplicates refunded; no partial-month refunds; yearly not refunded on early cancel; law-required refunds preserved (ToS §8). |
| Launch feature list (pricing + ABB proposal) | "Content updates whenever you ask" | "Minor text and photo updates on request" (ToS §14: minor text and image changes; no unlimited revisions) |
| Chat knowledge | Told the assistant software plans have "Yearly: 2 months free" (they are monthly only) | "Software plans are monthly only." |

### Checkout (requests 6–7)

Every route to Stripe now goes through one step first: the website plan cards (home + /pricing), the software
plan cards (/pricing), the TRACE Bail / TRACE Sign product cards (home), and the ABB proposal page.

* **New** `src/components/pricing/CheckoutConsent.tsx` — a modal shown when a plan button is pressed. It shows the
  plan, price, commitment, cancelling and refunds, and ownership for that exact plan and billing period, then two
  **unticked, required** boxes:
  1. recurring-payment authorization naming Trace Studio Tech LLC, the amount and frequency, and the 4-month minimum
     (monthly) or non-refundable annual payment (yearly) or $1 first month with the code (software);
  2. "I have read and agree to the Terms of Service (version 2026-12) and the Privacy Policy", both linked.
  "Continue to secure checkout" stays disabled until both are ticked.
* Each acceptance gets an id (`tos-2026-12_<billing>_<random>`), passed to Stripe as `client_reference_id`, so the
  Stripe checkout session records which terms version was accepted, and logged as a `checkout_consent` event
  (plan, billing, terms version, id) in the site's analytics database.
* Wording lives in `content/site.en.json` → `pricing.checkoutConsent`, validated by the schema
  (`src/lib/content.ts`). The ABB proposal is static HTML, so its copy of the wording is in
  `public/demos/abb-bonding-plan/checkout-consent.js`. **Change both together.**
* Files: `PlanGrid.tsx`, `SoftwarePlans.tsx`, `StartLink.tsx`, `sections/Products.tsx`, `Pricing.tsx` (Terms link).

### Privacy Policy (request 8) — rewritten

The old policy said "we do not collect anything else about you on this site" and that analytics are "not tied to
your name". Both were inaccurate. The new policy, from what the code actually does:

* Who: Trace Studio Tech LLC; scope covers the site, demo/proposal pages, website subscriptions, TRACE Bail,
  TRACE Sign and AI assistants.
* What you send: contact, chat-lead, demo and callback forms (with the chat transcript when a lead is left),
  Calendly bookings, Stripe checkout data (no full card numbers), emails.
* Analytics: first-party tracker (random ID in local storage; linked to a person after a form or when arriving
  from a campaign email link; field values never recorded), Vercel Web Analytics, Microsoft Clarity cookies.
* AI: chat and demo assistants send messages to Google Gemini; transcripts aren't stored unless a lead is left.
* Who it's shared with: Vercel, Neon, Microsoft Clarity, Google, Stripe, Calendly, Resend, Twilio, CRM/email tools;
  demo-site requests also go to that agency.
* TRACE Bail / TRACE Sign / customer sites: Trace is the agency's service provider; TRACE Sign audit-trail data.
* International: engineering team outside the US (countries not named, owner 2026-12-17).
* Retention, stated as it really is: enquiries until no longer relevant or deleted on request; **analytics have no
  automatic deletion yet**; billing records per tax law; customer data 30 days after the subscription ends, then
  deleted, backups out within 90 days (ToS §20).
* Security (no certification claims), rights, children, changes. Version 2026-12.

### Legal entity (request 10)

* Footer: "© 2026 Trace Studio" → "© 2026 Trace Studio Tech LLC".
* Structured data: `legalName: "Trace Studio Tech LLC"` (new `LEGAL_NAME` in `src/lib/site.ts`).
* Page titles: "Terms" → "Terms of Service", "Privacy" → "Privacy Policy".
* Terms, Privacy, checkout step, plan terms, ABB proposal and the chat rules all name Trace Studio Tech LLC.
  Marketing copy keeps the brand name "Trace Studio".
* `llms.txt` descriptions of /terms and /privacy updated.

### Verified

`npm run typecheck` passes; ESLint is clean on every changed file (the existing errors in `public/demos/steel-city`
and `public/demos/trace-bail` were already there). A browser check on `localhost:3000`, with Stripe blocked, passed 33/33:
no plan button links straight to Stripe; dialogs show the right amounts ($1,196 minimum on Launch monthly,
$4,500/yr on Growth yearly, BAIL1 on TRACE Bail); boxes start unticked; Continue is disabled until both are
ticked; the yearly Growth link carries the acceptance id; old ownership phrases are gone from home, bail-bonds and
pricing; footer, Privacy and Terms are updated; the ABB proposal no longer opens Stripe directly; no page errors.

---

## 2. Open issues

**Fixed 2026-12-17 (second pass), pushed with this change:**

* **3 (acceptance record):** new dedicated log. `POST /api/checkout-consent` (`src/lib/consent.ts`) stores each
  acceptance in its own Neon table `checkout_acceptances`: id, time, terms version, plan, billing, the exact lines
  shown, the authorization and agreement text, IP, approximate location, browser, page and visitor id. It's kept
  apart from analytics, so deleting analytics doesn't delete it. The Stripe webhook now links each completed
  checkout to its row through `client_reference_id` (session, customer and email). Both the site and the ABB
  proposal send it. Needs `DATABASE_URL` in production (already set for analytics) and `checkout.session.completed`
  selected on the Stripe webhook endpoint (already in docs/subscriptions-webhook.md). The Privacy Policy describes it.
* **6 (legal review status):** per the owner, Terms v2026-12 are reviewed; the content note now says so. The
  Privacy Policy is new and still flagged for counsel in the note. No draft badge is shown on either page.
* **8 (plan changes):** "Move up any time, prorated; moving down takes effect at your next renewal, and not
  before the end of the 4-month minimum or the 12-month term."
* **13 (demo email):** `travis@trace.studio.org` → `info@trace-studio.tech` in the Ellison & Reyes demo.

**Still open: these need your information or access, not code:**


### Needs Stripe access or your confirmation

1. **"$0 until your site is live" vs. how checkout actually charges.** The pricing page says "No setup fee, no
   upfront payment", "Nothing to pay until your site is live" and "Your first month is billed the day your site
   goes live". The plan buttons open Stripe Payment Links, which charge when the customer pays unless each link
   has a trial or a delayed start set up. Yearly is the default choice and is "billed annually in advance". The
   Terms start the 4-month minimum "on the date of your first payment". I could not see the Stripe settings (no
   Stripe key on this machine). **Confirm when each of the 6 website links charges**, then either set Stripe to
   match the promise or let me reword the promise. I left it untouched because it is a stated business policy.
2. **The on-site checkboxes can be bypassed.** Payment Links are public URLs, visible in page source and easy to
   forward. For consent that holds up in a dispute, also turn on, **in Stripe, on all 9 Payment Links**: *Require
   customers to accept your terms of service* (set the Terms URL under Settings → Public details), plus custom text
   by the pay button with the commitment and refund line. Please confirm, or give me a restricted key and I'll check.
3. **Where acceptance is recorded.** Today each acceptance is (a) an event in the analytics database and (b)
   `client_reference_id` on the Stripe session. The event is best-effort: content blockers can stop it, and the
   new Privacy Policy lets people ask for analytics to be deleted, which would remove consent evidence too. The
   Stripe webhook ignores `client_reference_id`. **Recommended:** a dedicated acceptance log (server endpoint,
   its own table, kept for the life of the relationship plus the limitation period), with the webhook attaching the
   id to the CRM record. Approve and I'll build it.
4. **The Terms promise things I could not find in operation.** Please confirm each exists, or have the Terms
   amended:
   * §5 "Cancel from your dashboard": this site has no customer dashboard. Is there one (CRM portal, Stripe
     customer portal)?
   * §5 renewal reminder about 30 days before annual renewals. This is now also shown at checkout. Is it set up?
   * §6 failed-payment steps on days 1, 3, 7 and 30. Is Stripe's retry and dunning set up to match?
   * §19–20: backups, 30-day retrieval, deletion with backups gone within 90 days, Customer Data export. TRACE
     Bail and TRACE Sign live in other repos, so I couldn't check them. The TRACE Bail demo also says "Daily
     backups, kept for 30 days" and "Download everything, any time", and the TRACE Sign card says "Encrypted, and
     yours to export".
5. **Existing customers and signed agreements.** I changed no agreement. Until e4fe804 the site said customers own
   the code ("the code is yours", "you take everything with you"). Under Terms §1 and §27, a signed agreement
   wins, and new Terms reach existing subscribers only at later renewals, after 30 days' email notice. **Needs:** a
   list of current subscribers and any signed agreements, the notice email, and counsel's view on customers who
   bought on the old ownership wording. If ABB Bonding has signed, its agreement controls, whatever the proposal
   page says.
6. **Legal review status.** The content note still says "DRAFT COPY — must be reviewed by a lawyer before launch",
   but the live Terms page shows no draft badge. Confirm counsel has signed off on the Terms and the new Privacy
   Policy, or let me show the "Draft — pending legal review" badge until they have.

### Should decide soon

7. **Support, backups and timelines still shown as facts but marked PLACEHOLDER** in `pricing._note`:
   "Support response: 1 business day / Same business day / 4 business hours", "Priority support within 4 business
   hours", "Up to 10 hours of custom work every month", "Live in as little as 14 days". Launch times also differ:
   14 days (promise), 2–3 weeks (pricing FAQ), 4–6 weeks (bail-bonds FAQ), 6 weeks (Ellison & Reyes). Also
   "daily backups" on every plan and "Every message answered within one business day". Confirm the real figures
   and I'll make them match everywhere.
8. **Plan changes.** Pricing FAQ: "Move up or down at any time; the difference is prorated on your next bill."
   A prorated downgrade during an annual term is in effect a partial refund, which clashes with "non-proratable".
   A downgrade during the 4-month minimum is not addressed either. Suggested: "Upgrade any time, prorated.
   Downgrades take effect at your next renewal." Your call; not changed.
9. **How long analytics are kept.** There is no deletion job. The Privacy Policy now says so honestly. Pick a period
   (e.g. 13 or 25 months) and I'll add the purge and update the policy.
10. **Gemini tier.** If the API key is on Google's free tier, Google may use prompts to improve its products and
    people may review them. Confirm it's a paid tier, or the Privacy Policy needs to say this.
11. **Facts to confirm in the Privacy Policy:** the team works from Egypt and the UAE (taken from the About page:
    Cairo and Dubai); the provider list (also Supabase, if `SUPABASE_URL` is set in production); state privacy-law
    applicability (written to make no compliance claim). ⚖ Counsel.
12. **Company details for notices.** Terms §28 sends notices only to email, and no mailing address is published.
    The footer still has the TODO for the state of formation. Confirm the state (the Terms use Wyoming law) and the
    address, and I'll add "a Wyoming limited liability company" and the address to the footer and Terms.
13. **Ellison & Reyes demo** shows the contact email `travis@trace.studio.org`, which isn't the company domain.
    Probably a typo for `@trace-studio.tech`. Not changed.
14. **Scope wording.** "Content updates whenever you ask" became "Minor text and photo updates on request", to match
    ToS §14. Confirm that describes what you deliver.

---

## 3. Notes for whoever edits next

* Checkout wording appears twice: `content/site.en.json` → `pricing.checkoutConsent`, and
  `public/demos/abb-bonding-plan/checkout-consent.js`. Its `termsVersion` must match the version printed on
  /terms; change all three together when the Terms change.
* The chat assistant reads `pricing.disclosure` and its rules (`src/lib/chat/knowledge.ts`), so the plan terms
  feed the chat automatically.
* `d:\Development\Projects\TRACE-main` is an older snapshot without the v2026-12 Terms; this work is in the git clone
  `d:\Development\Projects\TRACE` (fast-forwarded to `origin/main` e4fe804 first).

---

## 4. Third pass (2026-12-17, owner's decisions)

* **1 — "$0 until your site is live": removed.** Deleted `pricing.zero` (not rendered on the site; only fed the
  chat assistant), "no upfront payment" from the pricing lead, and "first month billed at go-live" from the note.
* **2 — Stripe consent settings:** the owner is handling these in Stripe.
* **3 — operations not yet in place: promises removed.**
  * Terms §5: no dashboard; cancel by email, confirmed in writing. The 30-day annual renewal reminder is removed
    (also from both checkout dialogs).
  * Terms §6: the day 1/3/7/30 failed-payment steps are now "notify, then after notice suspend and later
    terminate".
  * Terms §20 and Privacy: the 30-day retrieval window and 90-day backup cycle are replaced by "a copy of your
    Customer Data on request before the subscription ends; deleted within a reasonable time after".
  * "Hosting, security and daily backups" → "Hosting and security" (pricing, compare table, ABB proposal).
    "Encrypted, and yours to export" (TRACE Sign) → "Every signed document kept in one place". The TRACE Bail
    demo's "Daily backups" and "Data export" settings rows are removed. FAQs say "ask us for a copy of your data".
  * Terms text changed after publication but kept version 2026-12: there are no customers yet (owner), so no one
    has accepted the earlier wording.
* **4 — existing customers:** none yet (owner). No notice needed.
* **5 — company details:** "Trace Studio Tech LLC, a Wyoming limited liability company, 30 N Gould St, Ste N,
  Sheridan, WY 82801" is now in the Terms (§0, and §28 for mailed notices), the Privacy Policy and the footer. The
  Ontario, CA office address in `content/contact.json` is unchanged.

**Still needs figures from the owner** (not changed, so nothing is guessed): support response times (1 business
day / same business day / 4 business hours), "Up to 10 hours of custom work every month", the launch time
(14 days vs 2–3 weeks vs 4–6 weeks vs 6 weeks), the analytics retention period, and the Gemini API tier.
