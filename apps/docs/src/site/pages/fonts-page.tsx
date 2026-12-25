import type { FontItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { items } from "../../lists/items.ts";
import { DocsPage } from "../docs-page";
import { FontLines, type LineRow } from "../fonts/font-lines";
import { FontsGallery } from "../fonts/fonts-gallery";
import { lineRows } from "../fonts/line-rows";
import {
  byScript,
  classTitles,
  type Family,
  isFamily,
  isLatin,
  mixed,
  scriptsOf,
} from "../fonts/order";
import { PairingCard } from "../fonts/pairing-card";
import { lookOf } from "../fonts/pairing-look";

const fonts = items.filter((item) => item.kind === "font") as readonly FontItem[];
const families = fonts.filter(isFamily);
const pairings = fonts.filter(({ pairing }) => pairing);
const byId = new Map(fonts.map((font) => [font.id, font]));

function Group({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    // A group with nothing left in it goes with its heading.
    <section aria-labelledby={id} className="pt-14 [&:not(:has(li:not([hidden])))]:hidden">
      <h2 id={id} className="font-bold text-2xl tracking-tight">
        {title}
      </h2>
      {note ? <p className="max-w-3xl pt-1 text-muted-foreground">{note}</p> : null}
      {children}
    </section>
  );
}

/** Every font in the visitor's own words, and the pairings. */
export function FontsPage() {
  const latin = mixed(families.filter(isLatin));
  const others = byScript(families.filter((item) => !isLatin(item)));
  const { lines, tables } = lineRows(families);
  const linesOf = (some: readonly Family[]) => some.map((item) => lines.get(item) as LineRow);
  return (
    <DocsPage
      title="Fonts"
      lead={`${families.length} open typefaces, served from this site. Type your own words and read them in every one.`}
      sections={[]}
      wide={
        <FontsGallery
          classes={Object.entries(classTitles)
            .filter(([id]) => families.some(({ about }) => about.class === id))
            .map(([id, title]) => ({ id, title }))}
          scripts={scriptsOf(families)}
          parts={[
            { id: "scripts", title: `${others.length} for other scripts` },
            { id: "pairings", title: `${pairings.length} pairings` },
          ]}
        >
          <FontLines label="Fonts for Latin letters" lines={linesOf(latin)} tables={tables} />
          <Group
            id="scripts"
            title="For other scripts"
            note="Each stands beside the page's own font and is used for the text of its languages."
          >
            <div className="pt-4">
              <FontLines label="Fonts for other scripts" lines={linesOf(others)} tables={tables} />
            </div>
          </Group>
          <Group
            id="pairings"
            title="Pairings"
            note="A font for headings, one for text and one for code that go together."
          >
            <ul className="grid gap-x-8 gap-y-12 pt-8 lg:grid-cols-2">
              {pairings.map((item, i) => (
                <PairingCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  description={item.description}
                  href={itemHref(item)}
                  fonts={[...new Set(Object.values(item.pairing ?? {}))]}
                  look={lookOf(item, byId, i)}
                />
              ))}
            </ul>
          </Group>
        </FontsGallery>
      }
    />
  );
}
