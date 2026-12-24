import type { ReactNode } from "react";
import type { ThemeItem } from "../../content/item.ts";
import { REGISTRY_URL, sourceUrl } from "../../content/site.ts";
import { inMode } from "../../theme/theme-file.ts";
import { codeFile } from "../code/code-file";
import { LateCode } from "../code/late-code";
import { CodeBlock, type CodeLang } from "../code-block";
import { DocsPage } from "../docs-page";
import { PageFoot } from "../page-foot";
import { InlineCode, P, TextLink } from "../prose";
import { hasItem } from "../registry-item";
import { Tabs } from "../tabs";
import { readTheme, tokensOf } from "../theme-tokens";
import { classesOf, type ThemeClass, variablesIn } from "../themes/class-file.ts";
import { ClassGrid } from "../themes/class-grid";
import { CopyName } from "../themes/copy-name";
import { PresetScene } from "../themes/preset-scene";
import { shownOn } from "../themes/theme-list.ts";
import type { ValueRow } from "../themes/theme-show";
import { ValueTable } from "../themes/value-table";
import { noteSections } from "./sections";

const back = <TextLink href="/docs/themes/">Themes</TextLink>;

const classes = (count: number) => (count === 1 ? "1 class" : `${count} classes`);

/** The lines that bring a file, and how its class is used. */
function Installation({
  item,
  use,
}: {
  item: ThemeItem;
  /** An example with one of its classes. */
  use?: { text: ReactNode; code: string; lang: CodeLang };
}) {
  const file = `packages/ui/src/themes/${item.id}.css`;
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
              <P>
                Import it in your stylesheet after <InlineCode>theme.css</InlineCode>, and after a
                theme if you have one:
              </P>
              <CodeBlock lang="css" code={`@import "glowyx-ui/themes/${item.id}.css";`} />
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
                    <CodeBlock
                      lang="bash"
                      code={`npx shadcn@latest add ${REGISTRY_URL}/${item.id}.json`}
                    />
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
              <LateCode
                file={codeFile(file, "ours")}
                title={`${item.id}.css`}
                source={sourceUrl(file)}
              />
              {used}
            </div>
          ),
        },
      ]}
    />
  );
}

/** What a class sets, as it stands in the file. A long list is told by its number. */
const SAID = 4;

function Sets({ sets }: Pick<ThemeClass, "sets">) {
  if (sets.length === 0) return null;
  const more = sets.length - SAID;
  return (
    <p className="wrap-anywhere font-mono text-code text-muted-foreground leading-relaxed">
      {sets.slice(0, SAID).map(([name, value]) => (
        <span key={name} className="block">
          {name}: {value}
        </span>
      ))}
      {more > 0 ? <span className="block font-sans">and {more} more</span> : null}
    </p>
  );
}

/** The page of a preset: the same form in each of its classes. */
export function PresetPage({ item }: { item: ThemeItem }) {
  const css = readTheme(item.id);
  const all = classesOf(css);
  const example = shownOn("preset", css).shown[0]?.name ?? "";
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      path={back}
      facts={`${classes(all.length)}, for a page or a part of it, over any theme. A click on a name copies it.`}
      wide={
        <ul className="grid gap-x-5 gap-y-9 sm:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))]">
          {all.map(({ name, darkOnly, sets }) => (
            <li key={name} className="row-span-3 grid min-w-0 grid-rows-subgrid gap-3">
              <PresetScene
                name={name}
                darkOnly={darkOnly}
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
        ...noteSections(item.notes),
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

/** The page of a style: each of its classes on what shows it. */
export function StylePage({ item }: { item: ThemeItem }) {
  const all = classesOf(readTheme(item.id));
  const example = all[0]?.name ?? "";
  const moves = all.some(({ sample }) => sample === "motion");
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      path={back}
      facts={`${classes(all.length)}. A click on one copies its name${moves ? " and plays it" : ""}.`}
      wide={<ClassGrid groups={grouped(all)} />}
      sections={[
        {
          id: "installation",
          title: "Installation",
          content: (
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
        ...noteSections(item.notes),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}

/** The page of a mode: what it does to our own theme's variables, by day and by night. */
export function ModePage({ item }: { item: ThemeItem }) {
  const css = readTheme(item.id);
  const [name] = classesOf(css);
  const ours = tokensOf(readTheme("theme"));
  const changes = variablesIn(css);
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
      path={back}
      facts="Works on a whole page, over any theme."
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
        ...noteSections(item.notes),
        ...(tables.length > 0
          ? [
              {
                id: "changes",
                title: "What it changes",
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
