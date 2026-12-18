# DECISIONS

Choices made where the specs left room, and why. Newest phase last.

---

## Phase 1 — Foundation

### Where the reference designs and the specs disagree

`design/reference/pages/home-*.html` is calm and editorial; `docs/03-home-page.md`
asks for considerably more visual life. The spec says it supersedes the
references, so: **the reference supplies the typographic system and grid, the
spec supplies the content and the motion.** Section headings offset to column 4,
mono eyebrows, hairline rules and the huge display type all come straight from
the approved render.

### Type scale is fluid, the token values are the desktop end

`design/tokens/tokens.css` ships fixed sizes (`display-xl` = 96px). The home spec
asks for a hero that clamps 56px → 112px. Rather than fork the tokens, `globals.css`
keeps the class names and drives their `font-size` from new
`--size-display-*` variables built with `clamp()`. The desktop end of each clamp
matches or slightly exceeds the token value; nothing else about the scale changed.

`display-xl` maxes at **112px** (the approved render uses 128px at 1440 with a
1280 container; 112 holds the same two-line measure without overflowing at 1280).

### Arabic re-maps the display classes instead of needing different ones

`[dir="rtl"] .display-xl` adopts the `ar-display` metrics — Plex Arabic, 1.3
line-height, zero tracking. One component therefore works in both scripts and
no section has to branch on locale to pick a type class. Eyebrows likewise drop
mono for Plex Arabic medium in RTL, per `docs/02-brand-essentials.md`.

### Carbon bands are a utility, not a theme

The hero and the contact band stay carbon in both themes. `band-carbon` (and
`band-graphite`) redeclare the theme variables on the element, so every child —
buttons, borders, focus rings, the nuqta accent — picks up the dark values
automatically. No component needs an `onDark` prop.

### `/_styleguide` lives in a `%5Fstyleguide` folder

Next.js treats a folder starting with `_` as private and excludes it from
routing. `%5F` is the documented escape, so the URL is still `/[locale]/_styleguide`.

### Fonts: only the Latin variable face is preloaded

`next/font` decides preloading per loader call, not per route, so there is no way
to preload Plex Arabic 600 on `/ar` only without also shipping it on `/en`.
Preloading all four Arabic faces would cost ~170KB on every route. So:
Instrument Sans Variable (29KB) is preloaded; Plex Arabic and Plex Mono use
`font-display: swap`. Revisit in Phase 4 if Lighthouse flags Arabic LCP.

`unicode-range` on the Arabic faces was dropped — `next/font/local`'s
`declarations` option rejected the value. Latin never falls into Plex Arabic
anyway, because Instrument Sans is first in `--font-sans` and covers the range.

### Language switch reads the query at click time

`useSearchParams()` opts the whole page out of static rendering unless it is
wrapped in Suspense. The switcher only needs the query when you click it, so it
reads `window.location.search` in the handler instead. Every page stays SSG.

### `ui` keys added to `content/site.*.json`

Interface chrome (menu labels, filter labels, case-study section headings, 404
copy, form states) is not marketing copy but it is still copy, and `CLAUDE.md`
says copy lives in `content/`. Added as a `ui` object in both locale files,
validated by an explicit Zod schema so a missing key fails the build.

### Analytics

Vercel Web Analytics, called through one `track()` function in `src/lib/contact.ts`
that also pushes to `dataLayer` if a tag manager is present. Swapping to Plausible
means changing that one function. No cookie banner is required for either.

### No smooth-scroll library

`docs/05-motion.md` allows Lenis. Skipped: native scroll already feels right,
scroll-linked effects use `useScroll`, and it saves ~10KB plus a class of
touch/reduced-motion bugs.

### Dependencies beyond `docs/07-tech.md`

| Package | Why |
| --- | --- |
| `qrcode` | The contact page needs a build-time QR for the `wa.me` link (`docs/04-pages.md`). Generated to an inline SVG string on the server; nothing ships to the client. |
| `@playwright/test` | Dev-only, for the screenshot script. |

### Constellation empty cells are outlined by default

`starters/constellation.ts` returns only the lit cells. Rendering the other cells
as hairline rhombi at 28% opacity reads as a lattice rather than a random
scatter, and matches the case-study render. `quiet` hides them where the mark
should stand alone.

---

## Phase 2 — Home page

### The fluid type scale was inert until the cascade layers were fixed

`tokens.css` ships fixed desktop type sizes (`display-xl: 96px`) and was imported
unlayered. **Unlayered rules beat layered ones regardless of specificity**, so
every `clamp()` in `globals.css` — which lives in `@layer components` — was being
ignored, and the hero rendered at 96px on a 390px phone. Fixed by declaring
`@layer theme, base, tokens, components, utilities;` at the top of `globals.css`
and importing tokens with `layer(tokens)`.

Worth knowing if tokens are ever re-copied from `design/tokens/`: the import
must keep `layer(tokens)`.

### The hero band is a flex column, not a capped box

The spec asks for `min-height: 100svh` capped at 960px. At 1440 the headline is
four lines in a six-column measure, so the content exceeds 960px and a `max-height`
simply clipped it under the closing trace. The band is now
`flex min-h-[100svh] flex-col`, the content takes `flex-1`, and the trace sits in
normal flow at the foot — it can never collide, whatever the copy length.

### Mobile hero order

`docs/03-home-page.md` asks for text → product stack → CTAs *and* for the
WhatsApp CTA to be visible without scrolling at 390×844. Both hold, but only by
moving the `lead` paragraph below the CTAs on mobile and keeping the stack at
240px. One DOM serves both layouts: the text block is `display: contents` on
mobile so its children become flex items that `order-*` can rearrange, and
becomes the left column of the 12-column grid from `lg`.
`scripts/fold-check.mjs` asserts the CTA stays above the fold.

### The nuqta full stop is glued to the last word

`.at-stop` is an `inline-block`, which is a valid line-break opportunity, so a
headline ending in one could drop the nuqta onto a line of its own. `StopText`
wraps the final word and the stop in a `whitespace-nowrap` span and strips the
terminal period from the content. Every display heading uses it.

### `useTransform` input ranges are clamped to [0,1]

Motion hands a `useTransform` range straight to WAAPI as keyframe offsets. The
work gallery's per-card ranges (`at ± span`) fell outside `[0,1]` for the first
and last cards and threw `Offsets must be monotonically non-decreasing` on every
page load. `cardRange()` now clamps. Same class of bug: a `times` array must
match the keyframe count on *every* animated property — `rotate: 45` alongside
`scale: [a,b,c]` and `times: [0,.55,1]` is invalid; it must be `rotate: [45,45,45]`.

`scripts/console-check.mjs` fails the review if either locale logs anything.

### Bento layout is an explicit tiling, not a rule

Nine services over four columns with one 2×2 anchor, four 2×1 and four 1×1 tiles
fills the grid exactly with no ragged last row. Driven by a `SPANS` array indexed
by position in `services.json`; anything past nine falls back to 1×1.

### Work gallery has three modes, not two

- **Pinned** (≥1024px, motion allowed): sticky viewport, horizontal track driven
  by vertical scroll, two-column cards.
- **Carousel** (<1024px): scroll-snap, single-column cards.
- **Vertical list** (`prefers-reduced-motion`, any width): a plain two-column
  grid, per `docs/05-motion.md`.

The middle mode used to serve reduced motion too, which squeezed the two-column
card into 540px and wrecked the headline.

Project covers are exactly 16:10 and are rendered in a 16:10 box, so no device
mockup is ever cropped; the card is sized around the cover rather than the
reverse.

### Service illustrations are not mirrored in RTL

They are abstract UI, and `docs/07-tech.md` says not to mirror media. A browser
frame with its controls flipped reads as a bug, not as localisation.

### Screenshot script scrolls in 320px steps

0.75-viewport jumps outran the IntersectionObserver and captured whole sections
mid-reveal, which looked like a rendering bug and was not one.

---

## Phase 3 — Other pages

### The localized 404 needs a catch-all route

`app/[locale]/(site)/not-found.tsx` only renders when something inside that
segment calls `notFound()`. An unmatched path like `/en/nope` matches no route
at all, so Next fell back to its own bare 404 — no nav, no footer, no WhatsApp
route out. `app/[locale]/(site)/[...rest]/page.tsx` exists solely to call
`notFound()`, which puts the visitor on ATHR's 404 inside the full shell.

