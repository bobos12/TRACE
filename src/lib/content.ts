/**
 * Content layer. Every JSON file in `content/` is parsed through a Zod schema
 * at module load, so bad or missing copy fails `next build` instead of shipping.
 * Keep this the only place that touches the JSON — swapping in a CMS later means
 * replacing the four loaders below, nothing else.
 */
import { z } from 'zod';

import bailBondsJson from '@content/bail-bonds.json';
import contactJson from '@content/contact.json';
import portfolioJson from '@content/portfolio.json';
import servicesJson from '@content/services.json';
import siteEn from '@content/site.en.json';
import trustJson from '@content/trust.json';

import type { Locale } from '@/i18n/routing';
import { projectCategories, projectKinds, type ProjectKind } from '@/lib/kinds';

/* ── shared ───────────────────────────────────────────────────── */

/** Copy keyed by locale. English is the only locale; the key stays so a second
 *  language can be added later without reshaping every file. */
const localized = z.object({ en: z.string().min(1) });
const numbered = z.object({ value: z.string().min(1), label: z.string().min(1) });

/** What one kind of plan commits the buyer to, as shown before checkout. */
const consentTerms = z.object({
  price: z.string().min(1),
  commitment: z.string().min(1),
  refund: z.string().min(1),
  authorize: z.string().min(1),
});

const legalPage = z.object({
  title: z.string().min(1),
  updated: z.string().min(1),
  sections: z
    .array(z.object({ heading: z.string().min(1), body: z.string().min(1) }))
    .min(1),
});

/* ── site.{locale}.json ───────────────────────────────────────── */

/** Search title (the brand is appended) and meta description for a page. */
const pageSeo = z.object({ title: z.string().min(1), description: z.string().min(1) });

/** A demo on this site (/demos/…) or a hosted one (https://…). */
const demoLink = z.string().regex(/^(\/demos\/|https:\/\/)/);
/** A campaign video page: the video, then the live demo and every way to reach us. */
const demoVideoPage = z.object({
  seo: pageSeo,
  eyebrow: z.string().min(1),
  title: z.string().min(1),
  lead: z.string().min(1),
  videoId: z.string().min(1),
  videoTitle: z.string().min(1),
  /** The button that plays the video (home hero). */
  videoCta: z.string().min(1),
  tryTitle: z.string().min(1),
  tryLead: z.string().min(1),
  demoCta: z.string().min(1),
  demoHref: demoLink,
  tasks: z.array(z.object({ label: z.string().min(1), text: z.string().min(1), href: demoLink })).min(1),
  contactTitle: z.string().min(1),
  contactLead: z.string().min(1),
  book: z.string().min(1),
  call: z.string().min(1),
  text: z.string().min(1),
  email: z.string().min(1),
  callbackTitle: z.string().min(1),
  callbackName: z.string().min(1),
  callbackPhone: z.string().min(1),
  callbackAgency: z.string().min(1),
  callbackSubmit: z.string().min(1),
  callbackDone: z.string().min(1),
  callbackError: z.string().min(1),
});

