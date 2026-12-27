import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "agency-site",
  title: "Agency",
  description:
    "A website for a studio or an office that sells projects, and hires people for them.",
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
      text: "Projects, services, people and jobs are files in `content/`, and the name of a file is its address. Copy one, and it has its page, its place in the lists and in the sitemap. If something is missing in it, the build names the file and the line.",
      code: `---
title: 71 steps around a water tower
finished: 2025-04-25
results:
- 0 | bricks cut | The mortar was gone in 212 joints.
---
The first paragraph.`,
    },
    {
      text: "The name, the address, the phone and the clock of the office are in `content/office.ts`. The menus, the imprint, the sitemap and what search engines are told follow from it.",
    },
    {
      text: "A job says until when one can apply. The day after, its form is gone, and its page says so and names the other jobs.",
    },
    {
      text: "Bookings and applications go to the server that you name in `content/office.ts`. Until then a stand-in answers in the browser, and both forms say that nobody reads them. `lib/server.ts` says what your server is asked.",
    },
    {
      text: "The office builds stairs, so its pages go down steps. The readme names the three places that know what a stair is, for whoever sells something else.",
    },
    {
      text: "The look stands in `content/look.ts`, `app/look.css` and at the top of `app/globals.css`. Two places don't follow a new colour by themselves: `colour` in `content/office.ts` and `app/icon.svg`.",
    },
    {
      text: "The office, its stairs, its people and its customers are invented, and the foot of every page says so until you change one line. The imprint has gaps for what only you know, the privacy notice is a sample, and neither is legal advice. The readme lists what to do before it goes live.",
    },
  ],
  size: {
    limit: 430_000,
    styles: 90_000,
    why: "The page for a talk shows free days and times at once, with a choice of time zones, and holds the form that follows them. That of a job takes files, keeps a draft and checks each field. The others stay below 320 kB. Ten kinds of pages use a calendar, sliders, a timeline and two forms, whose styles are one file.",
  },
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content. The steps and the figures on them are ornaments that a screen reader leaves out, and what they show stands in words as well. The marks that glide have a button that stops them, and with reduced motion nothing on the steps moves. Times are shown in the visitor's own time zone, with the office's beside it.",
} as const satisfies Item;