### `/work` is server-rendered, everything else is static

The filters are reflected in the URL query (`?service=…&sector=…`) so a filtered
view can be shared, which means reading `searchParams` on the server. The
alternative — `useSearchParams()` on the client — needs a Suspense boundary, and
that would keep the project cards out of the prerendered HTML, which is worse
for SEO than one cheap server render. Every other route is SSG.

### The contact page has no contact band

`docs/04-pages.md` says every page ends with the contact band. On `/contact`
that would be the same three cards twice on one screen, so it is left off. The
page itself is the contact band, and it still carries `data-conversion-zone`
so the floating button gets out of the way.

### Case-study results size their own columns

Three results in a four-column grid left an empty quarter under a full-width
rule. The column count now follows the number of results.

### Contact form: WhatsApp is the fallback, and it carries the draft

With no `SUPABASE_*` or `RESEND_*` configured — and after any delivery failure —
the submit button becomes "Send on WhatsApp" and opens WhatsApp with every field
already typed folded into the message. The form never silently fails.

The draft is mirrored into state on change rather than read from the form
element at render time, so the href is a pure function of state.

Protection is a honeypot field (hidden from people and from assistive tech; a
filled one returns a fake success and drops the lead) plus an in-memory
per-IP limit of 5 submissions per 10 minutes. That is per-instance, which is
enough against a script — swap in Upstash Redis if the site ever needs more.

### The QR code is generated at build time

`qrcode` runs on the server and the SVG is inlined into the page, so the
contact page ships no QR library to the browser.

### Team photos are constellations until real ones exist

Each person's seeded constellation stands in for their portrait, marked with a
`TODO` in `about/page.tsx` and listed in the placeholder report.

---

## Phase 4 — Polish & ship

Performance was the whole of this phase. The short version: **almost all of the
animation moved from JavaScript to CSS**, which took the home page from 220KB
to 170KB of gzipped first-load JS and mobile Lighthouse from 88 to 96.

Everything below was measured, not assumed. `npm run lighthouse -- en,ar 3 mobile`
reports the median of three runs, because a single run on a busy machine varies
by ±5 points.

### Anything that starts hidden delays LCP

This was the single biggest finding, and it cost several attempts.

`motion` serialises its `initial` state into the server HTML, so a hero built
from `<motion.p initial={{opacity: 0}}>` is **invisible in the delivered HTML**
and stays that way until hydration. The browser will not count an element it
cannot see, so LCP waited for JavaScript: **3157ms of render delay, 87% of LCP**,
on a page whose First Contentful Paint was 923ms.

Converting the hero to CSS keyframes helped but did not fix it — a masked line
reveal hides the text just as effectively, and its transform stalled behind
hydration because a clipping ancestor kept it off the compositor.

So the hero's copy now carries **no entrance animation at all**. It paints on
the first frame. The signature entrance moved to elements that can never be the
LCP candidate: the nuqta stamps in, the product stack assembles back to front,
and the trace draws across the foot of the band.

This is a deliberate departure from the line reveal in `docs/05-motion.md`, for
the hero only. Below the fold, display headings still reveal on scroll.

### `NO_LCP` — the inner pages painted nothing at all

The same class of bug as the hero, found late and worth calling out separately.

Every inner page opened with a `PageHero` whose eyebrow, headline and lead were
all `<Reveal>` wrappers. Those start at `opacity: 0`, so the **entire first
screenful was invisible in the delivered HTML** and Lighthouse reported
`LanternError: NO_LCP` — it could not find a single element that had painted.
Those pages scored 0 for performance.

The rule now: **a page hero never animates in.** `PageHero`, the About hero, the
Contact hero and the legal title block all render plainly. Below the fold,
reveals stay.

`/about` went from unmeasurable to 96, `/services` to 97, `/contact` to 97 and
`/privacy` to 99.

### Almost all animation is CSS now

`components/motion/RevealMount` is one IntersectionObserver for the whole page.
It flips `data-reveal-in`; CSS does the rest. Sections that were client
components purely to fade in — the trust strip, services bento, why grid,
industries, contact band, service rows, page heroes — are **server components**
again.

Scroll-linked effects use `src/lib/scroll.ts` (about sixty lines): read on
scroll, rAF-throttled, write one custom property, let CSS transform. That covers
the product stack's parallax and fan-out, the pinned gallery's translateX and
the process trace's scaleY.

The nine service illustrations were ~70 motion components hydrating on the home
page. They are now plain SVG with two custom properties each: `--a` for the
first play and `--ar` for the hover replay, because swapping `animation-name` is
what restarts an animation in CSS.

The animation library now loads only on `/work` and the case study, where the
filter layout animation and the lightbox genuinely need it.

**Measured first-load JS, gzipped:**

| Route | Before | After |
| --- | --- | --- |
| `/ar`, `/en` | 220KB | **170KB** |
| `/about`, `/contact` | 220KB | **158KB** |
| `/work`, case study | 220KB | 213KB |

The budget in `docs/07-tech.md` is 180KB for the home page.

### Two optimisations that measured worse and were reverted

Both are recorded because the instinct to re-apply them is strong.

**`experimental.inlineCss`.** Inlining the stylesheet removes a render-blocking
request, but the stylesheet is big enough that it added ~180KB to the document
and pushed FCP from 923ms to 1346ms. Median performance dropped from 92 to 88.

**Preloading the Arabic fonts.** `/ar` is the default locale and its LCP element
is Arabic body text, so preloading Plex Arabic looked obvious. It made both
locales worse — mobile LCP went 2.84s → 3.37s on `/en` and 3.05s → 3.38s on
`/ar` — because 86KB of fonts compete with the HTML, CSS and JS on a throttled
connection. `font-display: swap` wins.

The Arabic 500 and 700 faces were dropped; nothing used them.

### Measured results

Median of three runs, production build, against `next start`:

Mobile, as `perf / a11y / best practices / SEO`:

| Route | `/en` | `/ar` |
| --- | --- | --- |
| Home | 96 / 100 / 100 / 100 | 95 / 100 / 100 / 100 |
| Services | 97 / 100 / 100 / 100 | — |
| Work | 95 / 100 / 100 / 100 | 93 / 100 / 100 / 100 |
| About | 96 / 100 / 100 / 100 | 97 / 100 / 100 / 100 |
| Contact | 97 / 100 / 100 / 100 | — |
| Privacy | 99 / 100 / 100 / 100 | — |

Desktop is **100 / 100 / 100 / 100** on both locales, LCP ~650ms, TBT 0ms.

Home page mobile: CLS 0, TBT 32–36ms, FCP ~930ms, Speed Index ~930ms.

`/ar/work` sits at 93 — it is the heaviest route (the filter layout animation
and the lightbox still use the animation library) with Arabic text waiting on a
font that is deliberately not preloaded. On Vercel's CDN, with Brotli and no
competing local processes, every route should sit higher; the numbers to trust
after deploying are the field data, not this local simulation.

### Accessibility findings that only appeared once content was visible

Moving reveals out of `opacity: 0` exposed three real issues that had been
hidden from the audit: insufficient contrast on a link, nav and footer targets
under the 24×24 minimum, and the theme toggle's `aria-label` not containing its
visible text (WCAG 2.5.3). All three are fixed; the toggle now takes its
accessible name from the visible word with the rest of the sentence after it.

A `<noscript>` rule reveals anything still at `opacity: 0`, so the site is
readable with JavaScript off.

### OG images: two things `next/og` cannot do

**It cannot read WOFF2 or variable fonts.** The brand ships Instrument Sans as a
variable WOFF2. `npm run og:fonts` decompresses the three faces the share images
need and instances Instrument Sans to a static weight 600. The output is
committed to `assets/og-fonts/` — outside `public/`, so it is never served to a
browser — which means deploys never need Python. The instancing step needs
Python and fontTools; the decompression does not.

**It has no bidi engine.** `direction: rtl` is a no-op in satori and Arabic words
lay out left to right, so a sentence reads backwards. The Arabic share images
reverse the word order to compensate. That is safe for runs of Arabic; a string
mixing Arabic with a Latin phrase of more than one word would place that
phrase's words backwards. Worth checking when real Arabic project copy lands.

