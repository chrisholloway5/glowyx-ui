import type { ReactNode } from "react";
import type { StylesItem, ThemeItem } from "../../content/item.ts";
import { sourceUrl } from "../../content/site.ts";
import { inMode } from "../../theme/theme-file.ts";
import { codeFile, copiedFile } from "../code/code-file";
import { LateCode } from "../code/late-code";
import { CodeBlock, type CodeLang } from "../code-block";
import { DocsPage, type DocsSection } from "../docs-page";
import { PageFoot } from "../page-foot";
import { InlineCode, P } from "../prose";
import { hasItem } from "../registry-item";
import { Tabs } from "../tabs";
import { readTheme, tokensOf } from "../theme-tokens";
import { classesOf, type ThemeClass, variablesIn } from "../themes/class-file.ts";
import { ClassGrid } from "../themes/class-grid";
import { CopyName } from "../themes/copy-name";
import { PresetScene } from "../themes/preset-scene";
import { NpmNote, ThemeCommand } from "../themes/theme-install";
import { shownOn } from "../themes/theme-list.ts";
import type { ValueRow } from "../themes/theme-show";
import { ValueTable } from "../themes/value-table";
import { Trail } from "../trail";
import { accessibilitySection, type Examples, moreExamples, noteSections } from "./sections";

/** "Themes / Presets": the gallery, and the part of it that holds the page. */
const trail = (title: "Presets" | "Modes" | "Styles") => (
  <Trail
    steps={[
      ["Themes", "/docs/themes/"],
      [title, `/docs/themes/#${title.toLowerCase()}`],
    ]}
  />
);

const classes = (count: number) => (count === 1 ? "1 class" : `${count} classes`);

/** A file's code, to copy by hand: as the CLI writes it, if it has it. */
function FileCode({ id }: { id: string }) {
  const path = `packages/ui/src/themes/${id}.css`;
  const file = hasItem(id) ? copiedFile(id, `styles/${id}.css`) : codeFile(id, path);
  return <LateCode file={file} title={`${id}.css`} source={sourceUrl(path)} />;
}

/** Where the CLI puts a file, and the line that brings it from there. */
function CopiedFile({ id }: { id: string }) {
  return (
    <>
      <P>
        The CLI puts the file into the folder <InlineCode>styles</InlineCode> beside your{" "}
        <InlineCode>package.json</InlineCode>. Import it from your stylesheet, after Tailwind. From{" "}
        <InlineCode>src/index.css</InlineCode> or <InlineCode>app/globals.css</InlineCode> that is:
      </P>
      <CodeBlock lang="css" code={`@import "../styles/${id}.css";`} />
    </>
  );
}

/** The lines that bring a file, and how its class is used. */
function Installation({
  item,
  use,
}: {
  item: ThemeItem | StylesItem;
  /** An example with one of its classes. */
  use?: { text: ReactNode; code: string; lang: CodeLang };
}) {
  const used = use ? (
    <>
      <P>{use.text}</P>
      <CodeBlock lang={use.lang} code={use.code} />
    </>
  ) : null;
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              <NpmNote item={item} />
              <P>
                Import it in your stylesheet after <InlineCode>theme.css</InlineCode>, and after a
                theme if you have one:
              </P>
              <CodeBlock lang="css" code={`@import "glowyx-ui/themes/${item.id}.css";`} />
              <P>
                Without Tailwind, import the same file after <InlineCode>styles.css</InlineCode>.
              </P>
              {used}
            </div>
          ),
        },
        ...(hasItem(item.id)
          ? [
              {
                title: "CLI",
                content: (
                  <div className="flex flex-col gap-3">
                    <ThemeCommand item={item} />
                    {"examples" in item ? <CopiedFile id={item.id} /> : null}
                    {used}
                  </div>
                ),
              },
            ]
          : []),
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <P>Copy the file into your project and import it in your stylesheet.</P>
              <FileCode id={item.id} />
              {used}
            </div>
          ),
        },
      ]}
    />
  );
}

