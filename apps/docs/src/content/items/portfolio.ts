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
      does: "Says in one large sentence what somebody makes. Its words lead to the works of each kind, and in a plain list of all works, the picture of each comes to the pointer.",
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
      does: "Holds a story and a working life with its years, and prints both on two sheets.",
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
  makeItYours: [
    {
      text: "All words stand in `content/` and all pictures in `public/work/`. The name, the address and every page are in `content/site.ts`, and the menus, the sitemap and the pictures of shared links follow from it.",
    },
    {
      text: "The works are one list, `content/projects.ts`. A new one in it gets its page, its place in the filter and in the sitemap by itself. The kinds stand at the top of that file: rename them, and TypeScript names every work that still has an old one.",
    },
    {
      text: "A picture needs its file, its size in pixels and a sentence for those who don't see it. Any shape does: the page keeps its place until it arrives.",
      code: '{ src: addressOf("/work/boat.jpg"), width: 2400, height: 1600, alt: "A red boat on dry sand." }',
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`. Two places don't follow a new colour by themselves: `colour` in `content/site.ts`, which the pictures of shared links and the bar on a phone take, and `app/icon.svg`.",
    },
    {
      text: "The form sends nothing until your server answers, and says so. Put your request into `send` in `lib/send.ts`.",
    },
    {
      text: "Before it goes live, change the web address in `content/site.ts`, and put your own works, years and notes in place of the samples: the person, the customers and the places are invented. The privacy notice is a sample too and no legal advice. The readme lists all of it.",
    },
  ],
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content. Every picture has a sentence for those who don't see it. The filter says how many works are left, and with reduced motion the pictures change places without gliding.",
} as const satisfies Item;
