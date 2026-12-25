import type { FontItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { fontFiles } from "../../generated/font-files";
import { items } from "../../lists/items.ts";
import { DocsPage } from "../docs-page";
import { inKb } from "../fonts/facts";
import { stackOf } from "../fonts/family";
import { FontLine } from "../fonts/font-line";
import { FontsGallery } from "../fonts/fonts-gallery";
import {
  byScript,
  classTitles,
  type Family,
  isFamily,
  isLatin,
  mixed,
  scriptsOf,
} from "../fonts/order";
import { PairingItem, PairingLink, UseFonts, YourWords } from "../fonts/pairing-card";
import { PairingSpecimen } from "../fonts/pairing-specimen";
import { LINE, ownSpecimen } from "../fonts/specimens";

const fonts = items.filter((item) => item.kind === "font") as readonly FontItem[];
const families = fonts.filter(isFamily);
const pairings = fonts.filter(({ pairing }) => pairing);
const byId = new Map(fonts.map((font) => [font.id, font]));

function Line({ item }: { item: Family }) {
  const { id, title, font, about } = item;
  const own = ownSpecimen(item);
  const latin = isLatin(item);
  // Those of the letters it is made for: 20 kB of Latin ones say nothing of a font for Urdu.
  const kb = latin ? about.latinKb : inKb(fontFiles[id]?.ownBytes ?? 0);
  return (
    <FontLine
      row={{
        id,
        title,
        family: {
          class: about.class,
          scripts: about.scripts,
          ...(about.sliced ? { partial: true } : { kb }),
        },
      }}
      href={itemHref(item)}
      stack={stackOf(font)}
      facts={`${latin ? classTitles[about.class] : about.scripts[0]}, ${about.sliced ? "in parts" : `${kb} kB`}`}
      own={own ? { text: own.line, lang: own.lang, rtl: own.rtl } : { text: LINE }}
    />
  );
}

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
          <ul aria-label="Fonts for Latin letters">
            {latin.map((item) => (
              <Line key={item.id} item={item} />
            ))}
          </ul>
          <Group
            id="scripts"
            title="For other scripts"
            note="Each stands beside the page's own font and is used for the text of its languages."
          >
            <ul className="pt-4">
              {others.map((item) => (
                <Line key={item.id} item={item} />
              ))}
            </ul>
          </Group>
          <Group
            id="pairings"
            title="Pairings"
            note="A font for headings, one for text and one for code that go together."
          >
            <ul className="grid gap-x-8 gap-y-12 pt-8 lg:grid-cols-2">
              {pairings.map((item, i) => (
                <PairingItem
                  key={item.id}
                  row={{ id: item.id, title: item.title }}
                  fonts={[...new Set(Object.values(item.pairing ?? {}))]}
                >
                  <PairingSpecimen item={item} byId={byId} at={i} words={YourWords} />
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0 grow basis-52">
                      <h3 className="font-medium">
                        <PairingLink href={itemHref(item)}>{item.title}</PairingLink>
                      </h3>
                      <p className="text-muted-foreground text-sm">{item.description}</p>
                    </div>
                    <UseFonts id={item.id} title={item.title} />
                  </div>
                </PairingItem>
              ))}
            </ul>
          </Group>
        </FontsGallery>
      }
    />
  );
}
