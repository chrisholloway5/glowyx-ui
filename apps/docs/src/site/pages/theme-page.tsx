import type { ThemeItem } from "../../content/item.ts";
import { ownPages } from "../../content/pages.ts";
import { REGISTRY_URL } from "../../content/site.ts";
import { pairsOf } from "../../theme/pairs.ts";
import { inMode } from "../../theme/theme-file.ts";
import { CodeBlock } from "../code-block";
import { DocsPage } from "../docs-page";
import { PageFoot } from "../page-foot";
import { InlineCode, P, TextLink } from "../prose";
import { Tabs } from "../tabs";
import { readTheme, type ThemeTokens, tokensOf } from "../theme-tokens";
import { ContrastList } from "../themes/contrast-list";
import { cut, type MeasuredMode, markRows } from "../themes/contrast-rows.ts";
import { hardest } from "../themes/facts.ts";
import { PlainTheme } from "../themes/plain-code";
import { ThemeShow, type ValueRow } from "../themes/theme-show";
import { UseTheme } from "../themes/use-theme";
import { ValueTable } from "../themes/value-table";
import { noteSections } from "./sections";

/** Whether the maker has its page yet. */
const maker = !ownPages.find(({ path }) => path === "/theme/")?.soon;

/** Each variable once, with its values. The page draws, tables and prints them from this one list. */
const rowsOf = ({ light, dark }: ThemeTokens): ValueRow[] =>
  [...new Set([...Object.keys(light), ...Object.keys(dark)])].map((name) => {
    const [day, night] = [light[name], dark[name]];
    const plain = name.slice(2);
    if (day === undefined) return [plain, "", night ?? ""];
    return night === undefined || night === day ? [plain, day] : [plain, day, night];
  });

/** The class that a theme's file hangs its colours on, if it has one: "theme-forest". */
const classIn = (css: string) => /\.(theme-[\w-]+)\s*\{/.exec(css)?.[1];

function Installation({ item, css, rows }: { item: ThemeItem; css: string; rows: ValueRow[] }) {
  // Our own theme comes with the stylesheets themselves.
  const own = item.id !== "theme";
  const name = classIn(css);
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              {own ? (
                <P>
                  In a project with Tailwind, import it in your stylesheet after{" "}
                  <InlineCode>theme.css</InlineCode>:
                </P>
              ) : (
                <P>
                  It comes with <InlineCode>theme.css</InlineCode> and with{" "}
                  <InlineCode>styles.css</InlineCode>, so there is nothing to add.{" "}
                  <TextLink href="/docs/getting-started/">Getting started</TextLink> shows both.
                </P>
              )}
              <CodeBlock
                lang="css"
                code={`@import "tailwindcss";\n@import "glowyx-ui/theme.css";${own ? `\n@import "glowyx-ui/themes/${item.id}.css";` : ""}`}
              />
              {own ? (
                <>
                  <P>
                    Without Tailwind, import it after <InlineCode>styles.css</InlineCode>:
                  </P>
                  <CodeBlock
                    lang="tsx"
                    code={`import "glowyx-ui/styles.css";\nimport "glowyx-ui/themes/${item.id}.css";`}
                  />
                </>
              ) : null}
              {own && name ? (
                <>
                  <P>
                    Then name it on the <InlineCode>html</InlineCode> element, or on any part of a
                    page that should wear it:
                  </P>
                  <CodeBlock lang="html" code={`<html class="${name}">`} />
                </>
              ) : null}
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock
                lang="bash"
                code={`npx shadcn@latest add ${REGISTRY_URL}/${item.id}.json`}
              />
              <P>The CLI writes the variables into your project&apos;s stylesheet.</P>
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <P>Copy the variables into your stylesheet, after its imports.</P>
              <PlainTheme rows={rows} />
            </div>
          ),
        },
      ]}
    />
  );
}

/** The page of a colour theme: how it looks by day and by night, how to add it, and all it holds, read from its file. */
export function ThemePage({ item }: { item: ThemeItem }) {
  const css = readTheme(item.id);
  const tokens = tokensOf(css);
  const rows = rowsOf(tokens);
  const measured = (mode: "light" | "dark"): MeasuredMode => {
    const values = inMode(tokens, mode);
    return { values, pairs: pairsOf(values) };
  };
  const [light, dark] = [measured("light"), measured("dark")];
  const [day, night] = [hardest(light.pairs), hardest(dark.pairs)];
  const radius = tokens.light["--radius"];
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      path={<TextLink href="/docs/themes/">Themes</TextLink>}
      facts={
        <>
          {rows.length} variables{radius ? `, corners of ${radius}` : ""}
          {day && night
            ? `, words at a contrast of ${cut(day.ratio)} or more by day and ${cut(night.ratio)} by night`
            : ""}
        </>
      }
      wide={
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <UseTheme id={item.id} title={item.title} />
            {maker ? (
              <TextLink href={`/theme/?t=${item.id}`} className="text-sm">
                Open in the theme maker
              </TextLink>
            ) : null}
          </div>
          <ThemeShow rows={rows} />
        </div>
      }
      sections={[
        {
          id: "installation",
          title: "Installation",
          content: <Installation item={item} css={css} rows={rows} />,
        },
        ...noteSections(item.notes),
        {
          id: "contrast",
          title: "Contrast",
          content: (
            <>
              <P>
                Measured as WCAG does, each colour on the ground where it is hardest to see. Level
                AA asks for the least that stands over each list, AAA for 7 in words.
              </P>
              <ContrastList texts={markRows(light, dark, 4.5)} edges={markRows(light, dark, 3)} />
            </>
          ),
        },
        {
          id: "variables",
          title: "Variables",
          content: <ValueTable rows={rows} caption={`The variables of ${item.title}`} />,
        },
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
