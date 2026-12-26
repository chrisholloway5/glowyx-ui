import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "portfolio",
  title: "Portfolio",
  description: "A website for one person who shows their work and wants to be asked for more.",
  category: "templates",
  keywords: [
    "designer portfolio",
    "photographer website",
    "freelancer website",
    "personal website",
    "creative portfolio",
    "case studies",
    "cv website",
  ],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "Says in one large sentence what somebody makes. Its words lead to the works of each kind, and beside a plain list the picture of each work comes to the pointer.",
      sections: [],
    },
    {
      path: "/work",
      title: "Work",
      does: "Shows all works, or those of one kind. The kind stands in the address, so a link leads straight to the posters.",
      sections: [],
    },
    {
      path: "/work/low-water",
      title: "One work",
      does: "Tells how one work came about. Its pictures open large and go on by arrow keys and swipes. Each page comes from one list.",
      sections: [],
    },
    {
      path: "/about",
      title: "About",
      does: "Holds a working life with its years, and prints on two sheets.",
      sections: [],
    },
    {
      path: "/notes",
      title: "Notes",
      does: "Lists short texts, the newest first. It looks right with none, with one and with fifty.",
      sections: [],
    },
    {
      path: "/contact",
      title: "Contact",
      does: "Asks for the kind of work, the budget, the day and files, checks them, and offers a mail when it can't send.",
      sections: [],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what the site and its form keep, as a sample to write anew.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "A wrong address",
      does: "Guesses which page was meant.",
      sections: ["not-found-page"],
    },
  ],
  look: {
    pairing: "font-pairing-gallery",
    settings: {
      brand: "vermilion",
      gray: "sand",
      corners: "sharp",
      depth: "flat",
      density: "cozy",
      motion: "calm",
    },
  },
  makeItYours: [{ text: "Later." }],
  accessibility: "Later.",
} as const satisfies Item;
