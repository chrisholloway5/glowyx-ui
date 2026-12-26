import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "magazine",
  title: "Magazine",
  description:
    "A magazine for several writers, with articles as files, letters by mail and a feed.",
  category: "templates",
  keywords: [
    "blog",
    "newspaper",
    "journal",
    "publication",
    "newsletter archive",
    "several authors",
    "Markdown articles",
  ],
  trades: ["media"],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Front page",
      does: "Fills its places from marks at the articles: a cover, a lead, two opinions, news of a line, and a band for each subject.",
      sections: [
        "site-header-publication",
        "blog-magazine",
        "newsletter-preview",
        "site-footer-publication",
      ],
    },
    {
      path: "/read/back-in-the-water",
      title: "An article",
      does: "Has its contents beside it, notes in the margin and at the foot, and what was put right. It prints, and leads on to the next part.",
      sections: ["article-page", "article-author", "article-related"],
    },
    {
      path: "/topics/boats",
      title: "A subject",
      does: "Says where to begin and why, lays out a series in its order, and has the rest by date and by pages.",
      sections: ["blog-topic"],
    },
    {
      path: "/writers/ines",
      title: "A writer",
      does: "Has everything by one hand, what is on the desk now, how to write to them, and a feed of their own.",
      sections: ["blog-author"],
    },
    {
      path: "/archive",
      title: "The archive",
      does: "Lists every year, also the one in which nothing came out. Its search looks inside the pieces, in the browser, and marks the words.",
      sections: ["blog-archive"],
    },
    {
      path: "/letters",
      title: "Letters by mail",
      does: "Offers five letters for one address and adds up how many mails that makes in a month. A link in a mail makes it certain.",
      sections: ["newsletter-topics"],
    },
    {
      path: "/letters/41",
      title: "One letter",
      does: "Shows a letter that went out. The mail itself is made of the same file, in the same look, as HTML and as plain text.",
      sections: ["newsletter-inline"],
    },
    {
      path: "/briefs",
      title: "In brief",
      does: "Has the news of a line or three, day by day, each with an address of its own.",
      sections: [],
    },
    {
      path: "/about",
      title: "Who makes it",
      does: "Names everybody, says how they work, and lists every mistake that was put right.",
      sections: [],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what the paper knows about its readers. A sample text, which says so until yours stands there.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "For a wrong address",
      does: "Names the piece that was probably meant, and those that most people look for.",
      sections: ["not-found-page"],
    },
  ],
  libs: ["feed-xml", "structured-data"],
  look: {
    pairing: "font-pairing-literary",
    settings: {
      brand: "cyan",
      gray: "slate",
      corners: "square",
      depth: "flat",
      density: "normal",
      motion: "calm",
    },
  },
  makeItYours: [
    {
      text: "The name, the address, the language and the time zone stand in `content/paper.ts`, and every link, date, feed and mail follows it.",
    },
    {
      text: "An article is a file in `content/articles/`, and its name is its address. Its head says who wrote it, on what, and where it stands on the front page.",
    },
    {
      text: "What it is about stands in `content/topics.ts`, and who writes in `content/writers.ts`. An article that names somebody who isn't there stops the build and says in which line.",
    },
    {
      text: "The letters to choose from are in `content/newsletters.ts`, and those that went out in `content/letters/`, a file each. The pages, the mails and the archive are made of them.",
    },
    {
      text: "The sky and the water are two colours at the top of `app/globals.css`, and `level` in `content/paper.ts` says how high the water stands in the name. The pictures lie in `public/pictures/`.",
    },
    {
      text: "Addresses for the letters go nowhere until a server of yours takes them, and the pages say so. The functions to fill in stand in `lib/server.ts`.",
    },
    {
      text: "The privacy notice is a sample for a magazine that doesn't exist, and no legal advice. Put your own into `content/privacy.tsx`, and have a lawyer read it.",
    },
  ],
  size: {
    limit: 385_000,
    styles: 95_000,
    why: "An article is the heaviest page: its contents follow the reader, its notes open beside the line, and each of its headings can be sent to somebody. The bar above has a sheet for a phone, and a menu for the subjects without room. The eleven kinds of pages use some seventy pieces, whose styles are one file.",
  },
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content. A picture has words for whoever doesn't see it, and the build stops where they are missing. What the water covers in a title is still text of enough contrast.",
} as const satisfies Item;
