/**
 * The one table by hand of the templates: what kinds there are, which families each kind has, and the
 * trades a family is made for. An entry names its family, and its trades where they differ.
 * It imports nothing but types, so scripts and client files may both read it.
 */
import type { BlockItem } from "./item.ts";

/** What a template can be made for. */
export const tradeTitles = {
  agency: "Agencies and studios",
  building: "Building and trades",
  charity: "Charities and clubs",
  culture: "Culture",
  education: "Schools and courses",
  events: "Events",
  finance: "Money and finance",
  fitness: "Gyms and fitness",
  food: "Restaurants and food",
  health: "Health and care",
  hotel: "Hotels and stays",
  legal: "Law firms",
  "local-services": "Local services",
  property: "Property",
  "public-service": "Public services",
  retail: "Shops",
  salon: "Hair and beauty",
  software: "Software",
  sports: "Sports",
  travel: "Travel",
} as const;

export type Trade = keyof typeof tradeTitles;
export const trades = Object.keys(tradeTitles) as readonly Trade[];

interface Family {
  title: string;
  /** Only where it holds for most of the family. A template's own `trades` win. */
  trades?: readonly Trade[];
}

const family = (title: string, ...trades: Trade[]): Family =>
  trades.length > 0 ? { title, trades } : { title };

/**
 * The kinds in the order of the gallery, each with its families. `area` is the row a kind stands in
 * over the gallery. No kind has the id of a family, because `?kind=` takes both.
 */