Also: per-project images are a route handler at `/og/work/[slug]`
(`src/app/og/work/[slug]/route.tsx`), not an `opengraph-image` file. The file
convention under `[locale]` produced `/en/work/…/opengraph-image-<hash>` URLs,
which only resolved through a redirect — not what a share preview should rely
on. The proxy matcher skips `/og/`.

### The localized 404 needs a catch-all

`not-found.tsx` only renders when something inside its segment calls
`notFound()`. An unmatched path matched no route at all, so Next fell back to
its own bare 404 — no nav, no footer, no WhatsApp. `[...rest]/page.tsx` exists
only to call `notFound()`.

### Dependencies added in this phase

| Package | Why | Scope |
| --- | --- | --- |
| `server-only` | Keeps the lead backends out of any client bundle | dependency |
| `wawoff2` | WOFF2 → TTF for the OG images | dev |
| `lighthouse`, `chrome-launcher` | `npm run lighthouse` | dev |

`fontTools` (Python) is needed only to regenerate `assets/og-fonts/`.

---

## Trust, portfolio and homepage update

### The home page leads with proof

New order: hero → client logos → selected work → what we build → platforms →
client work → process → contact band. `WhyAthr` and `Industries` came off the
home page (the components are kept). Both explained ATHR; the brief for this
update was to show evidence instead of explaining.

### The placeholder stats are gone

The strip under the hero showed "40+ projects shipped", "1 h average reply" and
similar — all marked PLACEHOLDER. Invented numbers under a "trusted by" heading
undo the trust the logos build, so `trust.stats` was removed from the content
and the schema instead of being left for launch.

### Client logos are masks, and every logo links to its case study

The originals come from each client's live site, in every format. `scripts/make-client-logos.mjs`
reduces each to an alpha mask that the strip paints with `--ink-muted`: one colour, both
themes, no brand hex in a component. `content/trust.json` ties each logo to a project and
the name is read from that project, so a logo can't appear without real work behind it.
Dr. Yussif and Al Nokhba have no logo asset, so they aren't in the strip.

### Platforms: six, and only ones the work runs on

WhatsApp (the CRM), Google, Salla (Albadar Oud and Abu Mayar run on it), WordPress
(dryussif.id, fateenksa.com), Hostinger and Vercel (Future Earth, Retal, ELITE GPT).
Google and Hostinger are included because the owner named them. The marks are
Simple Icons (CC0), not a new dependency: six SVG files.

### Fateen is shown as one client with four projects

The main site, plus the landing pages for its web development, real estate and ads
lines. They share `"group": "fateen"` and the home page shows them together with the
Fateen mark. One returning client is stronger proof than four unrelated tiles.
Fateen's own campaign figures on the real estate page are Fateen's results. They
are never shown as ATHR results.

### Project priority and honesty labels

Featured, in order: Future Earth, WhatsApp CRM, Al Nokhba, Dr. Yussif. Retal Residence
is no longer featured or spotlighted. It's still listed under "More client work" and on /work.
WhatsApp CRM is labelled **in-house product**. Its screens come from the kit that renders
the app from its own source, with a demo tenant, and the case study says so.
The eye clinic system is now credited to **Al Nokhba** as client work, on the owner's word.
Its cover stays a brand diagram until the clinic's screens arrive.

### Round two: the logo strip, the case-study cover and the theme button

- **Logo strip without lines.** The bordered grid read as a table. It's now a centred
  label over one row spread across the measure. Below 1024px it's the page's one allowed
  marquee, which stops under reduced motion. Each logo carries an optical `scale` in
  `content/trust.json`, so thin wordmarks and dense badges carry the same weight.
- **Case-study cover in the measure.** The cover ran at 100vw with ±40px parallax
  overscan and a 2:1 crop, so a 1600px image was upscaled and cropped on wide screens.
  It now sits in the 1280px container at its exact 16:10, with the cut, across the seam
  of the graphite band, and is served at quality 90 (`images.qualities: [75, 90]`).
  All live-site and brand covers are now exported at 2400×1500.
- **Gallery at full measure.** It moved out of the text column into its own band:
  borderless images, one wide then a pair.
- **WhatsApp CRM uses its marketing renders.** The cover is `behance-cover` (product
  name over desktop and phones); the gallery is the device showcases and the platform
  overview. Renders built around headline metrics ("68% handled by AI" and similar)
  were left out. That data is demo data and would read as a claim.
- **Theme button in the nav.** An icon button (moon on paper, sun on carbon) next to
  the call button, on every breakpoint. Both glyphs render and `dark:` picks one, so it
  never flips after hydration.
- **Brand fonts were not loading anywhere.** next/font set `--font-latin` / `--font-ar` /
  `--font-code` on `<body>`, but the stacks built from them (`--font-sans` and the rest)
  are declared on `:root`, where those variables don't exist, so every stack was
  invalid. English fell back to the system sans and Arabic to Times New Roman.
  The font-variable classes now sit on `<html>`.

### Round three: capabilities, platforms, client rows

- **Capabilities on one line.** Twelve items can't fit one row at a readable size, so
  they drift in a slow marquee that pauses on hover, as `docs/03-home-page.md` allows
  ("one row of chips in a slow marquee, or simply wrapped"). Under reduced motion the
  marquee is replaced by the wrapped, still list.
- **Platforms in colour, no grid.** Large marks in each brand's own colour: the Google
  mark is its four-colour G, and Vercel follows the ink so it flips with the theme.
  Salla, WordPress and Hostinger get a lighter tint on carbon where the brand colour
  would disappear. Each mark is named with what the platform is ("E-commerce stores",
  "Hosting & domains"), with no card backgrounds, per the no-icon-card rule. Colours
  live in `content/trust.json` as platform data, not in components.
- **Client rows carry a thumbnail** of each project's cover.

### Round four: four more clients, categories, Shopify

- **Four new client projects** from their live sites: Bayan (gold bullion factory, company
  website), Fancy Stays (Dubai holiday homes, booking website), Aatak United (Jeddah
  residential project, landing page) and Basmah Jomah (book launch, landing page).
  Covers are captured with `scripts/capture-covers.mjs`, and logos go through
  `scripts/make-client-logos.mjs`, which gained a `light` mode for a light mark on a dark tile.
  Only facts on the sites themselves are used. Stacks are left empty where they aren't known.
- **Projects carry a `category`** (company website, online store, booking website,
  landing page…). "More client work" on the home page groups by it: a label column and
  small thumbnail tiles, with no lines. Business owners look for work like theirs by type,
  not by client name.
- **The logo strip is a marquee at every width again.** Eleven logos don't fit one quiet
  row. It's the spec's one allowed loop: slow, paused on hover, and replaced by a wrapped,
  still row under reduced motion.
- **Shopify added** at the owner's request. **Vercel** is shown as its circular badge (the
  triangle in a disc), which reads as the Vercel mark; the bare triangle didn't.
- **Covers change under a new filename.** The image optimiser and browsers cache by URL,
  so the WhatsApp CRM cover kept showing the old inbox screen after the file was swapped.
  It now lives at `whatsapp-crm-cover.jpg`. Replace a cover under a new name, not in place.
- **Fateen's main-site cover is a brand shot.** `capture-covers.mjs` gained `hide` (remove)
  and `conceal` (invisible, space kept) selectors. The site's navbar, floating buttons and
  hero title, tagline and buttons are left out, so `fateen-mark.jpg` shows the logo alone.

### Round five: colour logos and counts

- **Client logos in their own colours.** `make-client-logos.mjs` now splits each logo
  into a colour layer (saturated pixels) and an ink mask (neutral pixels), sharing one box.
  The page paints the ink with `--ink` and lays the colour on top, so Fateen's dark
  lettering or Car Test's white "CAR" follows the theme while the brand colours stay.
  Badges with their own background (Abu Mayar) are kept whole.
- **The counts under the logos are the owner's figures** (20+ projects, 10+ businesses,
  7+ industries, 5+ years), kept in `site.*.json → trust.stats`.

### The WhatsApp brief

