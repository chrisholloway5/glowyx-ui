import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "docs-page",
  category: "website-templates",
  family: "reading",
  trades: ["software"],
  title: "Documentation Page",
  description:
    "The list of all pages, your text, and what is on the page, down to a phone and to paper.",
  keywords: [
    "docs page",
    "documentation layout",
    "handbook",
    "guide",
    "sidebar tree",
    "table of contents",
    "mdx",
    "article",
  ],
  stage: true,
  usage: `import { SitePage } from "glowyx-ui";
import { DocsPage } from "@/components/docs-page/docs-page";
import { tree } from "@/components/docs-page/docs-page-data";
import { placeInTree } from "@/components/docs-page/docs-page-places";
import { SiteFooterDocs } from "@/components/site-footer-docs/site-footer-docs";
import { SiteHeaderDocs } from "@/components/site-header-docs/site-header-docs";

export default function Page() {
  const path = "/docs/write-together";
  const { previous, next } = placeInTree(tree, path);
  return (
    <SitePage headerHeight="5.5rem">
      <SiteHeaderDocs path={path} />
      <DocsPage
        path={path}
        foot={<SiteFooterDocs path={path} previous={previous} next={next} />}
      />
    </SitePage>
  );
}`,
  makeItYours: [
    {
      text: "The text is yours: whatever stands between the tags, from Markdown, MDX or a CMS. The sample's is in `docs-page-text.tsx`, and goes as soon as you give your own.",
      code: '<DocsPage path="/docs/install" title="Install it" lead="It takes two minutes.">\n  <Text />\n</DocsPage>',
    },
    {
      text: "Give it the headings of the text, with their addresses, and the list beside it comes from the server. Most Markdown tools can write them. Without them the page collects them once it runs.",
      code: '<DocsPage headings={[{ id: "first", label: "The first run" }, { id: "why", label: "Why", level: 3 }]} />',
    },
    {
      text: "`tree` in `docs-page-data.tsx` holds all pages by group. The line above the title and the pages before and after follow from it. More than 24 pages fold up by group, and a page may have pages under it.",
      code: '{ title: "Host the server", href: "/docs/host", mark: "New", pages: [{ title: "With Docker", href: "/docs/host/docker" }] }',
    },
    {
      text: "`docs-page-parts.tsx` has what plain Markdown lacks: headings with a link, tabs that change together on all pages, and a table of options. Hand them to MDX as its components.",
      code: "const components = { h2: DocsHeading, Tabs: DocsTabs, Options: DocsOptions, Note: Callout };",
    },
    {
      text: "`notice` stands below the title, for a page that is a draft, out of date or not translated. Documentation Header says by itself that a version is old.",
      code: '<DocsPage notice={{ text: "This page isn\'t translated yet.", link: { label: "Translate it", href: "/translate" } }} />',
    },
    {
      text: "`remember` notes in the reader's browser which pages were opened, so that Documentation Home Page can offer the last one again. Nothing is sent. It is off until you turn it on.",
      code: "<DocsPage remember />",
    },
    {
      text: "`inMain` is for a layout that has a `main` round its pages already.",
      code: "<DocsPage inMain />",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Comes to a link that skips the list of pages, and then to the list.",
    },
    {
      keys: "Enter or Space on a group",
      action: "Opens and closes it, in a list of more than 24 pages.",
    },
    {
      keys: "Escape",
      action: "Closes the list of pages or of headings on a phone, and goes back to its button.",
    },
  ],
  accessibility:
    "The list of pages, the text and the list of headings are three landmarks, each with a name of its own. The list of pages is made of links and buttons that open groups, and not a tree widget, since it is there to go to pages. The open page is marked with `aria-current`. An option's name is the heading of its row, so it is read with what the option does. Without scripts all groups are open and all tabs stand below each other, and so they do on paper, where links have their addresses beside them.",
  motion:
    "The mark in the list of headings glides from one to the next, and on a phone the list of pages slides in. With reduced motion both are there at once.",
} as const satisfies Item;
