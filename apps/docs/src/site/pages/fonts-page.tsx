import type { FontItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { items } from "../../lists/items.ts";
import { DocsPage } from "../docs-page";
import { stackOf } from "../fonts/family";
import { FontLine } from "../fonts/font-line";
import { FontsGallery } from "../fonts/fonts-gallery";
import { classTitles, type Family, isFamily, isLatin, mixed, scriptsOf } from "../fonts/order";
import { PairingItem, UseFonts, YourWords } from "../fonts/pairing-card";
import { PairingSpecimen } from "../fonts/pairing-specimen";
import { LINE, ownSpecimen } from "../fonts/specimens";
import { TextLink } from "../prose";

const fonts = items.filter((item) => item.kind === "font") as readonly FontItem[];
const families = fonts.filter(isFamily);
const pairings = fonts.filter(({ pairing }) => pairing);
const byId = new Map(fonts.map((font) => [font.id, font]));

function Line({ item }: { item: Family }) {
  const { id, title, keywords, font, about } = item;
  const own = ownSpecimen(item);
  const kb = about.latinKb ?? 0;
  return (
    <FontLine
      row={{
        id,
        title,
        words: keywords.join(", "),
        family: { class: about.class, scripts: about.scripts, kb },
      }}
      href={itemHref(item)}
      stack={stackOf(font)}
      facts={`${isLatin(item) ? classTitles[about.class] : about.scripts[0]}, ${kb} kB`}
      own={own ? { text: own.line, lang: own.lang, rtl: own.rtl } : { text: LINE }}
      partial={about.sliced}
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
  const others = families.filter((item) => !isLatin(item));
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
                  row={{ id: item.id, title: item.title, words: item.keywords.join(", ") }}
                  fonts={[...new Set(Object.values(item.pairing ?? {}))]}
                >
                  <PairingSpecimen item={item} byId={byId} at={i} words={YourWords} />
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-medium">
                        <TextLink href={itemHref(item)}>{item.title}</TextLink>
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
