import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "account-area",
  title: "Accounts and Billing",
  description: "Everything round an account: getting in, settings, a team, a plan and its bills.",
  category: "templates",
  keywords: [
    "authentication pages",
    "login and register",
    "account settings",
    "user management",
    "subscription management",
    "team members",
    "auth flow",
  ],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "The front",
      does: "Three doors in one house front: to sign in, to sign up, and for whoever was invited.",
      sections: [],
    },
    {
      path: "/sign-in",
      title: "Sign in",
      does: "Asks for address and password.",
      sections: ["sign-in-card", "site-header-focus", "site-footer-app"],
    },
  ],
  look: {
    pairing: "font-pairing-clear",
    settings: {
      brand: "indigo",
      gray: "sand",
      corners: "sharp",
      depth: "line",
      density: "normal",
      motion: "calm",
      text: "normal",
      contrast: "system",
    },
  },
  makeItYours: [{ text: "The name, the address and every page stand in `content/site.ts`." }],
  accessibility: "Each page has one h1.",
} as const satisfies Item;
