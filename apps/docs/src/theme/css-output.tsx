"use client";

import { Button } from "glowyx-ui";
import { Copy } from "lucide-react";
import { memo, type ReactNode, useEffect, useRef, useState } from "react";
import type { ThemeValues } from "../content/theme-css.ts";
import { CopyButton } from "../site/copy-button";
import { InstallCommand } from "../site/install-command";
import { InlineCode, P, Section, TextLink } from "../site/prose";
import { Tabs } from "../site/tabs";
import { valuesOf } from "./make-theme.ts";
import { closestPair, ratioText } from "./pairs.ts";
import { Palette } from "./palette";
import type { ThemeSettings } from "./settings.ts";
import type { MakerFont } from "./starts.ts";
import { themeCss } from "./theme-css.ts";

/** The value of each declaration stands out a little: the site's stylesheet colours `s` as a string. */
const colored = (code: string): ReactNode[] =>
  code.split(/(?<=\n)/).map((line, index) => {
    const [, name, value] = /^( +[\w-]+:)( .+;\n?)$/.exec(line) ?? [];
    return (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: a line has no other name than its place
        key={index}
        className={name || line.startsWith("import") ? undefined : "text-muted-foreground"}
      >
        {name ? <span className="text-muted-foreground">{name}</span> : line}
        {value}
      </span>
    );
  });

/**
 * Code that changes while somebody watches. It looks like a `CodeBlock`, which gets its colours when the
 * site is built.
 */
const LiveCode = memo(function LiveCode({ code, label }: { code: string; label: string }) {
  return (
    <div
      dir="ltr"
      className="code relative min-w-0 rounded-lg border border-border bg-muted pe-11 has-[section:focus-visible]:ring-[3px] has-[section:focus-visible]:ring-ring"
    >
      <section
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll it
        tabIndex={0}
        className="max-h-96 overflow-auto rounded-s-lg py-3 ps-4 focus-visible:outline-hidden print:max-h-none print:overflow-visible"
      >
        <pre className="font-mono text-code leading-relaxed max-sm:whitespace-pre-wrap max-sm:wrap-anywhere">
          {colored(code)}
        </pre>
      </section>
      <CopyButton code={code} label={`Copy ${label}`} />
    </div>
  );
});

/** What the visitor came for: one press takes it along, before the hundred lines of it. */
function CssToCopy({ code, label }: { code: string; label: string }) {
  const [said, setSaid] = useState("");
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);

  async function copy() {
    clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(code);
      setSaid("Copied. Now paste it into your stylesheet.");
    } catch {
      setSaid("Couldn't copy. Select the code and copy it instead.");
    }
    reset.current = setTimeout(() => setSaid(""), 6000);
  }

  return (
    <>
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden"
        data-needs-script=""
      >
        {/* At doubled text on a small phone the words take two lines. */}
        <Button onClick={copy} className="h-auto min-h-10 max-w-full whitespace-normal py-1.5">
          <Copy aria-hidden="true" /> Copy the CSS
        </Button>
        <span role="status" className="text-sm">
          {said}
        </span>
      </div>
      <LiveCode label={label} code={code} />
    </>
  );
}

function Install({ font }: { font: MakerFont }) {
  const packages = font.from.map(({ name }) => name);
  const sheets = font.from.flatMap((each) => each.sheets);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <P>
        {font.title} comes from npm, so your own site serves it. Install it, then import it once, in
        your root layout or entry file:
      </P>
      <InstallCommand command={`npm install ${packages.join(" ")}`} what="the npm command" choice />
      <LiveCode
        label="Import the font"
        code={sheets.map((sheet) => `import "${sheet}";`).join("\n")}
      />
    </div>
  );
}

/** The CSS of a theme to copy, for both kinds of project. */
export const CssOutput = memo(function CssOutput({
  settings,
  start,
  font,
}: {
  settings: ThemeSettings;
  start?: ThemeValues | undefined;
  font?: MakerFont | undefined;
}) {
  const values = valuesOf(settings, start);
  const { name, ratio, mode } = closestPair(values);
  const given = { start, font };
  return (
    <div className="flex min-w-0 flex-wrap gap-x-12 gap-y-14">
      <div className="min-w-0 max-w-3xl flex-[4_1_min(100%,40rem)]">
        <Section id="css" title="Copy the CSS">
          <P>
            It holds light and dark, and its first line links back here with these settings. How did
            you add Glowyx UI?
          </P>
          <Tabs
            label="How you added Glowyx UI"
            items={[
              {
                title: "Package",
                content: (
                  <div className="flex min-w-0 flex-col gap-4 pt-2">
                    <P>
                      For a project that installs the package. Paste this at the end of the
                      stylesheet that imports <InlineCode>glowyx-ui/theme.css</InlineCode>. Without
                      Tailwind, put it in a stylesheet of your own and import that after{" "}
                      <InlineCode>glowyx-ui/styles.css</InlineCode>.
                    </P>
                    <CssToCopy
                      label="Theme CSS, Package"
                      code={themeCss(settings, "package", given)}
                    />
                  </div>
                ),
              },
              {
                title: "CLI",
                content: (
                  <div className="flex min-w-0 flex-col gap-4 pt-2">
                    <P>
                      For a project that copies the source, with the CLI or by hand. Paste this at
                      the end of the stylesheet that <InlineCode>components.json</InlineCode> names,
                      such as <InlineCode>app/globals.css</InlineCode>. It takes over from the
                      colours and corners above it, shadcn&apos;s Sidebar included, and leaves your
                      other tokens alone. It holds everything our <InlineCode>theme</InlineCode>{" "}
                      item does, so you don&apos;t need to add that.
                    </P>
                    <P>
                      It needs Tailwind CSS v4 and a <InlineCode>components.json</InlineCode>. First
                      time? <TextLink href="/docs/getting-started/">Getting started</TextLink> has
                      the steps.
                    </P>
                    <CssToCopy label="Theme CSS, CLI" code={themeCss(settings, "copy", given)} />
                  </div>
                ),
              },
            ]}
          />
          <p className="text-muted-foreground text-sm">
            Every text pair is at 4.5:1 or better in both modes. The closest is {name} at{" "}
            {ratioText(ratio)}:1, in {mode} mode.
          </p>
          <P>
            Does your dark mode hang on something else? Put that in place of{" "}
            <InlineCode>.dark</InlineCode>, such as <InlineCode>{'[data-theme="dark"]'}</InlineCode>
            . If your site follows the system&apos;s setting, write{" "}
            <InlineCode>{"@media (prefers-color-scheme: dark) { :root { … } }"}</InlineCode> round
            those lines instead. Left as it is, the first rule would give your dark mode light
            colours.
          </P>
          {font && <Install font={font} />}
        </Section>
      </div>
      <Palette values={values} brand={settings.brand} />
    </div>
  );
});