/** The lines that bring ready styles. Without Tailwind an app takes a file of its own, with every class in it. */
function StylesInstallation({ item }: { item: StylesItem }) {
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              <NpmNote item={item} />
              <P>
                In a project with Tailwind, import it in your stylesheet after{" "}
                <InlineCode>theme.css</InlineCode>. Tailwind then writes only the classes that you
                use:
              </P>
              <CodeBlock
                lang="css"
                code={`@import "tailwindcss";\n@import "glowyx-ui/theme.css";\n@import "glowyx-ui/themes/${item.id}.css";`}
              />
              <P>
                Without Tailwind, import the plain file after <InlineCode>styles.css</InlineCode>.
                It has every class, and none with <InlineCode>hover:</InlineCode> or{" "}
                <InlineCode>dark:</InlineCode> before it:
              </P>
              <CodeBlock
                lang="tsx"
                code={`import "glowyx-ui/styles.css";\nimport "glowyx-ui/themes/plain/${item.id}.css";`}
              />
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <ThemeCommand item={item} />
              <CopiedFile id={item.id} />
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <P>
                In a project with Tailwind, copy the file and import it in your stylesheet, after
                Tailwind.
              </P>
              <FileCode id={item.id} />
            </div>
          ),
        },
      ]}
    />
  );
}

/** What a class sets. A long list is told by its number and a long value by its first two lines: the file has it all. */
const SAID = 4;

function Sets({ sets: all }: Pick<ThemeClass, "sets">) {
  // `initial` only takes a variable away again, which a class outside may have set.
  const sets = all.filter(([, value]) => value !== "initial");
  if (sets.length === 0)
    return all.length > 0 ? (
      <p className="text-muted-foreground text-sm">The default, to take a part back to it.</p>
    ) : null;
  const more = sets.length - SAID;
  return (
    <p className="wrap-anywhere font-mono text-code text-muted-foreground leading-relaxed">
      {sets.slice(0, SAID).map(([name, value]) => (
        <span key={name} className="line-clamp-2">
          {name}: {value}
        </span>
      ))}
      {more > 0 ? <span className="block font-sans">and {more} more</span> : null}
    </p>
  );
}

interface FilePage {
  item: ThemeItem | StylesItem;
  examples?: Examples | undefined;
}

/** The code of an entry that has some. */
const usageOf = (item: FilePage["item"]): DocsSection[] =>
  "usage" in item
    ? [{ id: "usage", title: "Usage", content: <CodeBlock lang="tsx" code={item.usage} /> }]
    : [];

/** What the page of a file ends with, if its entry has examples: they, and what it means for people. */
const endOf = ({ item, examples = {} }: FilePage): DocsSection[] =>
  "examples" in item
    ? [...moreExamples(item, examples, null), ...accessibilitySection(item.accessibility)]
    : [];

/** What the forms of a preset don't show at first sight. */
const hints: Readonly<Record<string, string>> = {
  "preset-focus": " Each field is drawn as if you were typing in it.",
  "preset-motion": " Press the switch in each form to see how it moves.",
};