const table = {
  landing: {
    title: "Landing pages",
    area: "Websites",
    families: {
      "landing-tools": family("Software and AI products", "software"),
      "landing-consumer": family("Apps and launches"),
      "landing-food-and-stay": family("Restaurants, hotels and venues"),
      "landing-local": family("Local businesses", "local-services"),
      "landing-care": family("Clinics, schools and advice"),
      "landing-building": family("Building and property", "building"),
      "landing-people": family("Studios and portfolios", "agency"),
      "landing-culture": family("Culture and courses", "culture"),
      "landing-community": family("Charities, clubs and weddings"),
      "landing-sound-and-letters": family("Music, podcasts and letters", "culture"),
      "public-service": family("Public services", "public-service"),
    },
  },
  heroes: {
    title: "Heroes",
    area: "Websites",
    families: {
      "heroes-plain": family("Heroes of words"),
      "heroes-product": family("Heroes with a product", "software"),
      "heroes-picture": family("Heroes with a picture"),
      "heroes-form": family("Heroes with a form"),
      "heroes-media": family("Heroes with film or sound"),
      "heroes-mosaic": family("Heroes as a mosaic"),
      "heroes-atmosphere": family("Heroes over an effect"),
      "heroes-editorial": family("Editorial heroes"),
      "heroes-trade": family("Heroes for a trade"),
    },
  },
  frames: {
    title: "Headers and footers",
    area: "Websites",
    families: {
      "site-headers": family("Site headers"),
      "site-headers-special": family("Site headers for a purpose"),
      "site-footers": family("Site footers"),
      "site-footers-special": family("Site footers for a purpose"),
      announcements: family("Announcement bars"),
      "announcements-service": family("Service notices"),
      "page-intros": family("Page openings"),
    },
  },
  features: {
    title: "Features",
    area: "Websites",
    families: {
      "feature-basics": family("Feature sections"),
      bento: family("Bento grids"),
      "feature-showcases": family("Feature showcases"),
      "feature-hands-on": family("Features to try"),
      "feature-details": family("Features in detail"),
      steps: family("How it works"),
      integrations: family("Integrations", "software"),
    },
  },
  pricing: {
    title: "Pricing",
    area: "Websites",
    families: {
      "pricing-plans": family("Pricing plans"),
      "pricing-calculators": family("Pricing calculators"),
      comparison: family("Comparisons"),
    },
  },
  proof: {
    title: "Customers and proof",
    area: "Websites",
    families: {
      "testimonials-still": family("Testimonials"),
      "testimonials-moving": family("Testimonials that move"),
      "testimonials-evidence": family("Testimonials with evidence"),
      stories: family("Customer stories and press"),
      logos: family("Logo walls"),
      numbers: family("Numbers"),
    },
  },
  contact: {
    title: "Contact and calls to action",
    area: "Websites",
    families: {
      "calls-plain": family("Calls to action"),
      "calls-guided": family("Calls to action with guidance"),
      "contact-forms": family("Contact forms"),
      "contact-ways": family("Ways to reach you"),
      newsletter: family("Newsletters"),
      questions: family("Questions and answers"),
    },
  },
  writing: {
    title: "Articles and docs",
    area: "Websites",
    families: {
      "blog-lists": family("Blog lists"),
      "blog-pages": family("Blog pages"),
      article: family("Parts of an article"),
      reading: family("Documentation and search", "software"),
      resources: family("Guides to download"),
      "product-news": family("Changelogs and releases", "software"),
    },
  },
  pages: {
    title: "Company and small pages",
    area: "Websites",
    families: {
      "company-pages": family("Company pages"),
      about: family("About sections"),
      team: family("Teams"),
      hiring: family("Jobs"),
      events: family("Events", "events"),
      legal: family("Legal pages"),
      "small-pages": family("Small pages"),
      "error-pages": family("Error pages"),
      "service-state": family("Service status", "software"),
    },
  },
  shop: {
    title: "Shop",
    area: "Shops",
    families: {
      "shop-home": family("Shop front", "retail"),
      "shop-lists": family("Product lists", "retail"),
      "product-pages": family("Product pages", "retail"),
      cart: family("Carts", "retail"),
      checkout: family("Checkouts", "retail"),
      orders: family("Orders and parcels", "retail"),
      returns: family("Returns", "retail"),
      "shop-account": family("Customer accounts", "retail"),
      gifts: family("Gifts", "retail"),
      marketplace: family("Marketplaces", "retail"),
      food: family("Food to order", "food"),
      counter: family("At the counter", "retail", "food"),
      trade: family("Selling to companies", "retail"),
      invoices: family("Invoices and offers"),
    },
  },
  bookings: {
    title: "Bookings and tickets",
    area: "Shops",
    families: {
      booking: family("Bookings", "local-services"),
      stays: family("Places to stay", "hotel", "travel"),
      tickets: family("Tickets", "events"),
    },
  },
  dashboards: {
    title: "Dashboards",
    area: "Apps",
    families: {
      "dashboards-growth": family("Growth dashboards", "software"),
      "dashboards-marketing": family("Marketing dashboards"),
      "dashboards-money": family("Money dashboards", "finance"),
      "dashboards-company": family("Company dashboards"),
      "dashboards-technical": family("Technical dashboards", "software"),
      "dashboards-on-site": family("Dashboards for work on site"),
      "dashboards-hospitality": family("Dashboards for guests"),
      "dashboards-public": family("Public dashboards", "public-service"),
      "dashboards-personal": family("Personal dashboards"),
      "dashboards-wall": family("Dashboards for one screen"),
      "dashboard-basics": family("Parts of a dashboard"),
      "dashboard-figures": family("Key figures"),
      "dashboard-charts": family("Chart panels"),
      "dashboard-explaining": family("Panels that explain"),
      "dashboard-operations-panels": family("Live panels"),
      "dashboard-reports": family("Reports to send"),
    },
  },
  accounts: {
    title: "Sign-in and first steps",
    area: "Apps",
    families: {
      "sign-in": family("Sign-in"),
      "sign-up": family("Sign-up"),
      recovery: family("Forgotten passwords"),
      verify: family("Checks and consent"),
      onboarding: family("First steps"),
      invites: family("Invitations"),
    },
  },
  settings: {
    title: "Settings",
    area: "Apps",
    families: {
      "settings-frame": family("Settings screens"),
      "settings-you": family("Personal settings"),
      "settings-security": family("Security settings"),
      "settings-workspace": family("Workspace settings"),
      "settings-billing": family("Billing settings"),
      "settings-developers": family("Developer settings", "software"),
      themes: family("Theme galleries"),
    },
  },
  work: {
    title: "Work screens",
    area: "Apps",
    families: {
      "work-shells": family("App shells"),
      "work-tables": family("Tables"),
      "work-lists": family("Lists"),
      "work-details": family("Records"),
      "work-forms": family("Forms"),
      "work-public-forms": family("Forms for everybody"),
      "work-wizards": family("Wizards"),
      "work-tasks": family("Tasks"),
      "work-projects": family("Projects"),
      "work-calendars": family("Calendars and plans"),
      "work-queues": family("Queues to decide"),
      "work-files": family("Files"),
      "work-writing": family("Writing"),
      "work-together": family("Meetings and ideas"),
      "work-makers": family("Builders"),
      "work-reports": family("Report screens"),
      "work-operations": family("Operations", "software"),
      "work-on-the-road": family("Work on the road"),
    },
  },
  assistants: {
    title: "AI",
    area: "Apps",
    families: {
      "ai-chat": family("AI chats", "software"),
      "ai-work": family("AI beside your work", "software"),
      "ai-knowledge": family("AI answers", "software"),
      "ai-agents": family("AI agents", "software"),
      "ai-media": family("AI for sound and pictures", "software"),
    },
  },
  social: {
    title: "Messages and media",
    area: "Apps",
    families: {
      "chat-people": family("Chats"),
      mail: family("Mail"),
      calls: family("Calls"),
      support: family("Customer support"),
      feed: family("Feeds"),
      "social-basics": family("Profiles and notifications"),
      community: family("Communities"),
      comments: family("Comments"),
      photos: family("Photos"),
      video: family("Video"),
      music: family("Music and podcasts"),
    },
  },
  phone: {
    title: "Phone screens",
    area: "Apps",
    families: {
      "phone-basics": family("Phone screens to start with"),
      "phone-tasks": family("Phone screens for a task"),
      "phone-money": family("Phone screens for money", "finance"),
      "phone-places": family("Phone screens for places"),
    },
  },
} as const satisfies Readonly<
  Record<string, { title: string; area: string; families: Readonly<Record<string, Family>> }>
