import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "software-site",
  title: "Software Product",
  description:
    "A website for a product that teams buy on the web, with prices and a page per feature.",
  category: "templates",
  keywords: [
    "saas",
    "startup",
    "landing page",
    "product website",
    "pricing page",
    "marketing site",
  ],
  trades: ["software"],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "Shows what the product does, on a screen that stands up as people scroll and in tabs that change what is seen.",
      sections: [
        "site-header-menus",
        "hero-screen-below",
        "logos-row",
        "features-tabs",
        "features-rows",
        "testimonials-grid",
        "cta-centered",
        "site-footer-columns",
      ],
    },
    {
      path: "/pricing",
      title: "Prices",
      does: "Compares the plans. Monthly or yearly turns every price, the table says what is in each, and below stand the questions that keep people from buying.",
      sections: ["pricing-cards", "pricing-table", "questions-accordion", "cta-bar"],
    },
    {
      path: "/features/board",
      title: "A feature",
      does: "Tells one thing the product does in full. Each comes from one list.",
      sections: ["page-intro-plain", "features-split", "features-grid", "cta-bar"],
    },
    {
      path: "/contact",
      title: "Contact",
      does: "Says who answers and when. The form keeps what somebody wrote when it can't be sent, and offers to send it as an email.",
      sections: ["contact-split"],
    },
    {
      path: "/changelog",
      title: "What's new",
      does: "Says what has changed and what it means for people's next event. They can search it, look at one kind of change, and follow it by feed or by mail.",
      sections: ["changelog-page", "newsletter-inline"],
    },
    {
      path: "/changelog/one-number",
      title: "One piece of news",
      does: "Tells in full what is new, whom it helps and what there is to do, with every change of the release below it. For the few that need more than a line.",
      sections: ["article-header", "article-end", "cta-bar"],
    },
    {
      path: "/terms",
      title: "Terms of use",
      does: "Can be read, quoted by number and printed, with a summary that leads to the parts. A sample text, which says so until yours stands there.",
      sections: ["legal-page"],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what the product knows about people, what for and for how long, in the same way. A sample too.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "For a wrong address",
      does: "Names the page that was probably meant, and those that most people look for.",
      sections: ["not-found-page"],
    },
  ],
  libs: ["feed-xml"],
  look: {
    pairing: "font-pairing-launch",
    settings: { brand: "violet", gray: "gray", corners: "large", depth: "soft" },
  },
  makeItYours: [
    {
      text: "The name, the address and every page stand in `content/site.ts`. The words, the menus, the links, the sitemap and the pictures of shared links follow from it. The logo of the header and the footer is in `content/brand.tsx`, and that of the browser's tab in `app/icon.svg`.",
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`. Two places don't follow a new colour by themselves: `colour` in `content/site.ts`, which the pictures of shared links and the bar on a phone take, and `app/icon.svg`. Other typefaces also go into `app/fonts.ts`, which fetches them early.",
    },
    {
      text: "Prices, currency and what is in each plan stand once, in `content/prices.ts`: the cards, the table, the form and the sentences about the free plan take them from there. The features stand in `content/features.ts`, and what their pages say in `content/feature-pages.tsx`.",
    },
    {
      text: "The news stands in `components/changelog-page/changelog-page-data.tsx`, the newest release first. The page and its feed, `/changelog/feed.xml`, are both written from it. A release that needs a page of its own gets a line in `content/stories.ts` and its words in `content/story-pages.tsx`.",
    },
    {
      text: "The terms and the privacy notice are samples for a company that doesn't exist, and a notice above both says so. They are no legal advice. Put your own into `components/legal-page/legal-page-data.tsx` and `content/privacy.tsx`, and have a lawyer read them.",
    },
    {
      text: "The pictures of the product lie in `public/product/`, by day and by night, and with a part of each for phones. Put yours there under the same names, and say in `content/pictures.ts` what they show.",
    },
    {
      text: "The site runs without a server, and its three forms send nothing until one answers. Put your requests into `startPlan` in `lib/start.ts`, `send` in `components/contact-split/contact-split-form.tsx` and `subscribe` in `components/newsletter-inline/newsletter-inline-sample.ts`.",
    },
    {
      text: "Before it goes live, change the web address in `content/site.ts`, the phone number and the street in `components/contact-split/contact-split-data.tsx`, and the customers and quotes, who are invented. The readme lists all of it.",
    },
  ],
  size: {
    limit: 370_000,
    why: "Next puts code that several of the ten pages share into common files, so the first page also loads some that only others use.",
  },
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content.",
} as const satisfies Item;