const siteSchema = z.object({
  meta: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    ogImage: z.string().min(1),
  }),
  nav: z.object({
    links: z
      .array(
        z.object({
          label: z.string().min(1),
          href: z.string().min(1),
          /** A dropdown: the label opens it; `href` marks it current. */
          children: z
            .array(z.object({ label: z.string().min(1), href: z.string().min(1), text: z.string().min(1) }))
            .optional(),
        }),
      )
      .min(1),
    cta: z.string().min(1),
    email: z.string().min(1),
  }),
  hero: z.object({
    eyebrow: z.string().min(1),
    title: z.array(z.string().min(1)).length(2),
    subtitle: z.string().min(1),
    lead: z.string().min(1),
    primaryCta: z.string().min(1),
    secondaryCta: z.string().min(1),
    reassurance: z.string().min(1),
    /** Alt text for the three product screens in the hero. */
    visualAlt: z.object({
      dashboard: z.string().min(1),
      website: z.string().min(1),
      mobile: z.string().min(1),
    }),
  }),
  trust: z.object({
    logosTitle: z.string().min(1),
    title: z.string().min(1),
    /** What every client gets in writing — the strip under the hero. */
    promises: z.array(z.string().min(1)).min(1),
    /** The owner's figures, shown under the logos. */
    /** `short` is the one-word label the hero uses on phones. */
    stats: z.array(numbered.extend({ short: z.string().min(1) })).min(1),
  }),
  platforms: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    lead: z.string().min(1),
    note: z.string().min(1),
  }),
  clientWork: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    lead: z.string().min(1),
    projectsLabel: z.string().min(1),
    moreTitle: z.string().min(1),
    /** A label for every project category — the group headings of client work. */
    categories: z.record(z.enum(projectCategories), z.string().min(1)),
  }),
  services: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    lead: z.string().min(1),
    cta: z.string().min(1),
    /** The per-service enquiry button on each tile, and its email subject — {service}. */
    request: z.string().min(1),
    requestMessage: z.string().min(1),
    /** The plain-language list of everything we build, above the bento. */
    capabilities: z.array(z.string().min(1)).min(1),
    /** The services shown on the home page, by slug, in order; the rest are on /services. */
    home: z.array(z.string().min(1)).min(1).max(4),
  }),
  /** The home page case study: Ellison & Reyes, a demo agency on real, working software. */
  showcase: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    lead: z.string().min(1),
    concept: z.string().min(1),
    demoCta: z.string().min(1),
    caseCta: z.string().min(1),
    url: z.string().min(1),
    facts: z.array(numbered).min(1),
    featuresTitle: z.string().min(1),
    /** The link from the home page's four cards to the full case study. */
    featuresMore: z.string().min(1),
    /** Feature cards, each drawn as a live piece of the product (`kind`). */
    features: z
      .array(
        z.object({
          kind: z.enum(['cost', 'reminders', 'call', 'map', 'agents', 'online', 'payments', 'assistant']),
          title: z.string().min(1),
          text: z.string().min(1),
        }),
      )
      .min(1),
  }),
  /** The home page AI section: the headline, four benefits and one illustrated exchange. */
  aiSection: z.object({
    _note: z.string().optional(),
    title: z.string().min(1),
    lead: z.string().min(1),
    cta: z.string().min(1),
    more: z.string().min(1),
    moreHref: z.string().startsWith('/'),
    benefits: z.array(z.string().min(1)).length(4),
    visual: z.object({
      alt: z.string().min(1),
      answered: z.object({ meta: z.string().min(1), tag: z.string().min(1), title: z.string().min(1) }),
      captured: z.object({
        meta: z.string().min(1),
        rows: z.array(z.object({ k: z.string().min(1), v: z.string().min(1) })).min(1),
      }),
      handoff: z.object({ meta: z.string().min(1), title: z.string().min(1), tag: z.string().min(1) }),
    }),
  }),
  /** The AI chat assistant service, with the bail demo beside it. */
  ai: z.object({
    title: z.string().min(1),
    lead: z.string().min(1),
    points: z
      .array(z.object({ icon: z.string().min(1), title: z.string().min(1), text: z.string().min(1) }))
      .min(1),
    demoLabel: z.string().min(1),
    tryCta: z.string().min(1),
    /** The first question asked when "Try our assistant" opens the site's own chat. */
    tryPrompt: z.string().min(1),
  }),
  /** TRACE's own products. Names are shown after the TRACE wordmark. */
  products: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    lead: z.string().min(1),
    _note: z.string().optional(),
    items: z
      .array(
        z.object({
          name: z.string().min(1),
          tagline: z.string().min(1),
          text: z.string().min(1),
          /** Where "Pricing and features" goes. */
          href: z.string().min(1),
          /** The start button. */
          order: z.string().min(1),
          /** The price line, e.g. "From $49/mo". */
          price: z.string().min(1),
          /** The software plan whose checkout the start button opens (pricing.software.plans[].id). */
          plan: z.string().min(1),
          /** Who it is for — the tag beside the lockup. */
          audience: z.string().min(1),
          /** What an order includes — the checklist. */
          includes: z.array(z.string().min(1)).min(1),
          features: z
            .array(z.object({ icon: z.string().min(1), title: z.string().min(1), text: z.string().min(1) }))
            .min(1),
        }),
      )
      .min(1),
    moreTitle: z.string().min(1),
    includedTitle: z.string().min(1),
    demoCta: z.string().min(1),
    detailsCta: z.string().min(1),
    detailsShow: z.string().min(1),
    detailsHide: z.string().min(1),
    /** The fold on phones: quick info first, the features behind a button. */
    showMore: z.string().min(1),
    showLess: z.string().min(1),
  }),
  /** The plans — on the home page after the products, and in full on /pricing. */
  pricing: z.object({
    _note: z.string().optional(),
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    lead: z.string().min(1),
    /** The year-end offer; the banner hides itself once `ends` has passed. */
    offer: z.object({
      label: z.string().min(1),
      text: z.string().min(1),
      ends: z.iso.datetime({ offset: true }),
      endsLabel: z.string().min(1),
      /** {n} — whole days left. */
      daysLeft: z.string().min(1),
      oneDay: z.string().min(1),
      lastDay: z.string().min(1),
    }),
    billing: z.object({
      label: z.string().min(1),
      monthly: z.string().min(1),
      yearly: z.string().min(1),
      save: z.string().min(1),
      /** Months charged for a year paid up front. */
      yearlyMonths: z.number().int().min(1).max(12),
      perMonth: z.string().min(1),
      billedMonthly: z.string().min(1),
      /** {total}, {save} */
      billedYearly: z.string().min(1),
      saveBadge: z.string().min(1),
      /** Under the monthly price: the yearly total — {total}. */
      yearlyLine: z.string().min(1),
      /** Beside the switch: the nudge on monthly, the confirmation on yearly. */
      nudge: z.string().min(1),
      applied: z.string().min(1),
    }),
    popular: z.string().min(1),
    /** Under the featured plan's price — {total}; and what it adds up — {launch}, {bail}, {sign}, {ai}. */
    valueLine: z.string().min(1),
    valueParts: z.string().min(1),
    /** The bonus ticket: its tag, and the price it drops to. */
    bonusTag: z.string().min(1),
    free: z.string().min(1),
    /** USD per month for the TRACE AI agent on its own — struck on the tickets, counted in the value line. */
    aiAgentPrice: z.number().int().positive(),
    /** Under each plan's button: book a call instead. */
    callCta: z.string().min(1),
    /** "Start" opens the contact form with these filled in — {plan}, {price}, {billing}. */
    formType: z.string().min(1),
    formMessage: z.string().min(1),
    plans: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(1),
          /** The plan's mark, from the icon set. */
          icon: z.string().min(1),
          /** The badge on the card's top corner. */
          badge: z.object({ label: z.string().min(1), icon: z.string().min(1) }),
          audience: z.string().min(1),
          tagline: z.string().min(1),
          /** USD per month, billed monthly. */
          price: z.number().int().positive(),
          featured: z.boolean().optional(),
          cta: z.string().min(1),
          /** Stripe payment links, one per billing period. */
          checkout: z.object({ monthly: z.url(), yearly: z.url() }),
          includesTitle: z.string().min(1),
          features: z.array(z.string().min(1)).min(1),
          bonus: z.object({ label: z.string().min(1), tag: z.string().min(1) }),
        }),
      )
      .length(3),
    promises: z.array(z.object({ icon: z.string().min(1), text: z.string().min(1) })).min(1),
    /** The headline promise — no setup fee, nothing upfront — shown large above the cards. */
    zero: z.object({
      label: z.string().min(1),
      title: z.string().min(1),
      text: z.string().min(1),
      items: z.array(z.object({ amount: z.string().min(1), label: z.string().min(1) })).min(1),
    }),
    disclosure: z.object({
      title: z.string().min(1),
      text: z.string().min(1),
      /** The link to /terms under the plan terms. */
      link: z.string().min(1),
    }),
    /**
     * The step between a plan's button and Stripe: the commitment, refund and
     * ownership terms for that plan, and two unticked boxes (recurring-payment
     * authorization; Terms and Privacy) that must both be ticked to continue.
     * {price}, {total}, {minimum}, {code}; agree: {terms}, {version}, {privacy}.
     */
    checkoutConsent: z.object({
      _note: z.string().optional(),
      /** Must match the version printed on /terms. */
      termsVersion: z.string().regex(/^[\w-]+$/),
      title: z.string().min(1),
      lead: z.string().min(1),
      planLabel: z.string().min(1),
      priceLabel: z.string().min(1),
      commitmentLabel: z.string().min(1),
      refundLabel: z.string().min(1),
      ownershipLabel: z.string().min(1),
      monthly: consentTerms,
      yearly: consentTerms,
      software: consentTerms,
      ownership: z.object({ website: z.string().min(1), software: z.string().min(1) }),
      lawNote: z.string().min(1),
      agree: z.string().includes('{terms}').includes('{privacy}'),
      termsLabel: z.string().min(1),
      privacyLabel: z.string().min(1),
      continue: z.string().min(1),
      cancel: z.string().min(1),
      close: z.string().min(1),
      required: z.string().min(1),
    }),
    homeMore: z.string().min(1),
    /** The founding-customer offer — shown on /pricing. No counter, no spots-left figure. */
    founding: z.object({ label: z.string().min(1), text: z.string().min(1) }),
    /** TRACE Bail and TRACE Sign on their own, for agencies that already have a website. */
    software: z.object({
      title: z.string().min(1),
      lead: z.string().min(1),
      homeTitle: z.string().min(1),
      homeText: z.string().min(1),
      homeCta: z.string().min(1),
      firstMonth: z.string().min(1),
      perMonth: z.string().min(1),
      cta: z.string().min(1),
      /** Under the start button — {code}. */
      codeLine: z.string().min(1),
      callCta: z.string().min(1),
      includesTitle: z.string().min(1),
      terms: z.array(z.object({ icon: z.string().min(1), text: z.string().min(1) })).min(1),
      smallPrint: z.string().min(1),
      /** The contact form when "Start for $1" is pressed — {name}, {price}. */
      formType: z.string().min(1),
      formMessage: z.string().min(1),
      plans: z
        .array(
          z.object({
            id: z.enum(['sign', 'bail', 'bundle']),
            name: z.string().min(1),
            /** The product name after the TRACE wordmark, where it has one. */
            product: z.string().min(1).optional(),
            icon: z.string().min(1),
            audience: z.string().min(1),
            tagline: z.string().min(1),
            /** USD per month; a year is billing.yearlyMonths of these. */
            price: z.number().int().positive(),
            /** Stripe payment link, and the promo code customers type there for the $1 first month. */
            checkout: z.url(),
            code: z.string().min(1),
            featured: z.boolean().optional(),
            badge: z.string().min(1).optional(),
            features: z.array(z.string().min(1)).min(1),
          }),
        )
        .length(3),
    }),
    page: z.object({
      seo: pageSeo,
      /** The page's own heading — short, so the plans show in the first view. */
      title: z.string().min(1),
      compareTitle: z.string().min(1),
      compareFeature: z.string().min(1),
      included: z.string().min(1),
      notIncluded: z.string().min(1),
      compare: z
        .array(
          z.object({
            group: z.string().min(1),
            rows: z
              .array(
                z.object({
                  label: z.string().min(1),
                  values: z.array(z.union([z.boolean(), z.string().min(1)])).length(3),
                }),
              )
              .min(1),
          }),
        )
        .min(1),
      faqTitle: z.string().min(1),
      faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).min(1),
    }),
  }),
  /** Heading of the home page questions; the questions come from bail-bonds.json. */
  faq: z.object({ eyebrow: z.string().min(1), title: z.string().min(1) }),
  work: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    cta: z.string().min(1),
    caseCta: z.string().min(1),
  }),
  process: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    steps: z
      .array(
        z.object({ n: z.string().min(1), title: z.string().min(1), text: z.string().min(1) }),
      )
      .min(1),
  }),
  why: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    points: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).min(1),
  }),
  industries: z.object({ title: z.string().min(1), items: z.array(z.string().min(1)).min(1) }),
  cta: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    book: z.string().min(1),
    bookNote: z.string().min(1),
    email: z.string().min(1),
    call: z.string().min(1),
  }),
  /** The project brief in the contact band: pick services, send a ready email. */
  brief: z.object({
    eyebrow: z.string().min(1),
    servicesLabel: z.string().min(1),
    nameLabel: z.string().min(1),
    companyLabel: z.string().min(1),
    emailLabel: z.string().min(1),
    detailsLabel: z.string().min(1),
    detailsPlaceholder: z.string().min(1),
    submit: z.string().min(1),
    sending: z.string().min(1),
    hint: z.string().min(1),
    /** After a direct send — {name}, {email}. */
    sentTitle: z.string().min(1),
    sentText: z.string().min(1),
    fallbackText: z.string().min(1),
    errorServices: z.string().min(1),
    errorName: z.string().min(1),
    errorEmail: z.string().min(1),
    /** Message templates — {name}, {company}, {services}, {details}, {page}. */
    subject: z.string().min(1),
    messageHello: z.string().min(1),
    messageHelloCompany: z.string().min(1),
    messageServices: z.string().min(1),
    messageDetails: z.string().min(1),
    messagePage: z.string().min(1),
  }),
  contactPage: z.object({
    title: z.string().min(1),
    lead: z.string().min(1),
    form: z.object({
      name: z.string().min(1),
      company: z.string().min(1),
      email: z.string().min(1),
      phone: z.string().min(1),
      type: z.string().min(1),
      /** The choices under "Interested in": pick any. */
      interests: z.array(z.string().min(1)).min(1),
      message: z.string().min(1),
      submit: z.string().min(1),
      success: z.string().min(1),
    }),
  }),
  footer: z.object({
    tagline: z.string().min(1),
    rights: z.string().min(1),
    privacy: z.string().min(1),
    terms: z.string().min(1),
    /** Directories that list TRACE, linked from the footer on every page. */
    listings: z.array(z.object({ label: z.string().min(1), href: z.string().url() })).default([]),
  }),
  floating: z.object({ book: z.string().min(1), email: z.string().min(1) }),
  /** The website assistant: launcher, panel chrome, cards and the lead form. */
  chat: z.object({
    launcher: z.string().min(1),
    launcherStatus: z.string().min(1),
    launcherLabel: z.string().min(1),
    /** Cycled once in the desktop launcher; the last one stays. */
    launcherPrompts: z.array(z.string().min(1)).min(1).max(6),
    name: z.string().min(1),
    status: z.string().min(1),
    concept: z.string().min(1),
    book: z.string().min(1),
    close: z.string().min(1),
    reset: z.string().min(1),
    welcomeTitle: z.string().min(1),
    welcomeText: z.string().min(1),
    starters: z.array(z.string().min(1)).min(1).max(6),
    inputLabel: z.string().min(1),
    inputPlaceholder: z.string().min(1),
    send: z.string().min(1),
    stop: z.string().min(1),
    you: z.string().min(1),
    disclaimer: z.string().min(1),
    bookCardTitle: z.string().min(1),
    bookCardText: z.string().min(1),
    bookCardCta: z.string().min(1),
    emailCta: z.string().min(1),
    viewProject: z.string().min(1),
    viewService: z.string().min(1),
    leadTitle: z.string().min(1),
    leadText: z.string().min(1),
    leadName: z.string().min(1),
    leadEmail: z.string().min(1),
    leadCompany: z.string().min(1),
    leadSubmit: z.string().min(1),
    leadSending: z.string().min(1),
    /** {email} */
    leadSuccess: z.string().min(1),
    leadFallback: z.string().min(1),
    leadErrorName: z.string().min(1),
    leadErrorEmail: z.string().min(1),
    /** {name} */
    leadSubject: z.string().min(1),
    leadTranscript: z.string().min(1),
    error: z.string().min(1),
    interrupted: z.string().min(1),
    rateLimited: z.string().min(1),
    offline: z.string().min(1),
  }),
  /** Interface chrome: labels that aren't marketing copy but still belong in content. */
  ui: z.object({
    skipToContent: z.string().min(1),
    menu: z.string().min(1),
    openMenu: z.string().min(1),
    closeMenu: z.string().min(1),
    themeToggle: z.string().min(1),
    themeLight: z.string().min(1),
    themeDark: z.string().min(1),
    bookTooltip: z.string().min(1),
    scroll: z.string().min(1),
    servicesAsk: z.string().min(1),
    workAsk: z.string().min(1),
    /** Never let a concept read as delivered client work. */
    kindClient: z.string().min(1),
    kindProduct: z.string().min(1),
    kindConcept: z.string().min(1),
    conceptNote: z.string().min(1),
    inDevelopment: z.string().min(1),
    visitSite: z.string().min(1),
    viewDemo: z.string().min(1),
    viewCode: z.string().min(1),
    capabilities: z.string().min(1),
    filterKind: z.string().min(1),
    allKinds: z.string().min(1),
    hoursLabel: z.string().min(1),
    addressLabel: z.string().min(1),
    orUseForm: z.string().min(1),
    viewProject: z.string().min(1),
    nextProject: z.string().min(1),
    allServices: z.string().min(1),
    allSectors: z.string().min(1),
    filterService: z.string().min(1),
    filterSector: z.string().min(1),
    clearFilters: z.string().min(1),
    noResults: z.string().min(1),
    deliverables: z.string().min(1),
    relatedWork: z.string().min(1),
    challenge: z.string().min(1),
    whatWeDid: z.string().min(1),
    results: z.string().min(1),
    client: z.string().min(1),
    servicesLabel: z.string().min(1),
    stack: z.string().min(1),
    year: z.string().min(1),
    theirMark: z.string().min(1),
    gallery: z.string().min(1),
    close: z.string().min(1),
    previous: z.string().min(1),
    next: z.string().min(1),
    notFoundTitle: z.string().min(1),
    notFoundText: z.string().min(1),
    backHome: z.string().min(1),
    optional: z.string().min(1),
    sendByEmail: z.string().min(1),
    sending: z.string().min(1),
    formError: z.string().min(1),
    notSure: z.string().min(1),
    footerServices: z.string().min(1),
    footerCompany: z.string().min(1),
    footerLegal: z.string().min(1),
    footerWork: z.string().min(1),
    about: z.string().min(1),
    contact: z.string().min(1),
    caseStudy: z.string().min(1),
    bailBonds: z.string().min(1),
    formTitle: z.string().min(1),
    messagePlaceholder: z.string().min(1),
    /** The case-study page's richer sections. */
    caseHighlights: z.string().min(1),
    caseInside: z.string().min(1),
    caseMobile: z.string().min(1),
    caseMobileText: z.string().min(1),
    caseFull: z.string().min(1),
    caseFullHint: z.string().min(1),
    caseCtaTitle: z.string().min(1),
    caseCtaText: z.string().min(1),
  }),
  /** Copy for the pages beyond the home page. */
  pages: z.object({
    /** /demo: the campaign video, then the live demo and every way to reach us. */
    demoVideo: demoVideoPage,
    /** /demo/travis: the same page for the Travis Bail Bonds campaign video. */
    demoVideoTravis: demoVideoPage,
    services: z.object({
      seo: pageSeo,
      eyebrow: z.string().min(1),
      title: z.string().min(1),
      lead: z.string().min(1),
      midCta: z.string().min(1),
    }),
    work: z.object({
      seo: pageSeo,
      eyebrow: z.string().min(1),
      title: z.string().min(1),
      lead: z.string().min(1),
      endTitle: z.string().min(1),
      endText: z.string().min(1),
      /** Live demos shown at the top of /work, by project slug; the project must have links.demo. */
      demos: z.object({
        title: z.string().min(1),
        lead: z.string().min(1),
        open: z.string().min(1),
        case: z.string().min(1),
        items: z
          .array(
            z.object({
              slug: z.string().min(1),
              label: z.string().min(1),
              url: z.string().min(1),
              desktop: z.string().min(1),
              mobile: z.string().min(1),
              points: z.array(z.string().min(1)).min(1),
            }),
          )
          .min(1),
      }),
    }),
    about: z.object({
      seo: pageSeo,
      eyebrow: z.string().min(1),
      title: z.string().min(1),
      lead: z.string().min(1),
      story: z.array(z.string().min(1)).min(1),
      meaningsTitle: z.string().min(1),
      meanings: z
        .array(
          z.object({
            term: z.string().min(1),
            title: z.string().min(1),
            text: z.string().min(1),
          }),
        )
        .min(1),
      principlesTitle: z.string().min(1),
      principles: z
        .array(z.object({ title: z.string().min(1), text: z.string().min(1) }))
        .min(1),
      teamTitle: z.string().min(1),
      teamLocation: z.string().min(1),
      team: z
        .array(
          z.object({
            name: z.string().min(1),
            role: z.string().min(1),
            line: z.string().min(1),
            photo: z.string().min(1).optional(),
          }),
        )
        .min(1),
      _note: z.string().optional(),
    }),
    serviceDetail: z.object({
      eyebrow: z.string().min(1),
      deliverablesTitle: z.string().min(1),
      processTitle: z.string().min(1),
      faqTitle: z.string().min(1),
      faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).min(1),
      _note: z.string().optional(),
    }),
    legal: z.object({
      _note: z.string().optional(),
      reviewBadge: z.string().min(1),
      privacy: legalPage,
      terms: legalPage,
    }),
    notFound: z.object({ eyebrow: z.string().min(1) }),
  }),
});

