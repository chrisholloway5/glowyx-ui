import { cn } from "cn";
import type { FontItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { fontFiles } from "../../generated/font-files";
import { items } from "../../lists/items.ts";
import { withBasePath } from "../base-path";
import type { DocsSection } from "../docs-page";
import { DocsPage } from "../docs-page";
import { type CharacterGroup, charactersOf, countSigns } from "../fonts/characters";
import { Faced } from "../fonts/faced";
import { inKb } from "../fonts/facts";
import { axesFamilyOf, stackOf } from "../fonts/family";
import { FontInstall } from "../fonts/font-install";
import { FontLicence, licences } from "../fonts/font-licence";
import { FontTester } from "../fonts/font-tester";
import { FontWeights } from "../fonts/font-weights";
import { fontUses, italicSheet } from "../fonts/install";
import { classTitles, type Family, isFamily, isLatin } from "../fonts/order";
import { PairingWords, UseFonts, YourWords } from "../fonts/pairing-card";
import { headlineAt, lookOf } from "../fonts/pairing-look";
import { PairingSpecimen } from "../fonts/pairing-specimen";
import { missingSigns, readSigns } from "../fonts/signs";
import { LINE, ownSpecimen, passages, type Specimen, specimens } from "../fonts/specimens";
import { headingWeight, weightName, weightRange, weightsOf } from "../fonts/weights";
import { PageFoot } from "../page-foot";
import { InlineCode, P, SubHeading, TextLink } from "../prose";
import { noteSections } from "./sections";

const fonts = items.filter((item) => item.kind === "font") as readonly FontItem[];
const byId = new Map(fonts.map((font) => [font.id, font]));

const number = new Intl.NumberFormat("en");

function Path({ children, href }: { children: string; href: string }) {
  return (
    <>
      <TextLink href="/docs/fonts/">Fonts</TextLink> <span aria-hidden="true">/</span>{" "}
      <TextLink href={href}>{children}</TextLink>
    </>
  );
}

/** What its letters weigh: first those that it is made for. */
function weightOf(item: Family): string[] {
  const { font, about, id } = item;
  const own = fontFiles[id]?.ownBytes;
  // Uncut, it has everything in one file.
  if (own && font.subsets.length === 0) return [`${inKb(own)} kB`];
  return [
    ...(own
      ? [`${inKb(own)} kB for ${about.sliced ? "each part of its " : ""}${about.scripts[0]}`]
      : []),
    ...(about.latinKb ? [`${about.latinKb} kB for Latin letters`] : []),
  ];
}

function factsOf(item: Family): string {
  const { font, about } = item;
  const range = weightRange(item);
  const weights = weightsOf(item);
  return [
    range ? `Variable, weight ${range.min} to ${range.max}` : weights.map(weightName).join(", "),
    ...(about.italic ? ["Italics"] : []),
    ...weightOf(item),
    licences[font.licence],
  ].join(" · ");
}

/** A text as small as it gets in an app. */
function TextSizes({ item }: { item: Family }) {
  const own = ownSpecimen(item);
  const { text } = own ?? passages[item.about.class];
  const code = item.about.class === "mono";
  return (
    <>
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
      {own ? (
        <P>
          The words are from the Universal Declaration of Human Rights. Nobody who reads{" "}
          {item.about.scripts[0]} has checked this page for us yet. If a letter looks wrong, tell us
          with &quot;Report a problem&quot; below.
        </P>
      ) : null}
    </>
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

/** One text in one font. */
function Passage({
  font,
  text,
  specimen,
  className,
}: {
  font: FontItem;
  text: string;
  /** Where the text is from, when it isn't in Latin letters. */
  specimen?: Specimen | undefined;
  className: string;
}) {
  return (
    <p
      lang={specimen?.lang}
      dir={specimen?.rtl && "rtl"}
      style={{ fontFamily: stackOf(font.font) }}
      className={className}
    >
      {text}
    </p>
  );
}

/** Two fonts as they would stand together. What the other is for says which has the heading, the text or the code. */
function Beside({ item, other, use }: { item: Family; other: FontItem; use: string }) {
  const mono = item.about.class === "mono";
  const code = use === "code" ? other : mono ? item : undefined;
  const main = code === item ? other : item;
  const heading = use === "headings" || use === "titles" ? other : main;
  const text = code || heading !== main ? main : other;
  const passage = passages[mono ? "sans" : item.about.class];
  // A font for Thai is judged in Thai. Its partner is there for the Latin letters, or for the same script.
  const own = ownSpecimen(item);
  const partner = isFamily(other) ? ownSpecimen(other) : undefined;
  const forLatin = own && !partner && !code;
  return (
    <Faced fonts={[other.id]} className="flex min-w-0 flex-col gap-3">
      <div className="flex grow flex-col gap-3 rounded-lg border border-border p-6">
        <p
          lang={own?.lang}
          dir={own?.rtl && "rtl"}
          style={{ fontFamily: stackOf(heading.font), fontWeight: headingWeight(heading) }}
          className={cn(
            "wrap-anywhere text-balance text-2xl",
            own ? "leading-normal" : "leading-tight",
          )}
        >
          {own?.line ?? passage.title}
        </p>
        <Passage
          font={forLatin ? item : text}
          text={own?.text ?? passage.text}
          specimen={own}
          className={cn("wrap-anywhere", own ? "leading-8" : "leading-7")}
        />
        {/* The other way round, as in "Cairo for Arabic", it has a text of its own too. */}
        {forLatin ? <Passage font={other} text={passage.text} className="leading-7" /> : null}
        {partner && !own ? (
          <Passage
            font={other}
            text={partner.text}
            specimen={partner}
            className="wrap-anywhere leading-8"
          />
        ) : null}
        {code ? (
          <Passage
            font={code}
            text={passages.mono.title}
            className="wrap-anywhere mt-auto border-border border-t pt-3 text-sm"
          />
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
      ? [
          {
            id: "weights",
            title: "Weights",
            content: (
              <FontWeights
                weights={weightsOf(item)}
                stack={stackOf(font)}
                own={own ? { text: own.line, lang: own.lang, rtl: own.rtl } : { text: LINE }}
              />
            ),
          },
        ]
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
            variable={font.variable}
            italicKb={files?.italicBytes && inKb(files.italicBytes)}
            axesFamily={axesFamilyOf(font)}
            axesKb={files?.axesBytes && inKb(files.axesBytes)}
            weights={font.weights?.map(Number)}
            weight={weightRange(item)}
            axes={files?.axesBytes ? (about.axes?.filter(({ tag }) => tag !== "wght") ?? []) : []}
            own={own ? { text: own.line, lang: own.lang, rtl: own.rtl } : { text: LINE }}
            signs={files?.signs}
            partial={about.sliced}
          >
            {latin && about.class !== "mono" ? <UseFonts id={item.id} title={item.title} /> : null}
          </FontTester>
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

const jobs = { heading: "Headings", body: "Text", mono: "Code" } as const;

/** The page of a pairing: its fonts at work together, what each is for, and how to load them all. */
export function PairingPage({ item }: { item: FontItem }) {
  const { pairing } = item;
  if (!pairing) throw new Error(`${item.id} is no pairing`);
  const roles = Object.entries(pairing).flatMap(([job, id]) => {
    const font = byId.get(id);
    return font ? [{ job, font }] : [];
  });
  const parts = [...new Set(roles.map(({ font }) => font))];
  const at = fonts.indexOf(item);
  return (
    <DocsPage
      path={<Path href="/docs/fonts/#pairings">Pairings</Path>}
      title={item.title}
      lead={item.description}
      facts={parts.map(({ title }) => title).join(" · ")}
      wide={
        <Faced fonts={parts.map(({ id }) => id)} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <PairingWords own={headlineAt(at)} />
            <UseFonts id={item.id} title={item.title} />
          </div>
          <PairingSpecimen look={lookOf(item, byId, at)} words={YourWords} large />
        </Faced>
      }
      sections={[
        {
          id: "fonts",
          title: "Its fonts",
          content: (
            <ul className="@container border-border border-t">
              {roles.map(({ job, font }) => (
                <li
                  key={job}
                  className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 border-border border-b py-4 @md:grid-cols-[9rem_minmax(0,1fr)]"
                >
                  <span className="text-muted-foreground text-sm">
                    {job in jobs
                      ? jobs[job as keyof typeof jobs]
                      : `Text in ${font.about?.scripts[0]}`}
                  </span>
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
