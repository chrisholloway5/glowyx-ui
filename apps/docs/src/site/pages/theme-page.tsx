import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
  ProgressLabel,
  ProgressValue,
} from "glowyx-ui";
import type { CSSProperties } from "react";
import type { ThemeItem } from "../../content/item.ts";
import { plainThemeCss, readThemeCss } from "../../content/theme-css";
import { CodeBlock } from "../code-block";
import { REGISTRY_URL } from "../install-tabs";
import { InlineCode, P, PageHeader, Section, TextLink } from "../prose";
import { cell, codeText, headCell, scroller } from "../table-classes";
import { Tabs } from "../tabs";
import { readTheme, type ThemeTokens, tokensOf } from "../theme-tokens";
import { Notes } from "./sections";

const charts = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];

/** A few components in the theme's colours, whatever the page's own are. */
function Sample({ mode, tokens }: { mode: "light" | "dark"; tokens: ThemeTokens }) {
  const values = mode === "dark" ? { ...tokens.light, ...tokens.dark } : tokens.light;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls
    <div
      role="group"
      aria-label={mode === "dark" ? "Dark" : "Light"}
      className={`${mode === "dark" ? "dark " : ""}min-w-0 flex-1 basis-72 rounded-xl border border-border bg-background p-5 text-foreground`}
      style={{ ...values, colorScheme: mode } as CSSProperties}
    >
      <Card>
        <CardHeader>
          <CardTitle>Spring catalogue</CardTitle>
          <CardDescription>Eleven of eighteen pages are ready.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Progress value={61}>
            <ProgressLabel>Written</ProgressLabel>
            <ProgressValue />
          </Progress>
          <div className="flex flex-wrap gap-2">
            <Badge>New</Badge>
            <Badge variant="success">Ready</Badge>
            <Badge variant="warning">Waiting</Badge>
            <Badge variant="error">Late</Badge>
          </div>
          <div aria-hidden="true" className="flex h-3 gap-1">
            {charts.map((name) => (
              <span
                key={name}
                className="flex-1 rounded-full"
                style={{ background: `var(${name})` }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm">Publish</Button>
            <Button size="sm" variant="outline">
              Preview
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const isColour = (value: string) => /^(?:oklch|#|rgb|hsl|color)/.test(value);

function Value({ value }: { value: string }) {
  return (
    <span className="flex items-center gap-2">
      {isColour(value) ? (
        <span
          aria-hidden="true"
          className="size-5 shrink-0 rounded-sm border border-border"
          style={{ background: value }}
        />
      ) : null}
      <code className={codeText}>{value}</code>
    </span>
  );
}

function TokensTable({ tokens }: { tokens: ThemeTokens }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll a wide table
    <div tabIndex={0} className={scroller}>
      <table className="w-full min-w-[40rem] border-collapse text-sm">
        <caption className="px-4 pt-3 pb-2 text-start font-semibold">Variables</caption>
        <thead>
          <tr>
            {["Variable", "Light", "Dark"].map((heading) => (
              <th key={heading} scope="col" className={headCell}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(tokens.light).map(([name, light]) => (
            <tr key={name}>
              <th scope="row" className={`${cell} font-normal`}>
                <code className={`${codeText} font-medium`}>{name}</code>
              </th>
              <td className={cell}>
                <Value value={light} />
              </td>
              <td className={cell}>
                <Value value={tokens.dark[name] ?? light} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The page of a theme: how it looks, how to add it, and its variables, all read from its file. */
export function ThemePage({ item }: { item: ThemeItem }) {
  const css = readTheme(item.id);
  const tokens = tokensOf(css);
  const [, themeClass] = /\.(theme-[\w-]+)\s*\{/.exec(css) ?? [];
  // The default theme comes with the stylesheets themselves.
  const own = item.id !== "theme";
  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-8">
        <PageHeader title={item.title}>{item.description}</PageHeader>
        <div className="flex flex-wrap gap-4">
          <Sample mode="light" tokens={tokens} />
          <Sample mode="dark" tokens={tokens} />
        </div>
      </div>

      <Section id="installation" title="Installation">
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
                      {themeClass ? (
                        <>
                          <P>
                            Then name it on the <InlineCode>html</InlineCode> element, or on any
                            part of a page that should have its colours:
                          </P>
                          <CodeBlock lang="html" code={`<html class="${themeClass}">`} />
                        </>
                      ) : null}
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
                <div className="flex flex-col gap-3 [&_pre]:max-h-96">
                  <P>Copy the variables into your stylesheet.</P>
                  <CodeBlock lang="css" code={plainThemeCss(readThemeCss(css))} />
                </div>
              ),
            },
          ]}
        />
      </Section>

      <Notes notes={item.notes} />

      <Section id="variables" title="Variables">
        <TokensTable tokens={tokens} />
      </Section>
    </div>
  );
}