export type Site = z.infer<typeof siteSchema>;

const site: Record<Locale, Site> = {
  en: siteSchema.parse(siteEn),
};

export function getSite(locale: Locale): Site {
  return site[locale];
}

/** next-intl messages. The whole site file doubles as the message catalogue. */
export function getMessages(locale: Locale): Site {
  return site[locale];
}

/* ── services.json ────────────────────────────────────────────── */

export const serviceVisuals = [
  'browser',
  'phone',
  'system',
  'blocks',
  'chart',
  'calendar',
  'layers',
  'nodes',
  'flow',
] as const;

export type ServiceVisual = (typeof serviceVisuals)[number];

const serviceCopy = z.object({
  title: z.string().min(1),
  line: z.string().min(1),
  deliverables: z.array(z.string().min(1)).min(1),
});

const serviceSchema = z.object({
  slug: z.string().min(1),
  visual: z.enum(serviceVisuals),
  featured: z.boolean(),
  en: serviceCopy,
});

export type Service = z.infer<typeof serviceSchema>;
export type ServiceCopy = z.infer<typeof serviceCopy>;

const services: Service[] = z.array(serviceSchema).min(1).parse(servicesJson);

export function getServices(): Service[] {
  return services;
}

export function getFeaturedServices(): Service[] {
  return services.filter((s) => s.featured);
}

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

