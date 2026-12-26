/** Set when the app stands below a path, such as "/assistant". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name, here and nowhere else. */
const name = "Tabbershaw";

export const site = {
  name,
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://ask.tabbershaw.example",
  email: "press@tabbershaw.example",
  description: `Ask the papers of ${name}, an orchard that sixty people look after together.`,
  /** Of the pictures that stand beside a shared link, and of the bar around the page on a phone. */
  colour: "#a81c4a",
  /** The name under which browsers keep conversations and settings. With another one, people start with nothing. */
  keptAs: "tabbershaw",
  /** How numbers, sums and days are written. */
  locale: "en-GB",
  /**
   * Says below the box to ask in, and in the settings, that no real assistant answers. Set it to `false` once
   * lib/assistant.ts asks yours.
   */
  isPretend: true,
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

/** The address of a path that Next names without what the app stands below. */
export const addressOf = (path: string) => `${base}${path}`;

/** The other way round, for Next's own router, which puts it before every address by itself. */
export const pathOf = (href: string) => href.slice(base.length) || "/";

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** Every page, once. The menu, the sitemap and all links take the address from here. */
export const pages = {
  start: page(
    "/",
    "New conversation",
    `Ask how ${name} presses, prunes and picks, and see in which paper the answer stands.`,
  ),
  chat: page(
    "/chat",
    "Conversation",
    "One conversation, with every question as a card and its tab at the edge of the sheet.",
  ),
  chats: page(
    "/chats",
    "All conversations",
    "Search every conversation that this browser keeps, down to the sentence that you remember.",
  ),
  files: page(
    "/files",
    "Files",
    "The papers that the assistant reads, and those that you add, with every passage it points to.",
  ),
  settings: page(
    "/settings",
    "Settings",
    "How the assistant answers you, what it has used, and what this browser keeps.",
  ),
  privacy: page(
    "/privacy",
    "Privacy",
    "What stays in your browser, what is sent to be answered, and what nobody ever sees.",
  ),
};

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => Object.values(pages);

/** On a site of plain files each page is a folder, and not every host finds it without the slash. */
const folder = process.env.NEXT_PUBLIC_WITHOUT_SERVER ? "/" : "";

/** A conversation, and a question in it. */
export const chatHref = (id: string, question?: string) =>
  `${pages.chat.href}${folder}?c=${encodeURIComponent(id)}${question ? `#${question}` : ""}`;

/** A file, and a passage in it. */
export const fileHref = (id: string, at?: string) =>
  `${pages.files.href}?file=${encodeURIComponent(id)}${at ? `#${at}` : ""}`;
