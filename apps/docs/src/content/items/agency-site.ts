import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "agency-site",
  title: "Agency",
  description: "A website for a studio or an office that sells projects, and hires people for them.",
  category: "templates",
  keywords: [
    "architecture studio website",
    "design agency website",
    "law firm website",
    "consultancy website",
    "case studies",
    "careers page",
    "book a call",
  ],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "Says in four words what the office does, and shows its work, its work at one scale, its figures and its customers, whose marks can be stopped.",
      sections: [
        "site-header-fullscreen",
        "hero-statement",
        "features-projects",
        "numbers-split",
        "logos-marquee",
        "cta-light",
        "site-footer-wordmark",
      ],
    },
    {
      path: "/work",
      title: "Work",
      does: "Shows all projects, or those of one kind. The kind stands in the address.",
      sections: ["features-projects"],
    },
    {
      path: "/work/beach",
      title: "One project",
      does: "Begins with what came of it, then tells how, with a drawing worked out from three numbers, and leads on to the next two.",
      sections: ["case-study"],
    },
    {
      path: "/services",
      title: "Services",
      does: "Lists what one can ask for, with prices, the way from the first talk to the visit after a year, and answers.",
      sections: ["features-services", "steps-timeline", "questions-split"],
    },
    {
      path: "/services/stairs-in-houses",
      title: "One service",
      does: "Says what one gets and what it costs, has an address of its own, and leads to a talk about just that.",
      sections: [],
    },
    {
      path: "/people",
      title: "People",
      does: "Shows who does what, and among them the places that are free.",
      sections: ["team-leaders", "team-hiring"],
    },
    {
      path: "/jobs/stair-joiner",
      title: "One job",
      does: "Says what one does, gets and needs, and takes an application with files. After its last day it says so and names the others.",
      sections: ["job-page"],
    },
    {
      path: "/contact",
      title: "Contact",
      does: "Offers free times in the visitor's own time zone and books one.",
      sections: ["contact-booking"],
    },
    {
      path: "/imprint",
      title: "Imprint",
      does: "Says who is behind the site, with gaps for what only you know.",
      sections: ["legal-page"],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what the site and its two forms keep, as a sample to write anew.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "A wrong address",
      does: "Guesses which page was meant.",
      sections: ["not-found-page"],
    },
  ],
  libs: ["structured-data"],
  look: {
    pairing: "font-pairing-newsroom",
    settings: {
      brand: "lime",
      gray: "gray",
      corners: "sharp",
      depth: "flat",
      density: "cozy",
      motion: "springy",
    },
  },
  makeItYours: [
    {
      text: "Nearly all words stand in `content/`. The name, the address, the phone and the clock of the office are in `content/office.ts`, and the menus, the imprint, the sitemap and what search engines are told follow from it.",
    },
  ],
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content.",
} as const satisfies Item;
