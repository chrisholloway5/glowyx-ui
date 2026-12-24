import type { FontItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { fontFiles } from "../../generated/font-files";
import { items } from "../../lists/items.ts";
import { withBasePath } from "../base-path";
import type { DocsSection } from "../docs-page";
import { DocsPage } from "../docs-page";
import { type CharacterGroup, charactersOf, countSigns } from "../fonts/characters";
import { Faced } from "../fonts/faced";
import { axesFamilyOf, stackOf } from "../fonts/family";
import { FontInstall } from "../fonts/font-install";
import { FontLicence, licences } from "../fonts/font-licence";
import { FontTester } from "../fonts/font-tester";
import { fontUses, italicSheet } from "../fonts/install";
import { classTitles, type Family, isFamily, isLatin } from "../fonts/order";
import { UseFonts } from "../fonts/pairing-card";
import { PairingSpecimen } from "../fonts/pairing-specimen";
import { missingSigns, readSigns } from "../fonts/signs";
import { LINE, ownSpecimen, passages, specimens } from "../fonts/specimens";
import { headingWeight, weightName, weightRange, weightsOf } from "../fonts/weights";
import { PageFoot } from "../page-foot";
import { InlineCode, P, SubHeading, TextLink } from "../prose";
import { noteSections } from "./sections";

const fonts = items.filter((item) => item.kind === "font") as readonly FontItem[];
const byId = new Map(fonts.map((font) => [font.id, font]));

const kB = (bytes: number) => Math.round(bytes / 1024);
const number = new Intl.NumberFormat("en");

function Path({ children, href }: { children: string; href: string }) {
  return (
    <>
      <TextLink href="/docs/fonts/">Fonts</TextLink> <span aria-hidden="true">/</span>{" "}
      <TextLink href={href}>{children}</TextLink>
    </>
  );
}

function factsOf(item: Family): string {
  const { font, about } = item;
  const range = weightRange(item);
  const weights = weightsOf(item);
  return [
    range ? `Variable, weight ${range.min} to ${range.max}` : weights.map(weightName).join(", "),
    ...(about.italic ? ["Italics"] : []),
    ...(about.latinKb
      ? [
          `${about.latinKb} kB${isLatin(item) || font.subsets.length > 0 ? " for Latin letters" : ""}`,
        ]
      : []),
    licences[font.licence],
  ].join(" · ");
}

/** A text as small as it gets in an app. */
function TextSizes({ item }: { item: Family }) {
  const own = ownSpecimen(item);
  const { text } = own ?? passages[item.about.class];
  const code = item.about.class === "mono";
  return (
    <dl className={`grid gap-x-10 gap-y-8 ${code ? "" : "sm:grid-cols-2"}`}>
      {[20, 16, 14, 12].map((size) => (
        <div key={size} className="flex min-w-0 flex-col gap-2">
          <dt className="text-muted-foreground text-sm tabular-nums">{size} px</dt>
          <dd
            lang={own?.lang}
            dir={own?.rtl && "rtl"}
            style={{ fontFamily: stackOf(item.font), fontSize: `${size / 16}rem` }}
            className={`wrap-anywhere leading-[1.6] ${code ? "whitespace-pre-wrap" : ""}`}
          >
            {text}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Weights({ item }: { item: Family }) {
  const own = ownSpecimen(item);
  return (
    <ul className="border-border border-t">
      {weightsOf(item).map((weight) => (
        <li
          key={weight}
          className="grid grid-cols-[minmax(0,1fr)] items-baseline gap-x-6 border-border border-b py-2 sm:grid-cols-[9rem_minmax(0,1fr)]"
        >
          <span className="text-muted-foreground text-sm tabular-nums">
            {weight} {weightName(weight)}
          </span>
          <span
            lang={own?.lang}
            dir={own?.rtl && "rtl"}
            style={{ fontFamily: stackOf(item.font), fontWeight: weight }}
            className="wrap-anywhere text-2xl leading-normal"
          >
            {own?.line ?? LINE}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Characters({
  item,
  groups,
  partial,
}: {
  item: Family;
  groups: readonly CharacterGroup[];
  partial?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {partial ? (
        <P>
          {item.title} has thousands of signs, in about a hundred files of which a browser loads
          those that a page needs. This site has only the files for its own text, with these:
        </P>
      ) : null}
      {groups.map(({ title, count, signs }) => (
        <div key={title} className="flex flex-col gap-1">
          <h3 className="font-medium text-sm">
            {title}{" "}
            <span className="font-normal text-muted-foreground tabular-nums">
              {number.format(count)}
            </span>
          </h3>
          {/* Read out, this would be hundreds of single signs. The heading has their number. */}
          <p
            aria-hidden="true"
            style={{ fontFamily: stackOf(item.font) }}
            className="wrap-anywhere text-xl leading-[1.9] [word-spacing:0.2em]"
          >
            {signs.join(" ")}
          </p>
          {count > signs.length ? (
            <p className="text-muted-foreground text-sm">
              and {number.format(count - signs.length)} more
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** The scripts beside the one it is made for, each in a text that the font can write. */
function otherScripts(item: Family, writes: (text: string) => boolean) {
  const own = ownSpecimen(item);
  return item.about.scripts.flatMap((script) => {
    const specimen = specimens[script];
    return specimen && specimen !== own && writes(specimen.text) ? [{ script, ...specimen }] : [];
  });
}

/** Two fonts as they would stand together. What the other is for says which has the heading, the text or the code. */
function Beside({ item, other, use }: { item: Family; other: FontItem; use: string }) {
  const mono = item.about.class === "mono";
  const code = use === "code" ? other : mono ? item : undefined;
  const main = code === item ? other : item;
  const heading = use === "headings" || use === "titles" ? other : main;
  const passage = passages[mono ? "sans" : item.about.class];
  return (
    <Faced fonts={[other.id]} className="flex min-w-0 flex-col gap-3">
      <div className="flex grow flex-col gap-3 rounded-lg border border-border p-6">
        <p
          style={{ fontFamily: stackOf(heading.font), fontWeight: headingWeight(heading) }}
          className="text-balance text-2xl leading-tight"
        >
          {passage.title}
        </p>
        <p
          style={{ fontFamily: stackOf(code || heading !== main ? main.font : other.font) }}
          className="leading-7"
        >
          {passage.text}
        </p>
        {code ? (
          <p
            style={{ fontFamily: stackOf(code.font) }}
            className="wrap-anywhere mt-auto border-border border-t pt-3 text-sm"
          >
            {passages.mono.title}
          </p>
        ) : null}
      </div>
      <p className="text-sm">
        <TextLink href={itemHref(other)} className="font-medium">
          {other.title}
        </TextLink>{" "}
        <span className="text-muted-foreground">for {use}</span>
      </p>
    </Faced>
  );
}

function GoesWith({ item }: { item: Family }) {
  const pairings = fonts.filter(({ pairing }) => Object.values(pairing ?? {}).includes(item.id));
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        {item.about.goesWith.map(({ font, for: use }) => {
          const other = byId.get(font);
          return other ? <Beside key={font} item={item} other={other} use={use} /> : null;
        })}
      </div>
      {pairings.length > 0 ? (
        <P>
          It is in{" "}
          {pairings.map((pairing, i) => (
            <span key={pairing.id}>
              {i > 0 ? (i === pairings.length - 1 ? " and " : ", ") : null}
              <TextLink href={itemHref(pairing)}>{pairing.title}</TextLink>
            </span>
          ))}
          , which {pairings.length === 1 ? "brings" : "bring"} all their fonts with one command.
        </P>
      ) : null}
    </div>
  );
}

/** What an app has to load itself: italics, and the axes beside the weight. */
function MoreFiles({ item }: { item: Family }) {
  const { font, about } = item;
  const axes = about.axes?.filter(({ tag }) => tag !== "wght") ?? [];
  if (!about.italic && axes.length === 0) return null;
  return (
    <>
      <SubHeading>{about.italic ? "Italics and more" : "More axes"}</SubHeading>
      {about.italic ? (
        <P>
          The lines above load upright letters. For italics, add{" "}
          <InlineCode>{`style: ["normal", "italic"]`}</InlineCode> to the call in Next.js, or import{" "}
          <InlineCode>{italicSheet(font)}</InlineCode> too.
        </P>
      ) : null}
      {axes.length > 0 && about.axesCss ? (
        <P>
          They vary the weight alone. For {axes.map(({ tag }) => tag).join(", ")} as well, add{" "}
          <InlineCode>{`axes: [${axes.map(({ tag }) => `"${tag}"`).join(", ")}]`}</InlineCode> in
          Next.js, or import <InlineCode>{`${font.dependency}/${about.axesCss}`}</InlineCode> in
          place of the package&apos;s usual stylesheet.
        </P>
      ) : null}
    </>
  );
}

function FamilyPage({ item }: { item: Family }) {
  const { font, about } = item;
  const files = fontFiles[item.id];
  const signs = readSigns(files?.signs ?? "");
  const writes = (text: string) => missingSigns(signs, text).length === 0;
  const own = ownSpecimen(item);
  const others = files ? otherScripts(item, writes) : [];
  const latin = isLatin(item);
  const sections: DocsSection[] = [
    { id: "text", title: "At text sizes", content: <TextSizes item={item} /> },
    ...(weightsOf(item).length > 1
      ? [{ id: "weights", title: "Weights", content: <Weights item={item} /> }]
      : []),
    ...(files
      ? [
          {
            id: "characters",
            title: about.sliced ? "Characters" : `${number.format(countSigns(signs))} characters`,
            content: (
              <Characters
                item={item}
                groups={charactersOf(signs, about.scripts)}
                partial={about.sliced ?? false}
              />
            ),
          },
        ]
      : []),
    ...(others.length > 0
      ? [
          {
            id: "scripts",
            title: "Other scripts",
            content: (
              <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
                {others.map(({ script, lang, rtl, text }) => (
                  <div key={script} className="flex min-w-0 flex-col gap-2">
                    <dt className="text-muted-foreground text-sm">{script}</dt>
                    <dd
                      lang={lang}
                      dir={rtl && "rtl"}
                      style={{ fontFamily: stackOf(font) }}
                      className="wrap-anywhere text-lg leading-[1.6]"
                    >
                      {text}
                    </dd>
                  </div>
                ))}
              </dl>
            ),
          },
        ]
      : []),
    {
      id: "installation",
      title: "Installation",
      content: (
        <>
          <FontInstall id={item.id} uses={fontUses(item, byId)} />
          <MoreFiles item={item} />
        </>
      ),
    },
    ...noteSections(item.notes),
    { id: "goes-with", title: "Goes with", content: <GoesWith item={item} /> },
    { id: "licence", title: "Licence", content: <FontLicence item={item} ours={Boolean(files)} /> },
  ];
  return (
    <DocsPage
      path={
        latin ? (
          <Path href={`/docs/fonts/?class=${about.class}`}>{classTitles[about.class]}</Path>
        ) : (
          <Path href={`/docs/fonts/?script=${encodeURIComponent(about.scripts[0])}`}>
            {about.scripts[0]}
          </Path>
        )
      }
      title={item.title}
      lead={`${item.description} It suits ${about.suits}.`}
      facts={factsOf(item)}
      wide={
        <>
          {/* In the page itself, so that it stands in its own font without script too. */}
          {files ? (
            <link
              rel="stylesheet"
              href={withBasePath(`/fonts/${item.id}.css`)}
              precedence="default"
            />
          ) : null}
          <FontTester
            id={item.id}
            title={item.title}
            stack={stackOf(font)}
            axesFamily={axesFamilyOf(font)}
            axesKb={files?.axesBytes && kB(files.axesBytes)}
            weights={font.weights?.map(Number)}
            weight={weightRange(item)}
            axes={files?.axesBytes ? (about.axes?.filter(({ tag }) => tag !== "wght") ?? []) : []}
            own={own ? { text: own.line, lang: own.lang, rtl: own.rtl } : { text: LINE }}
            signs={files?.signs}
            partial={about.sliced}
          />
        </>
      }
      sections={sections}
      foot={<PageFoot item={item} />}
    />
  );
}

/** The page of a font: in the visitor's words, at every size and weight, all its signs, and how to load it. */
export function FontPage({ item }: { item: FontItem }) {
  if (!isFamily(item)) throw new Error(`${item.id} has no "about", which its page is made of`);
  return <FamilyPage item={item} />;
}

const jobs = { heading: "Headings", body: "Text", mono: "Code", arabic: "Text in Arabic" } as const;

/** The page of a pairing: its fonts at work together, what each is for, and how to load them all. */
export function PairingPage({ item }: { item: FontItem }) {
  const { pairing } = item;
  if (!pairing) throw new Error(`${item.id} is no pairing`);
  const roles = Object.entries(pairing).flatMap(([job, id]) => {
    const font = byId.get(id);
    return font ? [{ job: job as keyof typeof jobs, font }] : [];
  });
  const parts = [...new Set(roles.map(({ font }) => font))];
  return (
    <DocsPage
      path={<Path href="/docs/fonts/#pairings">Pairings</Path>}
      title={item.title}
      lead={item.description}
      facts={parts.map(({ title }) => title).join(" · ")}
      wide={
        <Faced fonts={parts.map(({ id }) => id)} className="flex flex-col gap-4">
          <PairingSpecimen item={item} byId={byId} at={fonts.indexOf(item)} large />
          <UseFonts id={item.id} title={item.title} />
        </Faced>
      }
      sections={[
        {
          id: "fonts",
          title: "Its fonts",
          content: (
            <ul className="border-border border-t">
              {roles.map(({ job, font }) => (
                <li
                  key={job}
                  className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 border-border border-b py-4 sm:grid-cols-[9rem_minmax(0,1fr)]"
                >
                  <span className="text-muted-foreground text-sm">{jobs[job]}</span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <TextLink
                      href={itemHref(font)}
                      style={{ fontFamily: stackOf(font.font) }}
                      className="self-start text-2xl"
                    >
                      {font.title}
                    </TextLink>
                    <p className="text-muted-foreground text-sm">{font.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          ),
        },
        {
          id: "installation",
          title: "Installation",
          content: <FontInstall id={item.id} uses={fontUses(item, byId)} />,
        },
        ...noteSections(item.notes?.filter(({ id }) => id !== "fonts")),
        {
          id: "licence",
          title: "Licences",
          content: (
            <div className="flex flex-col gap-8">
              {parts.filter(isFamily).map((font) => (
                <FontLicence key={font.id} item={font} ours={font.id in fontFiles} />
              ))}
            </div>
          ),
        },
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