- **A form that writes the WhatsApp message.** The contact band at the foot of every
  page now has a brief. The visitor picks one or more services as chips (the same
  plain-language list as "What we build", plus "Not sure yet"), adds a name and
  optionally a business name and a line of detail, and "Send on WhatsApp" opens
  WhatsApp with the message already written, plus the page it came from. No backend
  and nothing stored. The message templates live in `site.*.json → brief`, and the
  service list is joined with `Intl.ListFormat`, so it reads "A, B and C" / «أ وب وج».
  The `/contact` page keeps its full form.
- **Status colours inside dark bands.** `band-carbon` and `band-graphite` now also
  redeclare `--danger`, `--success` and `--warning` with the dark-theme values. Otherwise
  a form error in the band used the light-theme red on carbon and failed contrast.
- **The breathing nuqta** (`BreathingNuqtas`, on the services page header): the three
  dots of ث from the logo, with the upper vermilion nuqta fading out and back, then a
  quick electric flicker, and a soft glow in step. It's the site's second loop, next to
  the logo marquee, and the owner asked for it. It animates opacity only and is still
  under reduced motion.
- **The hero mark**: the same breathing nuqtas, small, in the hero's upper trailing corner
  (top-left in Arabic, top-right in English), replacing the constellation the lattice
  used to light there. It breathes and does nothing else. A pointer-following version
  was tried and dropped at the owner's request.

### One tap from a service to a conversation

- **The hero's second button is "Order your service"** (اطلب خدمتك). It jumps to the
  WhatsApp brief in the contact band (`#order`), where the visitor picks services and
  sends a ready message. A row of ready-made service choices in the hero was tried and
  removed at the owner's request.
- **Each service tile has "Request on WhatsApp"**, prefilled with that service. The tile
  still opens its service page through a stretched link on the title; the button sits
  above it.
- Both are outlined (`WhatsAppRequest`), so the vermilion stays with the one primary
  action. Clicks are tracked as `service_request` with the service name.
- **The hero follows light and dark.** Phase 1 kept it carbon in both themes; at the
  owner's request it now uses the page theme (`bg-surface`). The nav no longer forces
  carbon tokens while over it. The lattice draws in `--ink` heating to `--vermilion`,
  read from the tokens and redrawn when `data-theme` changes, with slightly stronger
  resting dots on paper. The contact band stays carbon.
- **Light-mode hero is clean paper**: no lattice at all, and no animation loop. Randomly
  lit ث patterns were tried and removed at the owner's request. Dark mode keeps the grid
  and pointer trail.
- **Service illustrations are always live** (`IlloLoop`, home services section): each
  tile's illustration rebuilds every ~5s while on screen, staggered across the tiles. It
  reuses the hover-replay twins, so there's no library and no re-render. It pauses off
  screen and in a hidden tab, and does nothing under reduced motion. A further loop,
  at the owner's request.

---

## Direction change — TRACE, for US businesses

The owner renamed the studio **TRACE**, retargeted it at US clients and asked to
keep the identity exactly as it is. The full brief is `docs/00-direction.md`;
these are the choices made inside it.

### Decided with the owner

- **English only.** `/ar` and the language switch are gone. The `[locale]`
  segment and next-intl stay, with `locales: ['en']` and `localePrefix: 'never'`,
  so URLs are `/work`, not `/en/work`, and a second language can return without
  restructuring. Old `/en/…` links redirect.
- **Book a call first, email second.** WhatsApp and phone remain, secondary.
- **Client work anonymised, not deleted.** Every delivered client was Saudi or
  Gulf. Deleting them would have left the Work page with three in-house products
  and six concepts; anonymising keeps the proof of delivery while removing the
  names, logos, countries, live links and site screenshots.
- **"USA · Cairo"** — no US city is claimed.

### The wordmark

Built the same way as ATHR's: Instrument Sans at 600, outlined, +36 tracking plus
the font's own kerning (T–R −8, A–C −46). The nuqta cluster keeps its size, gap
and height above the cap line, and is **centred on the apex of the A** — the brand
book already reads the symbol as "the apex of the A", and the A is the middle of
the word. The symbol, favicons and app icons are unchanged.

### The trust strip without logos

With no client logos to show, the marquee under the hero now runs the written
commitments (NDA, code ownership, fixed price, two-week cadence, US hours, stop
any time). For a US buyer weighing an offshore studio these answer the real
objections better than unfamiliar logos would. The counts stay.

### Why TRACE, and no testimonial

`WhyAthr` existed but was never mounted. It is now `WhyTrace`, on the home page
after Process, with six commitments a contract can hold. Its placeholder
testimonial was removed rather than shown — an invented quote on a site built to
earn trust is the one thing that could undo it.

### Product screens, covers and share images are generated

The ATHR screens carried the old logo, SAR, Riyadh routes and Arabic. They are
now rendered from `design/reference/pages/*.html` (edited to US demo data and
the TRACE logo) by `scripts/render-ui.mjs`; concept covers by
`scripts/make-concept-covers.mjs`; client diagram covers by
`scripts/make-brand-covers.mjs`, each with the project's own constellation; share
images by `scripts/make-og.mjs`. Nothing is retouched by hand.

### The Arabic webfont is no longer loaded

Nothing on the site renders Arabic. IBM Plex Sans Arabic stays in `public/fonts/`
for brand material. The RTL rules in `globals.css` are dormant, not deleted —
they cost nothing and keep a second language possible.

### Proxy matcher fixed

The matcher was `'/((?!api|_next|_vercel|.*\..*).*)'` in a plain JS string, where
`\.` is just `.` — so the lookahead excluded every path but `/`. It never showed
while every route carried `/ar` or `/en`; with unprefixed URLs nothing but the
home page resolved. It is now `\.`.

### Removed

`qrcode` (the WhatsApp QR on the contact page), the client-logo pipeline
(`assets/clients-src/`, `public/clients/`, `make-client-logos.mjs`), the live-site
cover capture (`capture-covers.mjs`) and every client screenshot, and the Salla
platform mark.

### Named clients and showcase slides (revision)

The owner chose five clients to show by name, with their logos: Future Earth
Energy, Fateen (all four projects), Car Test, Fancy Stays and Retal Residence.
The other client projects are removed. The client-logo strip is back above the
written-commitments marquee, and case studies show the client's logo under
"Their mark".

The owner asked for visuals that look like real, working products — the WhatsApp
CRM renders as the bar — instead of plain cards. Each project now has 2–4
showcase slides: genuine captures of the live site (`scripts/capture-sites.mjs`)
set in browser and phone frames on the brand grounds
(`scripts/make-showcases.mjs`). Nothing inside a frame is mocked. Fateen, Car
Test and ELITE GPT are Arabic-only sites, so their screens are Arabic — that is
the real work. Future Earth is captured in English (`/en`). Car Test's mobile
view could not be captured (the site timed out), so it has desktop slides only.

LamaBooking's client app was never published (the repo's `client` folder is an
empty submodule pointer), so there is no real screen to show. Its slides show the
real backend instead — the Hotel model, every route with its guard, the
availability update and the admin check, and the architecture — taken verbatim
from the repository (`assets/captures/lamabooking/`).

The diagram covers (`make-brand-covers.mjs`) are gone with the anonymised work.

### Home page in English only; Car Test as a logo; no horizontal track (revision)

- **Nothing Arabic on the home page.** Future Earth is recaptured from its English
  site, fe-ksa.com/en, with its Arabic language switch hidden in the capture. The
  "One client. Four projects." section (Fateen, whose sites are Arabic-only) is
  off the home page; Fateen's projects stay on /work. Home cards show the sector,
  not the country, and capability chips say "Bilingual", not "EN / AR".
- **Car Test is a logo only.** Its project is removed; the logo stays in the
  strip without a link (`trust.json` clients may carry a `name` instead of a
  `project`).
- **The stats panel is inverse** — carbon on paper, paper on carbon — so it
  stands apart from the page in both themes.
- **Selected work no longer scrolls sideways.** The pinned horizontal track and
  the mobile carousel are replaced by a vertical stack of large case cards (cover
  beside the story on desktop), each rising in once. The component is now a
  server component.

## /bail-bonds landing page

- **The demo products look real, in their own colours.** The fictional agency's
  site (new and 2011 versions) and the maps app keep their own palettes and
  type in both themes, like real products do. The values live in scoped classes
  in `globals.css` (`.mock-ironwood`, `.mock-old`, `.mock-gmaps`), so the
  components still read variables. TRACE tokens stay in charge of everything
  around the mocks.