/** A service flattened into one locale — what components actually consume. */
export interface LocalService extends ServiceCopy {
  slug: string;
  visual: ServiceVisual;
  featured: boolean;
  index: number;
}

export function localizeService(service: Service, locale: Locale): LocalService {
  return {
    slug: service.slug,
    visual: service.visual,
    featured: service.featured,
    index: services.findIndex((s) => s.slug === service.slug),
    ...service[locale],
  };
}

export function getLocalServices(locale: Locale): LocalService[] {
  return services.map((s) => localizeService(s, locale));
}

/* ── portfolio.json ───────────────────────────────────────────── */

const projectCopy = z.object({
  client: z.string().min(1),
  sector: z.string().min(1),
  /** Omitted where the work isn't tied to one — in-house products. */
  country: z.string().optional(),
  title: z.string().min(1),
  summary: z.string().min(1),
  challenge: z.string(),
  solution: z.string(),
  /** Plain-language capability chips: "Web application", "Dashboard", "AI". */
  capabilities: z.array(z.string().min(1)).default([]),
  results: z.array(numbered),
  quote: z.object({ text: z.string().min(1), by: z.string().min(1) }).optional(),
  /** What the work does for the business, in three cards under the cover. */
  highlights: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).default([]),
  /** Captions for `media.rows`, in the same order. */
  rows: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).default([]),
});

