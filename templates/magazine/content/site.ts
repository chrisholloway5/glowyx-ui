import { articles } from "@/lib/articles";
import { letters } from "@/lib/letters";
import { subjectPages } from "@/lib/subjects";
import { addressOf, paper } from "./paper";
import { topic as topicWords } from "./words";
import { writers } from "./writers";

export { isSample } from "./paper";

export const site = paper;

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** The pages that aren't made of a file. The menus, the sitemap and all links take the address from here. */
export const pages = {
  home: page("/", `${paper.name}: ${paper.motto}`, paper.description),
  briefs: page(
    "/briefs",
    "In brief",
    "News of a line or three: the road, the slip, the fish, and what was found on the quay. The newest first.",
  ),
  archive: page(
    "/archive",
    "The archive",
    `Everything since ${paper.since}, by year, with a search that looks inside the pieces and shows you the place.`,
  ),
  letters: page(
    "/letters",
    "Letters by mail",
    "Several letters, one address. See what your month would be like, choose, and end each of them with one press.",
  ),
  confirm: page(
    "/letters/confirm",
    "One more press",
    "Say yes to the letters that you have chosen. Until you do, nothing is sent and nothing is kept.",
  ),
  yours: page(
    "/letters/yours",
    "Your letters",
    "Change which letters come to you, or end all of them. Nobody asks you why.",
  ),
  about: page(
    "/about",
    "Who makes it",
    `The people behind ${paper.name}, how they work, what they got wrong, and how to tell them something.`,
  ),
  privacy: page(
    "/privacy",
    "Privacy",
    `What ${paper.name} knows about its readers, what for, and when it is forgotten.`,
  ),
};

/** For the sitemap and the pictures of shared links: with the pages that are made from a file or a list. */
export const allPages = (): Page[] => [
  ...Object.values(pages),
  ...subjectPages().map(({ topic: { name, description }, page, href }) =>
    page === 1
      ? { title: name, description, href }
      : { title: topicWords.page(name, page), description: topicWords.older(name, page), href },
  ),
  ...writers.map(({ name, role, href }) => ({
    title: name,
    description: `${role} at ${paper.name}: who that is, and everything that ${name} has written here.`,
    href,
  })),
  ...articles().map(({ title, summary, href }) => ({ title, description: summary, href })),
  ...letters().map(({ number, subject, preview, href }) => ({
    title: `${subject} (letter ${number})`,
    description: preview,
    href,
  })),
];

/** The page with this address. */
export function pageAt(href: string): Page {
  const found = allPages().find((each) => each.href === href);
  if (!found) throw new Error(`There is no page at ${href}`);
  return found;
}