>;

export type BlockKind = keyof typeof table;
export type BlockFamily = {
  [Kind in BlockKind]: keyof (typeof table)[Kind]["families"];
}[BlockKind];

export const blockKinds = Object.keys(table) as readonly BlockKind[];

const kindOfFamily = new Map<string, BlockKind>(
  blockKinds.flatMap((kind) => Object.keys(table[kind].families).map((id) => [id, kind] as const)),
);
const families = new Map<string, Family>(
  blockKinds.flatMap((kind) => Object.entries<Family>(table[kind].families)),
);

/** Every family, in the order of the gallery. */
export const blockFamilies = [...families.keys()] as readonly BlockFamily[];

export const isKind = (id: string): id is BlockKind => Object.hasOwn(table, id);
export const isFamily = (id: string): id is BlockFamily => families.has(id);
export const isTrade = (id: string): id is Trade => Object.hasOwn(tradeTitles, id);

/** What people read for a kind, a family, a trade. */
export const kindTitle = (id: BlockKind): string => table[id].title;
export const familyTitle = (id: BlockFamily): string => families.get(id)?.title ?? id;
export const tradeTitle = (id: Trade): string => tradeTitles[id];

/** The row of kinds that this one stands in over the gallery: "Websites", "Shops", "Apps". */
export const areaOf = (id: BlockKind): string => table[id].area;
export const kindOf = (id: BlockFamily): BlockKind => kindOfFamily.get(id) as BlockKind;
export const familiesOf = (id: BlockKind): readonly BlockFamily[] =>
  Object.keys(table[id].families) as BlockFamily[];

/** The trades a template is made for: its own, else its family's. */
export const tradesOf = (item: Pick<BlockItem, "family" | "trades">): readonly Trade[] =>
  item.trades ?? (item.family && families.get(item.family)?.trades) ?? [];

/**
 * What finds a template beside its title, the names people type first. Search and the gallery both
 * look here, so that they find the same.
 */
export function templateWords(item: Pick<BlockItem, "keywords" | "family" | "trades">): string[] {
  const { keywords, family } = item;
  const own = family ? [familyTitle(family), kindTitle(kindOf(family))] : [];
  return [...new Set([...keywords, ...own, ...tradesOf(item).map(tradeTitle)])];
}