/** The page of a preset: the same form in each of its classes. */
export function PresetPage({ item, examples }: FilePage) {
  const css = readTheme(item.id);
  const all = classesOf(css);
  const example = shownOn(item.id, css).shown[0]?.name ?? "";
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      path={trail("Presets")}
      facts={`${classes(all.length)}, for a page or a part of it, over any theme. A click on a name copies it.${hints[item.id] ?? ""}`}
      wide={
        <ul className="grid gap-x-5 gap-y-9 sm:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))]">
          {all.map(({ name, darkOnly, sets }) => (
            <li key={name} className="row-span-3 grid min-w-0 grid-rows-subgrid gap-3">
              <PresetScene
                name={name}
                darkOnly={darkOnly}
                focused={item.id === "preset-focus"}
                className="rounded-xl border border-border p-5"
              />
              <CopyName code={name}>{name}</CopyName>
              <Sets sets={sets} />
            </li>
          ))}
        </ul>
      }
      sections={[
        {
          id: "installation",
          title: "Installation",
          content: (
            <Installation
              item={item}
              use={{
                text: "Then put one of its classes on the page, or on any part of it:",
                code: `<html class="${example}">`,
                lang: "html",
              }}
            />
          ),
        },
        ...usageOf(item),
        ...noteSections(item.notes),
        ...endOf({ item, examples }),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}

/** The classes under the headings of their file, in its order. */
function grouped(all: readonly ThemeClass[]) {
  const groups = new Map<string, Pick<ThemeClass, "name" | "sample">[]>();
  for (const { name, sample, group } of all) {
    const own = groups.get(group) ?? [];
    own.push({ name, sample });
    groups.set(group, own);
  }
  return [...groups].map(([title, own]) => ({ title, classes: own }));
}

/** The page of a style: each of its classes on what shows it, and what is built with them if its entry has examples. */
export function StylePage({ item, examples }: FilePage) {
  const all = classesOf(readTheme(item.id));
  const example = all[0]?.name ?? "";
  const moves = all.some(({ sample }) => sample === "motion");
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      path={trail("Styles")}
      facts={`${classes(all.length)}. A click on one copies its name${moves ? " and plays it" : ""}.`}
      wide={<ClassGrid groups={grouped(all)} />}
      sections={[
        {
          id: "installation",
          title: "Installation",
          content:
            "examples" in item ? (
              <StylesInstallation item={item} />
            ) : (
              <Installation
                item={item}
                use={{
                  text: "Then use its classes like any other:",
                  code: `<div className="${example}">…</div>`,
                  lang: "tsx",
                }}
              />
            ),
        },
        ...usageOf(item),
        ...noteSections(item.notes),
        ...endOf({ item, examples }),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}

/** The page of a mode: what it does to our own theme's variables, by day and by night. */
export function ModePage({ item, examples }: FilePage) {
  const css = readTheme(item.id);
  const [name] = classesOf(css);
  const ours = tokensOf(readTheme("theme"));
  // Tailwind's own, which draw a line around glass, are nobody's to set.
  const changes = variablesIn(css).filter((change) => !change.name.startsWith("--tw-"));
  const rows = (mode: "light" | "dark"): ValueRow[] =>
    changes.flatMap((change): ValueRow[] => {
      const before = inMode(ours, mode)[change.name];
      const after = mode === "dark" ? (change.dark ?? change.light) : change.light;
      if (after === undefined || after === before) return [];
      return [[change.name.slice(2), before ?? "not set", after]];
    });
  const tables = (["light", "dark"] as const)
    .map((mode) => ({ mode, rows: rows(mode) }))
    .filter((table) => table.rows.length > 0);
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      path={trail("Modes")}
      facts="For a page or a part of it, over any theme."
      sections={[
        {
          id: "installation",
          title: "Installation",
          content: (
            <Installation
              item={item}
              {...(name && {
                use: {
                  text: "Then its class turns it on, for a page or a part of it:",
                  code: `<html class="${name.name}">`,
                  lang: "html" as const,
                },
              })}
            />
          ),
        },
        ...usageOf(item),
        ...noteSections(item.notes),
        ...endOf({ item, examples }),
        // Last, as it is long: on a phone it is ten screens to look something up in.
        ...(tables.length > 0
          ? [
              {
                id: "changes",
                title: "Its variables",
                content: (
                  <>
                    <P>
                      The variables of our own theme, before and after. Over another theme the first
                      column is that theme&apos;s.
                    </P>
                    {tables.map((table) => (
                      <div key={table.mode} className="flex flex-col gap-2">
                        <h3 className="font-semibold">
                          {table.mode === "light" ? "By day" : "By night"}
                        </h3>
                        <ValueTable
                          rows={table.rows}
                          heads={["Variable", "Before", "After"]}
                          caption={`What ${item.title} changes ${table.mode === "light" ? "by day" : "by night"}`}
                        />
                      </div>
                    ))}
                  </>
                ),
              },
            ]
          : []),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