- **Photos only inside the client mock.** The no-stock-photo rule is about
  TRACE's own pages. The Ironwood site uses a courthouse, an agent portrait and
  a gavel (from the bail-bonds reference project), because a real agency site
  would. They never appear outside a mock.
- **The before/after handle sweeps by itself** while on screen and untouched,
  every few seconds, so visitors who never drag still see the change. The first
  touch, click or key press stops it; reduced motion never starts it. This is
  the owner's request and the one exception to "animate once" on the page.
- **No third-party logos in the maps screen.** It follows the app's layout and
  colours; the map is drawn in SVG, not a tile.

## Website assistant

- **Gemini over REST, no SDK.** The owner supplied a Gemini key. Calling the
  REST endpoint from one route handler (`src/app/api/chat/route.ts`) adds no
  dependency and nothing to the browser bundle.
- **It knows only what the site says.** The system prompt is built from
  `content/*.json`; PLACEHOLDER answers are filtered out, and the rules forbid
  prices, ranges, deadlines and anything not in the content. Concepts must be
  called concepts. Every conversation is steered to the free call first,
  email second — WhatsApp and phone only if asked.
- **Action tags instead of tool calls.** The model ends a reply with
  `[[book]]`, `[[project:slug]]` and similar; the panel draws them as cards,
  and unknown slugs are ignored. Simpler to stream than function calling, and
  the model can't invent a link — slugs resolve against the real catalogue.
- **Lazy panel.** Only the launcher ships with the page; the panel (~12KB gz)
  loads on first hover, focus or click.
- **Placement.** The launcher takes the bottom corner; the floating Book-a-call
  button moved up above it (`bottom-24`) and stays the vermilion action. On
  mobile the launcher rides above the Book + Email bar.
- **Failure ends at the call.** Busy models fall through to the next; an answer
  cut off mid-stream ends in `[[interrupted]]`; every error shows the booking
  card. Rate limit: 30 messages per IP per 10 minutes, in memory.
- **Speed over the biggest model (2026-10-12).** Replies took 11–45s:
  `gemini-3.8-flash` was overloaded and the route waited on it with no limit.
  Now `gemini-3.5-flash-lite` (minimal thinking, ~1s to the first word) leads,
  and any model but the last that hasn't started answering in 5s is skipped.
- **The conversation lives in sessionStorage** — a reload keeps it, a new visit
  starts clean, and nothing is stored on our side unless the visitor sends
  the lead form.

## Bail bonds: TRACE Bail product and the Ironwood website concept (2026-10-08)

- **TRACE Bail** (`trace-bail`, in-house product, *in development*) is the bail agency portal and agent app already drawn in `saas-dashboard.html` / `mobile-app.html`. It is shown with the fictional Ironwood agency and carries no results — no agency uses it yet.
- **Ironwood Bail Bonds** (`ironwood-bail-bonds`, concept) is a complete, working website at `public/demos/ironwood-bail-bonds/index.html`, linked from its project page as "Open the working demo" (new `links.demo`). The demo shows a concept notice at the top; the captures hide it because the portfolio labels the project as a concept. Its stats describe the design (one tap to call, two languages, 24/7), not invented outcomes.
- Photos in the demo are from Wikimedia Commons, public domain or CC BY — sources, authors and licences in `public/images/bail/site/CREDITS.json`. CC BY requires attribution if the demo is published; keep the credits file with it.
- The other concepts (Ridgeline, Clearwater, Harbor & Main) had started showing the bail screens, because they shared the product PNGs. They now use their own freight screens (`freight-dashboard.html`, `freight-mobile.html`, restored from c741e24) with a US name (Megan) in place of Sara. `render-ui.mjs` renders both sets.
- Pipeline: `npm run dev` → `node scripts/capture-sites.mjs ironwood` → `node scripts/make-showcases.mjs ironwood`; `node scripts/render-ui.mjs` → `node scripts/make-concept-covers.mjs` for the product and concept covers.

## Technical SEO and the Trace Studio entity (2026-10-08)

- **Name.** The written company name is **Trace Studio** (titles, `og:site_name`, footer ©, About copy, manifest, JSON-LD); `alternateName` is "Trace". The logo stays the TRACE wordmark. Several unrelated companies use "TRACE Studio", so the name is always paired with the category — *Digital Products, Websites & Software* — in the home title, the hero h1 and the structured data.
- **Home h1.** The hero eyebrow ("Trace Studio ◆ Digital products, websites & software") is the `<h1>`; the display line "Every business leaves a mark." is a `<p>` with the same classes. Nothing moved or changed size, and nothing is hidden.
- **One origin, not an env var.** `SITE_URL` is fixed to `https://trace-studio.tech` in `src/lib/site.ts`. Before, an unset `NEXT_PUBLIC_SITE_URL` silently produced `trace.studio` canonicals. Preview builds point at production, which is correct; Vercel already sends `noindex` on preview URLs.
- **Canonical per page, not in the layout.** The root layout sets defaults only (title, description, site name, icons). Each page sets its own canonical and `og:url`, so the 404 and the styleguide no longer claim to be the home page.
- **Structured data.** One `@graph` on the home page: `WebSite` + `Organization`, linked by `@id`. Project, breadcrumb and bail-bonds markup refer to the Organization by `@id`. Dropped `ProfessionalService` (a LocalBusiness type that expects an address) and the placeholder phone number. `sameAs` comes from `content/contact.json → social` — verified profiles only.
- **Indexing.** Sample projects (`placeholder: true`) are `noindex, follow` and left out of the sitemap; they stay on /work, labelled. robots.txt blocks only `/api/` — the styleguide's `noindex` has to be fetchable to work. The sitemap has no `lastmod`: a build timestamp on every URL is noise. `/en/*` → `/*` is now a 308.
- **Tests.** `tests/seo.spec.ts` uses `@playwright/test`, already a dev dependency — no new framework. It runs against a production build with JavaScript off, i.e. what a crawler sees.
- **One corner row, no teaser bubble.** Desktop floats a single row: [Book a call] [TRACE AI launcher]. The teaser bubble and the separately positioned Book button stacked three objects in the corner and still didn't read as an AI chat. The launcher now looks like a chat field — "TRACE AI · online", an example question, a send key — and runs through `chat.launcherPrompts` once per session (never under reduced motion). Phones show an "Ask AI" chip above the Book + Email bar.

## No WhatsApp (2026-10-08)

The owner removed WhatsApp as a contact channel. The number was still a placeholder, and Google had started showing the site's placeholder contact details in search results. Gone: the WhatsApp half of the call row (now `CallRow`, phone only), the footer link, the "Or send it on WhatsApp" route in the project brief, `whatsappHref`/`WhatsAppButton`, the `whatsapp`/`whatsappMessage` contact fields and their copy, and the icon glyph. The assistant is told there is no WhatsApp. WhatsApp still appears where it describes work — the WhatsApp CRM product, client sites with WhatsApp buttons, and WhatsApp as a platform we integrate.

## The home page speaks to bail agencies, as TRACE (2026-10-13)

The owner: about 90% of clients are bail bond agencies and they are not tech people. The home page now speaks to one reader, an agency owner, without losing TRACE's identity.

