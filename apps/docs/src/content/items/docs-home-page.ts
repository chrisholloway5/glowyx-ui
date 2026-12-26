import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "docs-home-page",
  category: "website-templates",
  family: "reading",
  trades: ["software"],
  title: "Documentation Home Page",
  description:
    "The front door of a documentation: a way in for people who are new, and one for all others.",
  keywords: [
    "docs landing",
    "documentation overview",
    "getting started",
    "handbook",
    "guide",
    "help",
    "knowledge base",
    "search",
  ],
  stage: true,
  usage: `import { SitePage } from "glowyx-ui";
import { DocsHomePage } from "@/components/docs-home-page/docs-home-page";
import { SiteFooterDocs } from "@/components/site-footer-docs/site-footer-docs";
import { SiteHeaderDocs } from "@/components/site-header-docs/site-header-docs";

export default function Page() {
  return (
    <SitePage headerHeight="5.5rem">
      <SiteHeaderDocs path="/docs" results="/search" />
      <DocsHomePage results="/search" />
      <SiteFooterDocs path="/docs" previous={null} next={null} question={false} width="xl" />
    </SitePage>
  );
}`,
  makeItYours: [
    {
      text: "`tree` is the list of all pages that Documentation Page has, with a line for each group. Let both take it from one file, and a page that moves or gets a new name is right in both.",
      code: '{ title: "Publish", lead: "Bring a finished text to where it is read.", pages: [{ title: "Links that stay", href: "/docs/links" }] }',
    },
    {
      text: "The steps, the pages most looked up and all other links name a page by the last part of its address. Title and address come from `tree`. For an older version hand in its own list: what it lacks is left out, and no link leads into another version.",
      code: '<DocsHomePage tree={version2} steps={[{ page: "install", text: "One package.", minutes: 2 }]} />',
    },
    {
      text: "The page offers what somebody read last once Documentation Page notes it, which it does with `remember`. It stays in the reader's browser.",
      code: "<DocsPage remember path={path} />",
    },
    {
      text: "The search goes to the page in `results` with the words as `?q=`. `null` leaves it out, for a header that has one.",
      code: '<DocsHomePage results="/docs/search" />',
    },
    {
      text: "Count the pages most looked up yourself, and say when you did. Without a day, the line goes.",
      code: '<DocsHomePage top={{ counted: null, pages: [{ page: "keys" }, { page: "export" }] }} />',
    },
    {
      text: "Every part goes with an empty list: `questions`, `steps`, `choices`, `changes`, `help`.",
      code: "<DocsHomePage choices={[]} changes={[]} />",
    },
  ],
  keyboard: [
    { keys: "Enter in the search", action: "Goes to the results." },
    { keys: "Enter or Space on “3 more pages”", action: "Unfolds the rest of a subject." },
  ],
  accessibility:
    "The headings are the map of the documentation: one for each part, and one for each subject below “All subjects”. A subject isn't a link round other links, as each page is one of its own. A step whose page was opened says so in words as well as with a tick. Without scripts everything is there, and the search goes to its results.",
  motion: "None, but the arrow of a fold, which turns at once with reduced motion.",
} as const satisfies Item;