/** The case study's screens — genuine captures, made by scripts/make-case-assets.mjs. */
const projectMedia = z.object({
  rows: z
    .array(
      z.object({
        image: z.string().startsWith('/images/'),
        phone: z.string().startsWith('/images/').optional(),
        /** `none` for designed slides, which carry their own frame. */
        frame: z.enum(['browser', 'none']).default('browser'),
      }),
    )
    .default([]),
  mobiles: z.array(z.string().startsWith('/images/')).default([]),
  /** The whole page, for the scroll-through, with its real size. */
  full: z
    .object({
      src: z.string().startsWith('/images/'),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .optional(),
});

const projectSchema = z.object({
  slug: z.string().min(1),
  kind: z.enum(projectKinds),
  /** Concepts are placeholders by definition; real work is not. */
  placeholder: z.boolean().default(false),
  /** Something the owner still has to supply or confirm — listed in the placeholder report. */
  _note: z.string().optional(),
  featured: z.boolean(),
  /** Bigger card on the work index. The strongest few. */
  spotlight: z.boolean().default(false),
  /** Several projects for one client share a group, so they read as one relationship. */
  group: z.string().optional(),
  /** What was built — company website, online store, landing page… */
  category: z.enum(projectCategories).optional(),
  /** Stated only where it is known. Never guessed. */
  year: z.number().int().optional(),
  inDevelopment: z.boolean().default(false),
  media: projectMedia.optional(),
  cover: z.string().min(1),
  gallery: z.array(z.string().min(1)),
  services: z.array(z.string().min(1)),
  stack: z.array(z.string().min(1)),
  /** Live site and source, where they exist and are public. */
  links: z
    .object({
      live: z.string().url().optional(),
      source: z.string().url().optional(),
      /** A working demo: under public/demos/, or one TRACE hosts elsewhere (https). */
      demo: z.string().refine((v) => v.startsWith('/demos/') || v.startsWith('https://'), 'a /demos/ path or an https URL').optional(),
    })
    .default({}),
  en: projectCopy,
});

export { projectKinds };
export type { ProjectKind };

export type Project = z.infer<typeof projectSchema>;
export type ProjectCopy = z.infer<typeof projectCopy>;

const portfolio = z
  .object({ _note: z.string().optional(), projects: z.array(projectSchema).min(1) })
  .parse(portfolioJson);

// Every screen on a case study has its caption, and no caption is orphaned.
for (const p of portfolio.projects) {
  const screens = p.media?.rows.length ?? 0;
  if (screens !== p.en.rows.length) {
    throw new Error(`portfolio.json: "${p.slug}" has ${screens} media.rows but ${p.en.rows.length} en.rows`);
  }
}

const projects = portfolio.projects;

export function getProjects(): Project[] {
  return projects;
}

export function getFeaturedProjects(): Project[] {
  return projects.filter((p) => p.featured);
}

/** The few that carry the most weight on the work index. */
export function getSpotlightProjects(): Project[] {
  return projects.filter((p) => p.spotlight);
}

export function getProjectsByKind(kind: ProjectKind): Project[] {
  return projects.filter((p) => p.kind === kind);
}

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

/** Every project delivered for one client, in portfolio order. */
export function getProjectsByGroup(group: string): Project[] {
  return projects.filter((p) => p.group === group);
}

export function getProjectsByService(slug: string): Project[] {
  return projects.filter((p) => p.services.includes(slug));
}

/** The project after this one, wrapping around — for the "next project" card. */
export function getNextProject(slug: string): Project | undefined {
  const i = projects.findIndex((p) => p.slug === slug);
  if (i === -1 || projects.length < 2) return undefined;
  return projects[(i + 1) % projects.length];
}

export interface LocalProject extends ProjectCopy {
  slug: string;
  kind: ProjectKind;
  placeholder: boolean;
  featured: boolean;
  spotlight: boolean;
  group?: string;
  category?: (typeof projectCategories)[number];
  year?: number;
  inDevelopment: boolean;
  cover: string;
  gallery: string[];
  services: string[];
  stack: string[];
  links: { live?: string; source?: string; demo?: string };
  media?: z.infer<typeof projectMedia>;
}

/**
 * What a card actually renders — and nothing else.
 *
 * The work index is a client component, so everything handed to it is
 * serialised into the HTML and parsed again during hydration. Sixteen full
 * projects carry sixteen challenge/solution essays that no card ever shows;
 * stripping them is the difference between 250ms of blocking time and 50ms.
 */
export type ProjectCardData = Pick<
  LocalProject,
  | 'slug'
  | 'kind'
  | 'inDevelopment'
  | 'spotlight'
  | 'client'
  | 'sector'
  | 'country'
  | 'title'
  | 'cover'
  | 'capabilities'
  | 'results'
  | 'services'
>;

export function toCardData(p: LocalProject): ProjectCardData {
  return {
    slug: p.slug,
    kind: p.kind,
    inDevelopment: p.inDevelopment,
    spotlight: p.spotlight,
    client: p.client,
    sector: p.sector,
    country: p.country,
    title: p.title,
    cover: p.cover,
    capabilities: p.capabilities,
    results: p.results,
    services: p.services,
  };
}

export function localizeProject(project: Project, locale: Locale): LocalProject {
  const { en: _en, ...rest } = project;
  return { ...rest, ...project[locale] };
}

export function getLocalProjects(locale: Locale): LocalProject[] {
  return projects.map((p) => localizeProject(p, locale));
}

/* ── trust.json ───────────────────────────────────────────────── */

const trustSchema = z.object({
  _note: z.string().optional(),
  clients: z
    .array(
      z.object({
        slug: z.string().min(1),
        /** The logo's neutral pixels as an alpha mask, painted with the ink token. */
        ink: z.string().min(1),
        /** Its brand-coloured pixels, laid over the ink; null for a one-colour logo. */
        color: z.string().nullable(),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        /** Optical correction: a thin wordmark needs more size than a dense badge. */
        scale: z.number().positive().default(1),
        /** The case study the logo links to; the name is read from it. */
        project: z.string().min(1).optional(),
        /** For a logo shown without a case study. */
        name: z.string().min(1).optional(),
      }),
    )
    .min(1),
  platforms: z
    .array(
      z.object({
        slug: z.string().min(1),
        name: localized,
        /** What the platform is, in a business owner's words. */
        kind: localized,
        /** Single-colour mark, painted with `color` (or the ink when there is none). */
        icon: z.string().min(1),
        /** Brand colours are the platform's own data, not TRACE tokens. */
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        /** A lighter tint where the brand colour fails on carbon. */
        colorDark: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        /** A full-colour mark, used as-is instead of the tinted icon. */
        image: z.string().optional(),
      }),
    )
    .min(1),
});

const trust = trustSchema.parse(trustJson);

export interface ClientLogo {
  slug: string;
  name: string;
  ink: string;
  color: string | null;
  width: number;
  height: number;
  scale: number;
  /** Absent when the client is shown by logo only. */
  href?: string;
}

/** Client logos. One tied to a case study links to it and takes its name from it;
 *  a logo-only client must carry its own name. Anything else fails the build. */
export function getClientLogos(locale: Locale): ClientLogo[] {
  return trust.clients.map((c) => {
    const project = c.project ? getProject(c.project) : undefined;
    if (c.project && !project) throw new Error(`trust.json: no project "${c.project}" for client "${c.slug}"`);
    const name = project?.[locale].client ?? c.name;
    if (!name) throw new Error(`trust.json: client "${c.slug}" needs a project or a name`);
    return {
      slug: c.slug,
      name,
      ink: c.ink,
      color: c.color,
      width: c.width,
      height: c.height,
      scale: c.scale,
      href: project ? `/work/${project.slug}` : undefined,
    };
  });
}

export interface Platform {
  slug: string;
  name: string;
  kind: string;
  icon: string;
  color?: string;
  colorDark?: string;
  image?: string;
}

export function getPlatforms(locale: Locale): Platform[] {
  return trust.platforms.map((p) => ({
    slug: p.slug,
    name: p.name[locale],
    kind: p.kind[locale],
    icon: p.icon,
    color: p.color,
    colorDark: p.colorDark,
    image: p.image,
  }));
}

/* ── contact.json ─────────────────────────────────────────────── */

const contactSchema = z.object({
  _note: z.string().optional(),
  /** Scheduling link (Cal.com, Calendly). Until it is real, "Book a call" opens the contact page. */
  booking: z.string().url(),
  email: z.string().email(),
  /** Blank hides the phone everywhere. */
  phone: z.string(),
  phoneDisplay: z.string(),
  hours: localized,
  responseTime: localized,
  address: z.object({
    street: z.string().min(1),
    suite: z.string(),
    city: z.string().min(1),
    region: z.string().min(1),
    postalCode: z.string().min(1),
    country: z.string().length(2),
  }),
  cities: z.object({ en: z.array(z.string()).min(1) }),
  social: z.object({
    facebook: z.string(),
    linkedin: z.string(),
    x: z.string(),
    instagram: z.string(),
    behance: z.string(),
  }),
});

export type Contact = z.infer<typeof contactSchema>;

/** Validated at build time; `lib/contact-data.ts` serves the same object to
 *  client components without dragging Zod into the browser bundle. */
export const contact: Contact = contactSchema.parse(contactJson);

/* ── bail-bonds.json ──────────────────────────────────────────── */

const str = z.string().min(1);
const strs = z.array(str).min(1);
const qa = z.object({ q: str, a: str });
const titled = z.object({ title: str, text: str });

const bailBondsSchema = z.object({
  _note: z.string().optional(),
  meta: z.object({ title: str, description: str }),
  hero: z.object({
    eyebrow: str,
    title: z.tuple([str, str]),
    lead: str,
    primaryCta: str,
    secondaryCta: str,
    reassurance: str,
    specsNote: str,
    specs: z
      .array(z.object({ prefix: z.string().optional(), value: str, unit: str, text: str }))
      .length(4),
  }),
  demo: z.object({
    concept: str,
    name: str,
    fullName: str,
    phone: str,
    url: str,
    oldUrl: str,
    site: z.object({
      utility: str,
      spanish: str,
      reviews: str,
      logoSub: str,
      nav: strs,
      hotline: str,
      callNow: str,
      eyebrow: str,
      headline: str,
      sub: str,
      call: str,
      start: str,
      checks: strs,
      form: z.object({
        title: str,
        sub: str,
        fields: strs,
        values: z.array(z.string()),
        submit: str,
        note: str,
      }),
      proof: z.array(z.object({ a: str, b: str })).length(4),
      jailsTitle: str,
      jails: z.array(z.object({ name: str, where: str })).min(1),
      agent: z.object({ label: str, name: str, role: str }),
      review: z.object({ text: str, by: str, source: str }),
      chat: str,
      license: str,
    }),
    old: z.object({
      title: str,
      tagline: str,
      nav: strs,
      ticker: str,
      heading: str,
      body: strs,
      review: str,
      phone: str,
      counter: str,
      counterLabel: str,
      footer: str,
      ie: str,
      construction: str,
    }),
  }),
  maps: z.object({
    query: str,
    chips: strs,
    actions: z.tuple([str, str, str]),
    labels: z.object({
      area: str,
      area2: str,
      street1: str,
      street2: str,
      street3: str,
      water: str,
      park: str,
      highway: str,
    }),
    results: z
      .array(
        z.object({
          name: str,
          rating: str,
          reviews: str,
          kind: str,
          distance: str,
          status: str,
          tone: z.enum(['open', 'closed', 'none']),
          photos: z.boolean(),
          website: z.boolean(),
          note: str,
        }),
      )
      .length(3),
  }),
  moment: z.object({
    eyebrow: str,
    title: str,
    lead: str,
    question: str,
    query: str,
    timeline: z.array(z.object({ time: str, text: str })).length(4),
  }),
  /** Ellison & Reyes — the working demo agency, toured screen by screen. */
  flagship: z.object({
    _note: z.string().optional(),
    concept: str,
    title: str,
    lead: str,
    demoCta: str,
    caseCta: str,
    url: str,
    tourLabel: str,
    tourHint: str,
    /** The strip of every page under the hero; `id` is the demo's page path and thumbnail name. */
    strip: z.object({
      title: str,
      hint: str,
      cta: str,
      pages: z.array(z.object({ id: str, label: str })).min(1),
    }),
    groups: z.object({ families: str, office: str }),
    /** `desktop` / `mobile` name captures in public/images/ellison-reyes/. */
    screens: z
      .array(
        z.object({
          group: z.enum(['families', 'office']),
          title: str,
          text: str,
          desktop: str,
          mobile: z.string().optional(),
          alt: str,
        }),
      )
      .min(1),
    facts: z.array(z.object({ value: str, label: str })).min(1),
    close: z.object({ title: str, text: str, cta: str }),
  }),
  compare: z.object({
    eyebrow: str,
    title: str,
    lead: str,
    sliderLabel: str,
    before: str,
    after: str,
    changes: z.array(z.object({ what: str, before: str, after: str })).min(1),
    cta: str,
  }),
  journey: z.object({
    eyebrow: str,
    title: str,
    lead: str,
    steps: z.array(z.object({ name: str, text: str, tag: str })).length(4),
  }),
  assistant: z.object({
    eyebrow: str,
    title: str,
    lead: str,
    points: strs,
    name: str,
    status: str,
    greeting: str,
    inputLabel: str,
    inputPlaceholder: str,
    reset: str,
    you: str,
    waiting: str,
    send: str,
    retry: str,
    offline: str,
    questions: strs,
    phoneTitle: str,
    lockTime: str,
    lockDate: str,
    notification: z.object({ app: str, when: str, actions: strs }),
    demoNote: str,
  }),
  details: z.object({
    eyebrow: str,
    title: str,
    lead: str,
    callBar: titled.extend({ label: str }),
    areas: titled.extend({ counties: strs }),
    estimator: titled.extend({
      bailLabel: str,
      rateLabel: str,
      premiumLabel: str,
      planLabel: str,
      planNote: str,
      perMonth: str,
      disclaimer: str,
    }),
    language: titled.extend({ labels: z.tuple([str, str]), en: str, es: str }),
    maps: titled.extend({ name: str, rating: str, reviews: str, open: str, kind: str }),
    form: titled.extend({ fields: strs, submit: str, step: str }),
    speed: titled.extend({ budget: str }),
    privacy: titled,
  }),
  process: z.object({
    eyebrow: str,
    title: str,
    steps: z.array(z.object({ n: str, title: str, text: str })).min(1),
  }),
  proof: z.object({
    eyebrow: str,
    title: str,
    lead: str,
    logosTitle: str,
    platformsTitle: str,
    platforms: strs,
    trademarkNote: str,
    promisesTitle: str,
    promises: strs,
  }),
  faq: z.object({ eyebrow: str, title: str, items: z.array(qa).min(1) }),
  cta: z.object({ title: str, context: str, services: strs }),
});

export type BailBonds = z.infer<typeof bailBondsSchema>;

const bailBonds = bailBondsSchema.parse(bailBondsJson);

export function getBailBonds(): BailBonds {
  return bailBonds;
}

/* ── placeholders ─────────────────────────────────────────────── */

/** Everything still carrying a placeholder marker — surfaced in the styleguide
 *  and in the Phase 4 report so the owner knows exactly what to replace. */
export function listPlaceholders(): { area: string; detail: string }[] {
  const out: { area: string; detail: string }[] = [];
  if (contact._note) out.push({ area: 'content/contact.json', detail: contact._note });
  if (portfolio._note) out.push({ area: 'content/portfolio.json', detail: portfolio._note });
  if (bailBonds._note) out.push({ area: 'content/bail-bonds.json', detail: bailBonds._note });
  for (const p of projects) {
    if (p._note && !p.placeholder) out.push({ area: `project: ${p.slug}`, detail: p._note });
    if (p.placeholder) {
      out.push({ area: `project: ${p.slug}`, detail: `${p.en.client} — sample project, cover ${p.cover}` });
    }
  }
  for (const loc of ['en'] as const) {
    const s = site[loc];
    const notes: Array<[string, string | undefined]> = [
      ['pages.about', s.pages.about._note],
      ['pages.serviceDetail', s.pages.serviceDetail._note],
      ['pages.legal', s.pages.legal._note],
      ['pricing', s.pricing._note],
    ];
    for (const [area, note] of notes) {
      if (note) out.push({ area: `content/site.${loc}.json → ${area}`, detail: note });
    }
  }
  return out;
}