- **Order — a professional first visit.** Hero (who TRACE is) → what every client gets in writing → **Services** (what we build) → **AI assistant** (the service everyone asks about: six plain points, the working bail-agency demo answering a question and texting the lead to the agent, "Try our assistant now" — opens the site's own TRACE AI chat with a first question — and book a call; on phones the points fold and the agent's phone is left off) → **Case study: Ellison & Reyes** (proof, and the bail specialty in action: the site and phone, the live-site button, four facts, then "What it does for the agency") → **Our products** (TRACE Bail, TRACE Sign) → **How we work** → **Why TRACE** → **Questions** → contact band. The bail-only story (the 2 a.m. search, before → after) lives on /bail-bonds — straight after the hero it read as a non sequitur (owner). Section titles carry no eyebrow and start at the leading edge. Nav and footer unchanged.
- **Our products.** TRACE Bail (carbon) and TRACE Sign (paper) as two cards side by side, each with its screens, a TRACE wordmark + name lockup, tagline, features as icon chips and the way in; then "Also built by TRACE" (WhatsApp CRM). On phones each card is the quick version — screens, lockup, tagline, buttons — and "See all features" opens the description and features (`MoreOnMobile`). The "In development" label was removed from the home page at the owner's request; portfolio.json still marks TRACE Bail in development. TRACE Sign has no screens yet, so its interface is drawn in code (`components/products/SignMock.tsx`) in TRACE tokens, marked "Sample data"; its signature writes itself once (`.at-wipe`). Features are the owner's description; no customers, counts or results are claimed.
- **No section much longer than a screen and a half** (owner: don't make sections too long to scroll). Services is an even three-across grid of compact tiles (a swipe row on phones) instead of the 2×2-anchor bento; the process steps sit tighter with smaller drawings; the case study head is smaller.
- **Dropped:** the tall "What it does" chapters with markers (owner: too tall, the markers didn't read).
- **Ellison & Reyes is shown as an in-house product, not a client.** The website, forms and CRM are real, working software, so it is a full case study with no "concept" badge. The agency name is a demo's, and one line says so ("Demo agency · every page works"; the case study says it too). Presenting a fictional agency as a real client would be an invented client. The public demo's `config.js` holds no AI key, and never should, because the file is public.
- **Ironwood stays** as a concept (owner's choice), on /bail-bonds and /work.

## Richer case studies (2026-10-13)

Owner: every case should look richer, with more images, and sell harder. Every case page now runs: hero → cover → **what it does for the business** (three cards) → the story (challenge, what we did) → **inside the project** (three or four alternating rows, each a real screen in a browser frame with a drifting phone, a title and a line) → **made for the phone first** (four phone screens on carbon; a swipe row on phones) → **the whole page** (a full-length capture that scrolls through itself on hover or focus — transform only; on touch screens and under reduced motion it scrolls by hand) → gallery → **"Want this for your business?"** → next project. Every image is a genuine capture or a real product render (`scripts/make-case-assets.mjs`); WhatsApp CRM uses its own designed slides, without a browser frame. Captions sell what the work does — no figures that aren't true. The numbered eyebrows on the story ("01 ◆ The challenge") are gone, like everywhere else.


## Home page for bail agency owners (2026-10-13)

Owner: make the home page clear for bail agencies and shorten it. **Order:** hero → night shift → Ellison & Reyes → AI → products → how we work → what every agency gets, in writing → questions → contact band (about 9,100px at 1440, down from about 11,000).
- **Hero headline** is the offer, "Built for bail agencies.", not the brand line. "Every business leaves a mark" stays on the OG and social images and in the style guide.
- **Removed from home:** generic services (they read as "any agency" straight after a bail hero; the Services page and nav still have them), Platforms (Shopify, WordPress and WhatsApp mean nothing to a bail owner, and WhatsApp clashed with the no-WhatsApp decision), and the trust strip, whose figures ("7+ industries") said generalist.
- **One guarantees block.** The trust-strip promises and "Why TRACE" said the same things twice, so they are now one section of six bail-specific commitments. NDA dropped from home; it is still answered in the service pages' FAQ.
- **How we work** shows on home as one row of four (`<Process compact />`); the full trace version stays on /bail-bonds and the service pages.
- **AI section:** a bot illustrated in brand shapes (suit, vermilion tie and eyes, headset, briefcase) with three floating bubbles. The bubbles' facility, booking number and charge are sample values. The hover, wave and blink loop like the nuqta's breathing, and stop under reduced motion. On phones the benefits are 2×2 and the bubbles are hidden.

## /bail-bonds: Ellison & Reyes as the flagship (2026-10-14)

Owner: the page never showed Ellison & Reyes, our strongest bail work.

- **Where:** straight after the 2 a.m. search. The problem comes first, then a working agency that solves it, then the before → after for the owner's own site. The hero's second button now goes to it ("See a working agency site"); the before → after comes right after it as you scroll.
- **What:** a carbon band (`Flagship` + `FlagshipTour`): the live-site button and case study link; a tour of 11 genuine captures (the Wanted poster wall added by the owner), grouped "for families" and "for your office", in a browser with the phone capture over the corner where one exists; five facts about the software (pages, jails mapped, ways to pay, languages, 24/7), not client results; then "Your agency, built to this standard" with Book a call (`landing:bail-bonds-flagship`).
- **Tour behaviour:** visitors did not click the plain list (owner), so each feature is now an outlined button with a chevron, and the tour plays by itself while it is on screen. A bar fills under the active button for 5.2s, then the next screen shows. Hovering pauses it, and the first click, tap or arrow key stops it for good. It never starts under reduced motion, and moving through the phone chips never scrolls the page. ARIA tabs with arrow keys, Home and End. A capture is only fetched once its tab is hovered, focused or chosen, so the section costs one desktop and one phone image up front. Crossfades use opacity only. On phones the tabs become a row of swipeable chips.
- **Honesty:** labelled "Demo agency · every page works", as on the home page. The Ironwood mocks stay labelled as a concept.
- **Page strip under the hero** (owner): all 12 Ellison & Reyes pages slide past as genuine captures, including Wanted, Pay and the staff CRM, and each one opens that page of the live demo. It uses the site's existing marquee, which pauses on hover and focus. Under reduced motion it becomes a still row you can swipe. The thumbnails come from `scripts/make-ellison-pages.mjs`.

## Ellison & Reyes demo: working forms that reach the team (2026-11-13)

Owner: the demo should behave like our own bail agency, so we hear whenever someone tries it.

- **Every form reports.** These all post to `/api/demo-lead`, which emails `LEADS_TO_EMAIL` through Resend: the bail application (once it is signed), wanted tips, check-ins, court reminders, the payment account lookup, the payment method chosen, and the chat transcript (sent 45s after the last message, or when the visitor leaves). Each email gives the visitor's city (from Vercel's geo headers), their device, where they came from, and whether they sent the prefilled sample values untouched (most likely an agency owner) or their own details (follow up).
- **Never sent:** card numbers, bank numbers, the check-in PIN and ID photos. Only the payment method is reported. The pay screen now says an agent will text a secure link; no money is taken online.
- **Phones:** both offices, the wanted tip line and every agent's call and text buttons dial TRACE at (701) 518-9640. Agent numbers were never displayed. Sample customer numbers stay 555.
- **Abuse:** the route only accepts requests from this site's own origin, has a honeypot, and allows 20 per IP per 10 minutes. A failed send never shows on the demo.
- **TRACE phone:** (701) 518-9640 is now in `content/contact.json`, so it shows in the contact band, the contact page and the footer, still never as the primary action. The site assistant may give it when asked.
- **Clean URLs (owner):** the demo lives at `/demos/ellison-reyes/<page>` (pay, wanted, start…) instead of `index.html#pay`. `next.config.ts` rewrites those paths to the one static page, and the page routes itself with the History API, setting a title per page. Old `index.html#…` links get a 308 to the clean URL, and the page maps the hash. `/demos/` is kept out of the language middleware. There is no `<base>` tag, because it breaks the inline SVG icons; asset paths are absolute instead.
- **Responsive pass:** every page checked at 360, 390, 768, 1024 and 1440 for overflow and clipped text. Fixes: the pay layout stacks below 980px (its columns were inline, which beat the stylesheet); three-figure rows keep labels on one line; the office phone gets its own row when the card is narrow; courthouse names run full width on phones; the application steps show numbers plus the current step's name; inputs are 16px on phones so iPhone doesn't zoom; and `overflow-x: clip` stops a scaled reveal image from causing a 21px sideways scroll at tablet width.

## /work: live demos first (2026-11-16)

Owner: put the demos on the work page. A carbon band between the hero and the index shows each project with `links.demo` and an entry in `pages.work.demos`. Each one gets a large browser capture with its phone version, its label (Ellison & Reyes: "Demo agency · every page works"; Ironwood: "Concept · fictional agency"), four facts, "Open the live demo" and the case study link. Ironwood got the same clean URL treatment (`/demos/ironwood-bail-bonds`, with `index.html` redirecting), and its asset paths are now absolute.
- **Travis Bail Bonds (owner, 2026-11-16):** a third demo, hosted on its own at travis-bail-bonds.vercel.app, so `links.demo` now also accepts an `https://` URL. It's labelled "Demo agency · every page works", like Ellison & Reyes. Its screenshots come from `scripts/capture-travis.mjs` (the demo's own concept bar and owner card are hidden), with the cover, gallery and case-study images made by the usual scripts. With three demos, /work shows them three across from 1280px and as side-by-side rows below that, so none sits alone.

## /work demos row: one aligned row; Steel City replaces Ironwood (2026-11-16)

- **Owner:** the cards didn't line up and should look better, and the third should be Steel City. Each demo is now a panel with the same screenshot frame for every site. From 1024px the panels share a CSS subgrid, so labels, titles, checklists and buttons sit on the same line across all three. From 640 to 1023px each panel turns sideways, and phones stack them. Note this project's breakpoints: `md` is 1024px and `lg` is 1440px. Ironwood stays in the project grid.
- **Steel City Bail** comes from `demos/concepts/steel-city` and is hosted at `/demos/steel-city`. It's labelled "Concept · fictional agency" (the agency, its roster and its faces are fictional; the jails, courts and statutes are real; the photos are CC-credited on its credits page). Its main line, text line and Greensburg office ring (701) 518-9640. Its application, payment (method and last four digits only, never the card), check-in, wanted tip and text-to-start conversation all email the team through `/api/demo-lead`, which now records which demo a lead came from.
- **Shared concept tooling** so the other concepts can follow: `public/demos/_shared/trace-demo.js` gives hash-routed demos clean URLs (`/demos/steel-city/pay`) and a `traceDemo.notify()`; the `CONCEPTS` list in `next.config.ts` adds the rewrites; `scripts/capture-concept.mjs` takes the screenshots.

## Campaign demo: track every step, real contact details, easy to reach us (2026-11-17)

Owner: campaign emails send prospects to the demo and video. We need every step, real details from anyone who starts bail, and an easy way to reach us. Tracking data belongs in the existing campaign tool and CRM.

- **/demo** is where the campaign links land (`/demo?rid=<recipient>`): the video first (privacy-enhanced YouTube, with play, pause, 10–90% and complete tracked through the IFrame API), the live demo and four starting points straight under it, then booking, call, text, email and "call me back".
- **Tracking:** `public/demos/_shared/trace-track.js` runs on /demo and in the demos. It records pages, active time, scroll depth, every click by kind, form starts, completed fields (labels only, never values), steps, errors, submissions and identity. Batches go to `/api/demo-events` on our own domain, which ad blockers ignore, and that forwards them to `TRACKING_WEBHOOK_URL`. The recipient id rides along on every event, and on every demo email too. The contract for the campaign tool is in `docs/tracking-events.md`. We don't store anything ourselves, because the tool and CRM already do.
- **Real details, made worth giving:** the demo application's "About you" now asks for the prospect's own name, mobile and email, with no sample prefill, and says why: "We'll email you this lead exactly as your agency's staff would get it." It refuses 555-01xx, repeated-digit and non-10-digit numbers, and example.com emails, with one friendly line. The defendant stays prefilled, and a signature is enough (initials are optional), to keep it quick. On submit the prospect gets "Your test lead from the Ellison & Reyes demo" from Travis (replies reach the team), and the team email says a copy was sent.
- **Easy to reach us:** a "Want this for your agency?" button in the demo opens a Trace Studio panel with Book a call, Call, Text, Email and a three-field "call me back" form. A call-back reaches the team as a **CALL BACK REQUEST** with the recipient id.

## Pricing (2026-11-21)

- **Three plans, owner's prices:** Launch $300/mo (website + AI agent free until Dec 31), Growth $450/mo (+ TRACE Bail + unlimited TRACE Sign), Scale $800/mo (everything + custom work). Copy in `content/site.en.json → pricing`.
- **Where:** a section on the home page after Our products, and `/pricing` (plans, full comparison table, pricing FAQ, contact band). "Pricing" added to the nav and sitemap.
- **How it sells:** Growth is the plan we want chosen: carbon card, vermilion outline, lifted, "Most popular", first on phones, the only vermilion button, and "Only $150/mo more than Launch". A year-end offer banner counts the days left in the browser and hides itself after `offer.ends`. Yearly billing = 2 months free, shown with the monthly price struck through and the yearly saving. The AI agent is shown on every card with its value struck through.
- **No checkout.** "Start with {plan}" books a call (`bookingHref`, `landing:pricing-{plan}`, plus a `plan_select` event); "or email us about this plan" writes a prefilled email. Book a call first, email second.
- **Not invented as fact:** no fake "regular" prices. The struck figures are our own monthly price (on yearly) and the AI agent's post-offer price. Owner-unconfirmed terms are listed in `pricing._note` and the placeholder report.
- **Update (2026-11-22, owner):** Launch $299, Scale $799. A 4-month minimum, then cancel anytime — shown on every card ("Billed monthly · 4-month minimum"), in the promises and the FAQ. "No setup fee. No upfront payment." is now a large $0 callout beside the offer, not a line in the promises. "Your site, domain and data are yours" removed from the promises. The "Only $X more than Launch" line was dropped ($151 read oddly). /pricing opens with a one-line heading so the plans are in the first view. Nav: Industries removed, Services moved last. Office address added to contact.json and shown in the footer, contact page, Organization JSON-LD, llms.txt and the chat knowledge.
- **Software pricing (2026-11-22, owner):** TRACE Sign $25/mo, TRACE Bail $49/mo (2 users, extra users $15/mo, 500 texts/mo then $0.03), Bail + Sign $65/mo ("Save $9/mo"); yearly = 10 months; first month $1, no minimum; card fees passed through. A "Software only" section on /pricing (anchors #software, #trace-sign, #trace-bail, #trace-bundle) and a one-line block in the home pricing section. Growth now includes the AI agent permanently and shows "Bought separately: $523/mo", summed from content (Launch + Bail + Sign + `aiAgentPrice`) so it moves with the prices. Every website plan shows its yearly total on monthly. Founding badge on /pricing, no counter. Products section: real price + "Start for $1" (opens the contact form with the plan filled in) in place of "Custom / quote"; "Pricing and features" links to the pricing anchors. TRACE Bail no longer marked in development. /bail-bonds FAQ, the chat assistant's knowledge, llms.txt, and SoftwareApplication + FAQPage JSON-LD on /pricing all read the same prices. "Book a free demo" → "walkthrough" (no demo wording). Corner badges restored — they had been lost from the working copy before the earlier commits.

## Stripe subscriptions → CRM (2026-12-06)

The CRM shows website subscribers under Opportunities → Website subscriptions and expects one small JSON event per payment event (contract in `docs/subscriptions-webhook.md`). The site had no Stripe webhook (checkout is Payment Links), so `/api/stripe/webhook` was added.
- **No Stripe SDK.** The signature is checked with `node:crypto` (HMAC-SHA256, 5-minute tolerance) and objects are read with `fetch`, so no new dependency.
- **Objects are re-read from Stripe, pinned to API version 2024-06-20.** Only the event id, type, time and object id come from the webhook body, so the mapping never depends on the dashboard endpoint's API version, and the CRM always gets the subscription's current state.
- **Nothing is sent twice:** a new subscription comes from `customer.subscription.created` only (a subscription checkout is skipped), and a payment from `invoice.paid` only (not also `invoice.payment_succeeded`). One-time checkouts send `subscription.created` (`one_time`, the checkout session id) then `payment.succeeded`.
- **Retries ride on Stripe's.** The route answers 500 only when retrying can help (CRM 5xx/unreachable, Stripe API down); Stripe then retries with backoff for up to three days. A CRM 401/422, or a Stripe object that is gone, is logged and acknowledged.
- **Stripe test mode → `"test": true`,** so the CRM validates test checkouts but stores nothing.
- **Company name (2026-12-06):** from the Stripe customer's `business_name`, or else from the checkout that created the subscription (`collected_information.business_name`, or a "company"/"business" custom field). Phone gets the same fallback.
- **Backfill (2026-12-06):** `scripts/backfill-subscriptions.mjs` sends existing subscriptions, their paid invoices, cancellations and paid one-time checkouts as signed events through the site's own webhook route, so there is one mapping, not two. Dry run by default; stable event ids make reruns safe.
- **Backfill flag (2026-12-06, CRM owner):** backfilled events carry `"backfill": true` so the CRM skips bell notifications for past subscribers. The route sets it for event ids starting `evt_backfill_`, which only the signed backfill script produces.

## Visitor analytics and the private dashboard (2026-12-10)

The owner asked for full tracking of every visitor and a password-protected stats page on the site.
- **One tracker, not two.** `public/demos/_shared/trace-track.js` (the demo tracker) now runs on every page from the site layout, so the campaign webhook keeps its exact payload. Added: scroll depth, time per section, every click with its position (heatmap) and dead/rage flags, copy, JS errors, LCP/CLS/load, form abandonment. Exit batches go by `sendBeacon` so the last page of a visit is not lost.
- **Storage: Neon Postgres** (owner's choice, Vercel Marketplace). New dependency `@neondatabase/serverless`: the HTTP driver works in Vercel Functions without a connection pool. Tables `t_sessions` and `t_events` create themselves on the first event; no migration step.
- **Dashboard at `/admin`**, password in `ADMIN_PASSWORD` (server-only, never in the repo). Signed httpOnly cookie, 30 days; changing the password signs everyone out; login rate-limited. `noindex`, outside the site layout, so it has no nav and isn't tracked. Opening it marks that browser as the owner's, so the owner's own visits are never counted.
- **Microsoft Clarity** (owner's choice) for video-style recordings and its own heatmaps, only when `NEXT_PUBLIC_CLARITY_ID` is set, loaded `lazyOnload` to keep Lighthouse scores. Visits are tagged with the tracker's visitor id, so a visit in the dashboard can be found in Clarity.
- **Not counted:** bots and crawlers (by user agent, client and server side), automated browsers (`navigator.webdriver`, so Playwright and Lighthouse runs don't pollute data), the owner, and `?__notrack` (the dashboard's click-map preview frame).
- **"Reached out"** = a booking, email, call or text click, a sent contact form, a callback, a chat lead, a brief, a service request or an order. Plan picks, chat opens and the contact page count as intent, not conversion.
- **Privacy page** updated: it said "in aggregate… we do not build a profile", which stopped being true.

## ABB Bonding demo (`/demos/abb-bonding`, 2026-12-10)

A sales demo for a prospect briefed as "Bare Bones". Their public pages (Facebook, Instagram @abbbonding) trade as **ABB Bonding**, Sevierville TN; `/demos/bare-bones` redirects to it.
- **The site is the owner's own build** (`ABB-Bonding-website/`, made on claude.ai, kept locally and git-ignored), copied into `public/demos/abb-bonding/` (`app.js` → `assets/site.js`, `styles.css` → `assets/site.css`). It replaced a first build from earlier the same day, at the owner's request.
- **Adapted, not redesigned:** absolute asset paths, `noindex`, `_shared/trace-track.js` + `_shared/trace-demo.js` for clean URLs (the router now accepts `#/page`), listed in `CONCEPTS`.
- **Forms** post to `/api/demo-lead` (Resend) instead of FormSubmit, mapped to its kinds (bail request → application, reminders, check-in, tip, payment, callback), and say so when sending fails. The claude.ai database/Gmail paths stay for when the page runs on claude.ai.
- **AI assistant:** `/api/demo-assistant` with the site's `GEMINI_API_KEY` and model chain; ABB knowledge and the buttons it may offer are in `src/lib/demo-assistants/abb-bonding.ts`, matched to this site's pages (start, cost, jails, courts, pay, check-in, how, FAQ). It returns JSON, so the chat shows next-step buttons and follow-up chips. A callback opens a small name/phone form in the chat, so numbers are never typed to the model. Offline → the site's built-in rule-based bot.
- **`_shared/trace-demo.js`:** a clean URL with a query (`/demos/x/help?t=find`) keeps the query on load.

## TRACE Bail CRM demo (2026-12-10)

- `/demos/trace-bail` is a clickable, front-end-only demo of TRACE Bail for any agency prospect: plain HTML/CSS/JS in `public/demos/trace-bail/`, hash-routed, no backend and no new dependencies. It uses TRACE's own brand (tokens copied into `app.css`, nuqta, cut, Instrument Sans + Plex Mono), not a client's.
- All data is generated sample data (`assets/data.js`) for the fictional demo agency Ironwood Bail Bonds, with 555-01xx numbers, fictional sureties and dates relative to today. A ribbon on every screen says "Sample data — nothing is saved." Simulated live events (leads, check-ins, payments, signatures) arrive every 26–40 s.
- **Phones (≤700px):** one-line Trace ribbon that can be closed (stays closed for the visit), no status bar, a compact hero with Call and Start bail on the first screen, a fixed bottom bar (Call 24/7 · Start bail · Chat) in place of the floating chat button, a full-screen chat, and the wanted posters as a swipe carousel.

## ABB Bonding proposal (`/demos/abb-bonding-plan`, 2026-12-10)

One static page in ABB's own look, for Lizbeth (owner), Rachell Norwood and Susan: five needs (Google Business Profile, complete Facebook/Instagram, a website that takes bonds online, TRACE Bail CRM + Sign, a 24/7 AI assistant), each with a Today / With TRACE switch that fills a 0–5 meter, then the Growth plan ($450/mo, $375/mo yearly) with the real Stripe links and Calendly. No password (owner, 2026-12-10). Step 3 embeds the live demo; step 5 is the real assistant. Competitors in the Google mock are unnamed placeholders. "Facebook and Instagram completed" is listed as included for ABB: confirm it is part of their onboarding.
- **The agency gets its own copy:** each ABB form also emails the inboxes in `ABB_LEADS_TO` (env, comma-separated; the repo is public, so no addresses in code) a clean "New bail request — name" email with a Call button, sent at the same time as the team email. A failed client copy is logged and never blocks the team email.
- **Faster alerts (owner, 2026-12-10):** Hostinger holds incoming mail for 1–2 min. Every ABB request now also texts the agency through Twilio (`ABB_SMS_TO`, `TWILIO_*`), and every team email also goes to `LEADS_FAST_TO` (a Gmail). Both are off until the env is set.

## Live AI in every demo (2026-12-16)

Every assistant in the demos answers with AI; no reply is scripted. One route, `/api/demo-assistant`, and one `GEMINI_API_KEY` serve them all.

- **Knowledge:** `src/lib/demo-assistants/craft.ts` is the shared bail bondsman's expertise. Each demo adds its own agency, state law and pages: `abb-bonding`, `ellison-reyes`, `steel-city`, `ironwood`, `trace-bail`. Register a new demo in `index.ts`.
- **Chat UI:** Steel City, Ironwood and the CRM share `public/demos/_shared/trace-chat.js`; ABB and Ellison & Reyes keep their own.
- **Steel City:** the text-to-start phone is live and no longer a fixed four questions. The page searches the demo roster and sends only the result, because the model invented a booking when left to search itself.
- **TRACE Bail CRM:** "Ask AI" answers from a snapshot of the sample data; in Messages the client's replies and "Draft with AI" are live.
- **Our own pages:** the Ironwood demo on the home and bail-bonds pages takes free text, and the lead on the agent's phone is the AI's own summary.
- **When the AI is down** the chat says so and offers a retry or a call.
- **Models:** `gemini-3-flash-preview` first, then the lites. If one hasn't answered in 3.5 s the next starts beside it and the first good answer wins.
- **Team emails:** Steel City and Ironwood chats and callback requests now reach the team through `/api/demo-lead`, as Ellison & Reyes's do.

---

## Legal consistency with Terms of Service v2026-12 (2026-12-17)

### Every Stripe checkout goes through a consent step

Plan buttons no longer link straight to Stripe Payment Links. They open a dialog
(`src/components/pricing/CheckoutConsent.tsx`) with that plan's commitment, refund and ownership terms and two
unticked, required boxes (recurring-payment authorization; Terms + Privacy). Continue links on to Stripe with a
`client_reference_id` that names the terms version, and logs a `checkout_consent` event. A modal step, not
inline checkboxes on each card: the cards stay readable, and the terms are shown at the moment of buying, for the
exact plan and billing period chosen. Native `<dialog>` in a portal (no dependency), so the carbon featured card's
theme variables don't leak into it. Full change log and open issues: `docs/legal-consistency-audit-2026-12.md`.
