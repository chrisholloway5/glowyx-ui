import type { Metadata } from "next";
import { categories, hasPage, itemHref, kinds } from "../../content/kinds.ts";
import { items } from "../../lists/items.ts";
import type { EntryGroup } from "../find-pieces";
import { OverviewList } from "../overview-list";
import { PageHeader } from "../prose";

interface Facts {
  title: string;
  noun: string;
  lead: (count: number) => string;
}

/** What the list of each folder of /docs/ says over it. */
const facts: Readonly<Record<string, Facts>> = {
  components: {
    title: "Components",
    noun: "components",
    lead: (count) =>
      `All ${count} components, with the charts and the effects. Every component's page has a live preview, the code, the props and accessibility notes.`,
  },
  blocks: {
    title: "Templates",
    noun: "templates",
    lead: () => "Sections and whole pages made of the components, to copy and make your own.",
  },
  hooks: {
    title: "Hooks",
    noun: "hooks",
    lead: () => "What the components use themselves, for components of your own.",
  },
  themes: {
    title: "Themes",
    noun: "themes",
    lead: () => "Colours and corners for light and dark mode, to import or to copy.",
  },
  fonts: {
    title: "Fonts",
    noun: "fonts",
    lead: () => "Openly licensed typefaces that go with the components.",
  },
};

const piecesOf = (page: string) =>
  items.filter(hasPage).filter(({ kind }) => kinds[kind].page === page);

function factsOf(page: string): Facts {
  const found = facts[page];
  if (!found) throw new Error(`site/pages/overview.tsx doesn't know the folder "${page}"`);
  return found;
}

export function overviewMetadata(page: string): Metadata {
  const { title, lead } = factsOf(page);
  return { title, description: lead(piecesOf(page).length) };
}

/** The page with all pieces whose pages stand in one folder of /docs/. */
export function Overview({ page }: { page: string }) {
  const { title, noun, lead } = factsOf(page);
  const pieces = piecesOf(page);
  const groups: EntryGroup[] = Object.entries(categories).flatMap(([id, category]) => {
    const entries = pieces
      .filter((item) => item.category === id)
      .map((item) => ({
        id: item.id,
        title: item.title,
        href: itemHref(item),
        description: item.description,
        keywords: item.keywords,
      }));
    return entries.length > 0 ? [{ id, title: category, entries }] : [];
  });
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title={title}>{lead(pieces.length)}</PageHeader>
      <OverviewList groups={groups} noun={noun} previews={page === "blocks"} />
    </div>
  );
}
