import { itemHref } from "../../../content/kinds";
import { chartColoursCode } from "../../../content/shared/charts.ts";
import { REGISTRY_URL as REGISTRY } from "../../../content/site.ts";
import { sourceLine } from "../../../content/source-line";
import { files } from "../../../lists/files";
import { items } from "../../../lists/items";
import { CodeBlock } from "../../../site/code-block";
import { DocsPage } from "../../../site/docs-page";
import { pageMetadata } from "../../../site/page-metadata";
import { InlineCode, P, PartLink, SubHeading, TextLink } from "../../../site/prose";
import { prebuiltSize } from "./prebuilt-size";
import { ShadcnNames } from "./shadcn-names";

export const metadata = pageMetadata("/docs/getting-started/");

const newAppStyles = `body {
  background: var(--background);
  color: var(--foreground);
  font-family: system-ui, sans-serif;
}`;

const ownTheme = `:root {
  --primary: oklch(0.5 0.13 150);
  --primary-foreground: white;
  --ring: var(--primary);
  --chart-1: var(--primary);
  --radius: 0.5rem;
}

.dark {
  --primary: oklch(0.75 0.15 150);
  --primary-foreground: black;
  --ring: var(--primary);
  --chart-1: var(--primary);
}`;

// In backticks, because the lint of a new Next.js app refuses quotes in the text of an element.
const followSystem = `<script>
  const saved =
    localStorage.getItem(\`theme\`);
  const system = matchMedia(
    \`(prefers-color-scheme: dark)\`,
  );
  const dark = saved
    ? saved === \`dark\`
    : system.matches;
  document.documentElement
    .classList.toggle(\`dark\`, dark);
</script>`;

const scrollingLayout = `.main {
  position: relative;
  overflow: auto;
}

.header {
  position: sticky;
  top: 0;
  z-index: 10;
}`;

const tailwindStyles = `@import "tailwindcss";
@import "glowyx-ui/theme.css";

/* Your dark: classes follow .dark,
   as the components do. Leave this
   out if yours follow the system. */
@custom-variant dark {
  &:where(.dark, .dark *) {
    @slot;
  }
}`;

const lightStyles = `@import "tailwindcss";
@import "glowyx-ui/theme-only.css";
@source not "../node_modules/glowyx-ui";

/* Button */
${sourceLine(files.button ?? [])}`;

const wireframe = `<html class="wireframe">`;

const prefixStyles = `@layer theme, base, glowyx,
  components, utilities;
@import "tailwindcss" prefix(tw);
@import "glowyx-ui/styles.css"
  layer(glowyx);

/* Your dark: classes follow .dark,
   as the components do. Leave this
   out if yours follow the system. */
@custom-variant dark {
  &:where(.dark, .dark *) {
    @slot;
  }
}`;

const aliases = `{
  "aliases": {
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}`;

const stopAction = `<Dialog
  onOpenChange={(_open, details) => {
    if (saving) details.cancel();
  }}
>
  …
</Dialog>`;

const lateValues = `<Select value={data?.plan ?? null}>
  …
</Select>
<Switch
  checked={data?.weekly ?? false}
/>
<ToggleGroup value={data?.days ?? []}>
  …
</ToggleGroup>
<Input value={data?.name ?? ""} />`;

const rightToLeft = `import {
  DirectionProvider,
} from "glowyx-ui";

<DirectionProvider direction="rtl">
  <App />
</DirectionProvider>`;

const nextConfig = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: [
      "glowyx-ui",
    ],
  },
};

export default nextConfig;`;

const postcssConfig = `const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;`;

const jestConfig = `transformIgnorePatterns: [
  "/node_modules/(?!.pnpm|glowyx-ui)",
],`;

/** A theme that an app adds to the one that it starts with. */
const theme = items.filter(({ id }) => id !== "theme").find((item) => item.kind === "theme");

export default function GettingStarted() {
  const size = prebuiltSize();
  const weight = size
    ? `Every component is in it, so it weighs ${size} gzipped, and more with each release. `
    : "";
  return (
    <DocsPage
      title="Getting started"
      lead="Glowyx UI works two ways. Install the package and import components, or copy their source into your project with the shadcn CLI. Both give you the same components."
      sections={[
        {
          id: "install-the-package",
          title: "Install the package",
          content: (
            <>
              <P>
                Glowyx UI needs React 18.2 or later. The oldest browsers it supports are Chrome and
                Edge 111, Safari 16.4 and Firefox 128, the same as Tailwind CSS v4.
              </P>
              <CodeBlock lang="bash" code="npm install glowyx-ui" />

              <SubHeading>With Tailwind CSS v4</SubHeading>
              <P>
                Add the theme to your main stylesheet. Tailwind then generates the classes the
                components use, and your own classes can use the theme too, such as{" "}
                <InlineCode>bg-primary</InlineCode>. If your Tailwind has a prefix, or is v3,{" "}
                <PartLink to="prefix-or-v3">use the prebuilt stylesheet</PartLink> instead.
              </P>
              <CodeBlock lang="css" code={tailwindStyles} />
              <P>
                The theme also sets <InlineCode>rounded-sm</InlineCode> to{" "}
                <InlineCode>rounded-xl</InlineCode> from its <InlineCode>--radius</InlineCode>, so
                your own corners with those classes change too, unless your{" "}
                <InlineCode>@theme</InlineCode> sets them.
              </P>
              <P>
                If you have shadcn/ui, your colours win over ours. Its themes from Tailwind CSS v3
                may hold bare numbers, such as <InlineCode>142 76% 36%</InlineCode>, which leave our
                charts and some fills without a colour: move <InlineCode>hsl()</InlineCode> from{" "}
                <InlineCode>@theme</InlineCode> into the variables.
              </P>

              <SubHeading>With Tailwind, only what you use</SubHeading>
              <P>
                <InlineCode>theme.css</InlineCode> brings the classes of every component, those you
                never use too. To keep them out, take <InlineCode>theme-only.css</InlineCode>, which
                has the same theme, and add one line for each component:
              </P>
              <CodeBlock lang="css" code={lightStyles} />
              <P>
                The last line names the files that Button needs, itself first. Leave the others as
                they are. The paths suit a stylesheet in a folder beside{" "}
                <InlineCode>node_modules</InlineCode>, such as <InlineCode>src</InlineCode> or{" "}
                <InlineCode>app</InlineCode>.
              </P>

              <SubHeading>Without Tailwind</SubHeading>
              <P>
                Import the prebuilt stylesheet once, in <InlineCode>src/main.tsx</InlineCode> in
                Vite or <InlineCode>app/layout.tsx</InlineCode> in Next.js:
              </P>
              <CodeBlock lang="tsx" code={'import "glowyx-ui/styles.css";'} />
              <P>
                It holds the theme and every class the components use, on the components only, and
                it leaves your own base styles alone. {weight}The layout classes in our examples,
                such as <InlineCode>flex</InlineCode>, <InlineCode>gap-4</InlineCode> and{" "}
                <InlineCode>max-w-sm</InlineCode>, are yours to write in your own CSS.
              </P>
              <P>
                Put it above your own stylesheet. Then the classes you pass with{" "}
                <InlineCode>className</InlineCode> win over ours.
              </P>
              <P>
                If your Tailwind CSS v4 has no prefix, use the theme above, not this file. Never
                import it as it is beside shadcn/ui: it takes shadcn/ui&apos;s own components for
                ours and restyles them.
              </P>

              <SubHeading>In a new app</SubHeading>
              <P>
                Replace the stylesheet the app came with, <InlineCode>src/index.css</InlineCode> in
                Vite or <InlineCode>app/globals.css</InlineCode> in Next.js, because its colours
                would mix with the library&apos;s. This one gives the page the theme&apos;s colours,
                light and dark, and a font that the components use too. With Tailwind, it goes below
                the lines above.
              </P>
              <CodeBlock lang="css" code={newAppStyles} />

              <SubHeading>Use a component</SubHeading>
              <CodeBlock
                lang="tsx"
                code={
                  'import { Button } from "glowyx-ui";\n\nexport function SaveButton() {\n  return <Button>Save changes</Button>;\n}'
                }
              />

              <div id="prefix-or-v3" className="flex flex-col gap-4">
                <SubHeading>With a Tailwind prefix, or Tailwind CSS v3</SubHeading>
                <P>
                  <InlineCode>theme.css</InlineCode> works in neither. With a prefix, import the
                  prebuilt stylesheet in its place:
                </P>
                <CodeBlock lang="css" code={prefixStyles} />
                <P>
                  Theme classes of your own, such as <InlineCode>tw:bg-primary</InlineCode>, make no
                  CSS this way, unless your own <InlineCode>@theme</InlineCode> has the colour.
                </P>
                <P>
                  In that layer, your own classes win over ours. So do shadcn/ui&apos;s components
                  and the colours of its theme, if you have them. Colours inside{" "}
                  <InlineCode>@layer base</InlineCode>, where the upgrade from Tailwind CSS v3
                  leaves them, don&apos;t: take them out of the layer.
                </P>
                <P>
                  With v3, import <InlineCode>glowyx-ui/styles.css</InlineCode> as in a project
                  without Tailwind. Use 3.4.2 or later: the reset in older versions takes the colour
                  off our buttons. If yours has shadcn/ui, move it to Tailwind CSS v4 first. The
                  stylesheet would restyle its components, and the bare numbers in its v3 theme
                  would leave ours without most of their colours.
                </P>
              </div>
            </>
          ),
        },

        {
          id: "copy-with-the-shadcn-cli",
          title: "Copy with the shadcn CLI",
          content: (
            <>
              <P>
                Every component is also a registry item. The CLI copies its source into your
                project, installs the packages it needs and points its imports at your own folders.
                Your project needs Tailwind CSS v4 and a <InlineCode>components.json</InlineCode>,
                which <InlineCode>npx shadcn@latest init</InlineCode> writes.
              </P>
              <CodeBlock lang="bash" code={`npx shadcn@latest add ${REGISTRY}/button.json`} />
              <P>
                Then import it from your own folder. Some names{" "}
                <PartLink to="coming-from-shadcn-ui">differ from shadcn/ui&apos;s</PartLink>.
              </P>
              <CodeBlock
                lang="tsx"
                code={'import {\n  Button,\n} from "@/components/ui/button";'}
              />
              <P>
                To install by name, add the Glowyx registry to{" "}
                <InlineCode>components.json</InlineCode>. If the file has{" "}
                <InlineCode>registries</InlineCode> already, as a new one does, put the{" "}
                <InlineCode>@glowyx</InlineCode> line inside it:
              </P>
              <CodeBlock
                lang="json"
                code={`{\n  "registries": {\n    "@glowyx": "${REGISTRY}/{name}.json"\n  }\n}`}
              />
              <CodeBlock lang="bash" code="npx shadcn@latest add @glowyx/dialog" />
              <P>
                Components use shadcn&apos;s token names, so they pick up the theme you already
                have. To use the Glowyx colours as well, add the theme:
              </P>
              <CodeBlock lang="bash" code="npx shadcn@latest add @glowyx/theme" />
              <P>
                The CLI warns that it overwrites variables and components. Answer{" "}
                <InlineCode>y</InlineCode>: only your stylesheet changes.
              </P>
              <P>
                It changes your own corners with <InlineCode>rounded-sm</InlineCode> to{" "}
                <InlineCode>rounded-xl</InlineCode> as well.
              </P>
              <P>
                Charts draw their series in five colour tokens, <InlineCode>--chart-1</InlineCode>{" "}
                to <InlineCode>--chart-5</InlineCode>. The Glowyx theme sets each one in light and
                dark mode at a contrast of 3:1 or more against the card, background and popover
                colours, and adding a chart brings them. If your app already defines shadcn&apos;s
                chart tokens, the CLI keeps yours.
              </P>
              <P>
                shadcn/ui&apos;s default chart colours are greys, and some are too faint for charts.
                Put these in their place, or check each of yours at 3:1 against the surface your
                charts sit on:
              </P>
              <CodeBlock lang="css" code={chartColoursCode} />
              <P>
                Charts need whole colours, such as <InlineCode>hsl(12 76% 61%)</InlineCode>, in
                these variables and in <InlineCode>--muted-foreground</InlineCode>. A theme that
                came from Tailwind CSS v3 may hold bare numbers, such as{" "}
                <InlineCode>12 76% 61%</InlineCode>, which leave the charts without colours: move{" "}
                <InlineCode>hsl()</InlineCode> from <InlineCode>@theme</InlineCode> into the
                variables.
              </P>

              <SubHeading>With an older components.json</SubHeading>
              <P>
                Most components bring files for your <InlineCode>lib</InlineCode> and{" "}
                <InlineCode>hooks</InlineCode> folders. Without an alias for each, the CLI writes
                imports that lead nowhere. <InlineCode>aliases</InlineCode> needs these three as
                well as the ones it has:
              </P>
              <CodeBlock lang="json" code={aliases} />

              <SubHeading>If your Tailwind has a prefix, or is v3</SubHeading>
              <P>
                Copied components don&apos;t work there. The CLI leaves most of our classes without
                your prefix, and v3 doesn&apos;t know all of them.{" "}
                <PartLink to="prefix-or-v3">Install the package</PartLink> instead.
              </P>
            </>
          ),
        },

        {
          id: "dark-mode",
          title: "Dark mode",
          content: (
            <>
              <P>
                Add the <InlineCode>dark</InlineCode> class to the <InlineCode>html</InlineCode>{" "}
                element and every component switches to its dark colours. To follow the system
                setting, and a choice saved in <InlineCode>localStorage</InlineCode>, run this in
                the page&apos;s head so it applies before the first paint:
              </P>
              <CodeBlock lang="html" code={followSystem} />
              <P>
                In Next.js, put it in the head of <InlineCode>app/layout.tsx</InlineCode> and add{" "}
                <InlineCode>suppressHydrationWarning</InlineCode> to the{" "}
                <InlineCode>html</InlineCode> element, because the script changes its class before
                React starts.
              </P>
              <P>
                The theme sets <InlineCode>color-scheme</InlineCode> too, so scrollbars, date
                pickers and everything else the browser draws turn dark across the whole page. If
                your own CSS sets <InlineCode>color-scheme</InlineCode>, as Vite&apos;s starter
                does, yours can win: take that line out. If you copied components and kept your own
                theme, add <InlineCode>color-scheme: dark</InlineCode> to your{" "}
                <InlineCode>.dark</InlineCode> rule yourself.
              </P>
            </>
          ),
        },

        {
          id: "change-the-theme",
          title: "Change the theme",
          content: (
            <>
              <P>The colours and corners are CSS variables. Set your own in your stylesheet:</P>
              <CodeBlock lang="css" code={ownTheme} />
              <P>
                <InlineCode>--ring</InlineCode> is the ring round what has the keyboard&apos;s
                focus, and <InlineCode>--chart-1</InlineCode> the first colour of a chart. Both need
                3:1 or more against your background.
              </P>
              <P>
                Give a colour its dark value too: one you set in <InlineCode>:root</InlineCode>{" "}
                alone also replaces ours in dark mode. If you copied the components, the variables
                are in your stylesheet already, so change them there.
              </P>
              <P>
                Cards, dialogs, buttons and inputs take their corners from{" "}
                <InlineCode>--radius</InlineCode>: <InlineCode>0</InlineCode> makes them square. The
                names are shadcn/ui&apos;s, and these are ours: <InlineCode>--success</InlineCode>,{" "}
                <InlineCode>--warning</InlineCode> and <InlineCode>--info</InlineCode>, each with a{" "}
                <InlineCode>-foreground</InlineCode>, for statuses;{" "}
                <InlineCode>--glow-1</InlineCode> to <InlineCode>--glow-3</InlineCode> for the
                effects; <InlineCode>--overlay</InlineCode> for what covers the page behind a
                dialog; and <InlineCode>--popup-shadow</InlineCode> for the shadow of dialogs, menus
                and other popups.
              </P>
              {theme ? (
                <>
                  <P>
                    Or take one of the package&apos;s other themes, such as{" "}
                    <TextLink href={itemHref(theme)}>{theme.title}</TextLink>. Import it after ours,
                    and it takes its place:
                  </P>
                  <CodeBlock lang="css" code={`@import "glowyx-ui/themes/${theme.id}.css";`} />
                </>
              ) : null}
            </>
          ),
        },

        {
          id: "wireframe-mode",
          title: "Wireframe mode",
          content: (
            <>
              <P>
                Add the <InlineCode>wireframe</InlineCode> class to the{" "}
                <InlineCode>html</InlineCode> element and every component turns grey, with square
                corners and no shadow under popups. It helps to settle what goes where before anyone
                talks about colours. It works in light and dark mode, over any theme, your own too:
              </P>
              <CodeBlock lang="html" code={wireframe} />
              <P>
                On any other element, it changes what is inside. Dialogs, menus and other popups
                open at the end of the page, outside that element, so they keep their colours.
              </P>
              <P>
                It comes with <InlineCode>theme.css</InlineCode>,{" "}
                <InlineCode>theme-only.css</InlineCode> and <InlineCode>styles.css</InlineCode>. If
                you copied the components, it comes with{" "}
                <PartLink to="copy-with-the-shadcn-cli">the theme</PartLink>.
              </P>
            </>
          ),
        },

        {
          id: "coming-from-shadcn-ui",
          title: "Coming from shadcn/ui",
          content: (
            <>
              <P>Most parts have the names you know. These names, props and values differ:</P>
              <ShadcnNames />

              <SubHeading>If you replace them one at a time</SubHeading>
              <P>
                Replace a Dialog, Sheet or Alert Dialog together with everything that opens inside
                it, and a menu together with the dialog it opens. In a shadcn/ui dialog that is
                built on Radix, our Select, Combobox, Menu and Popover don&apos;t work: a press on
                an option does nothing.
              </P>
              <P>
                If that dialog has to stay for now, give its <InlineCode>DialogContent</InlineCode>{" "}
                a ref, and pass the same ref to our <InlineCode>SelectContent</InlineCode>,{" "}
                <InlineCode>ComboboxContent</InlineCode>, <InlineCode>MenuContent</InlineCode> or{" "}
                <InlineCode>PopoverContent</InlineCode> as <InlineCode>container</InlineCode>.{" "}
                <InlineCode>SelectContent</InlineCode> also needs{" "}
                <InlineCode>{"alignItemWithTrigger={false}"}</InlineCode>, or its list opens in the
                wrong place. Two things it doesn&apos;t cure: Escape in an open list closes the
                dialog too, and so does a press on one of our toasts.
              </P>
            </>
          ),
        },

        {
          id: "two-rules",
          title: "Two rules worth knowing",
          content: (
            <>
              <SubHeading>Stop what a component does by itself</SubHeading>
              <P>
                Call <InlineCode>details.cancel()</InlineCode> in its change handler, such as{" "}
                <InlineCode>onOpenChange</InlineCode> or <InlineCode>onValueChange</InlineCode>.{" "}
                <InlineCode>details</InlineCode> is the second argument:
              </P>
              <CodeBlock lang="tsx" code={stopAction} />
              <P>
                <InlineCode>event.preventDefault()</InlineCode> in <InlineCode>onClick</InlineCode>{" "}
                doesn&apos;t stop it. <InlineCode>event.preventBaseUIHandler()</InlineCode> does,
                but only where the click itself acts, as on a Dialog&apos;s trigger. Menu, Select
                and Tabs act before the click.
              </P>

              <SubHeading>While data loads, pass an empty value</SubHeading>
              <P>
                Most controls that start with <InlineCode>undefined</InlineCode> ignore a value
                given later. Pass <InlineCode>null</InlineCode>, or <InlineCode>false</InlineCode>{" "}
                for anything that is on or off, <InlineCode>[]</InlineCode> for a group, a number
                for a Slider and <InlineCode>&quot;&quot;</InlineCode> for an Input:
              </P>
              <CodeBlock lang="tsx" code={lateValues} />
            </>
          ),
        },

        {
          id: "style-a-part",
          title: "Style a part of a component",
          content: (
            <>
              <P>
                Every part has a <InlineCode>data-slot</InlineCode> for your CSS to select, such as{" "}
                <InlineCode>[data-slot=&quot;dialog-title&quot;]</InlineCode>, and the names are
                stable. The effects have <InlineCode>[data-glowyx-aurora]</InlineCode> and{" "}
                <InlineCode>[data-glowyx-gradient-text]</InlineCode> instead.
              </P>
            </>
          ),
        },

        {
          id: "right-to-left",
          title: "Right-to-left",
          content: (
            <>
              <P>
                Set <InlineCode>dir=&quot;rtl&quot;</InlineCode> on the{" "}
                <InlineCode>html</InlineCode> element, and put{" "}
                <InlineCode>DirectionProvider</InlineCode> round your app:
              </P>
              <CodeBlock lang="tsx" code={rightToLeft} />
              <P>
                Without the provider, the arrow keys go backwards in Tabs, Slider and submenus, and
                a press on a slider sets the value at its other end. If you copied the components,
                import it from <InlineCode>@base-ui/react/direction-provider</InlineCode>, which the
                CLI has installed.
              </P>
            </>
          ),
        },

        {
          id: "nextjs-with-webpack",
          title: "Next.js with webpack",
          content: (
            <>
              <P>
                Turbopack, the default in Next.js 16, needs nothing. With webpack, a server
                component that imports an interactive component, such as Button, sends every
                component to the browser, unless you add this to{" "}
                <InlineCode>next.config.ts</InlineCode>:
              </P>
              <CodeBlock lang="tsx" code={nextConfig} />
              <P>
                Or leave the config alone and import everything from a path of its own, such as{" "}
                <InlineCode>glowyx-ui/button</InlineCode> and{" "}
                <InlineCode>glowyx-ui/button-variants</InlineCode>: a single import from{" "}
                <InlineCode>glowyx-ui</InlineCode> in a server component can bring the rest back.
              </P>
              <P>
                Tailwind CSS needs the package <InlineCode>@tailwindcss/postcss</InlineCode> with
                webpack, and this <InlineCode>postcss.config.mjs</InlineCode>, because a new app is
                set up for Turbopack only:
              </P>
              <CodeBlock lang="tsx" code={postcssConfig} />
            </>
          ),
        },

        {
          id: "tests-with-jest",
          title: "Tests with Jest",
          content: (
            <>
              <P>
                Vitest needs nothing. Jest can stop at the import with &ldquo;Must use import to
                load ES Module&rdquo;, because the package holds ES modules only and Jest leaves
                installed packages as they are. Let it transform this one in your Jest config:
              </P>
              <CodeBlock lang="tsx" code={jestConfig} />
              <P>
                The transform has to take <InlineCode>.js</InlineCode> files too. With ts-jest, that
                is the preset <InlineCode>ts-jest/presets/js-with-ts</InlineCode>.
              </P>
              <P>
                <InlineCode>next/jest</InlineCode> keeps its own list. There, add{" "}
                <InlineCode>transpilePackages: [&quot;glowyx-ui&quot;]</InlineCode> to{" "}
                <InlineCode>next.config.ts</InlineCode> instead.
              </P>
            </>
          ),
        },

        {
          id: "reduced-motion",
          title: "Reduced motion",
          content: (
            <>
              <P>
                Every effect respects the system&apos;s reduced-motion setting and shows a still
                frame instead of moving. Effects also pause when they scroll off screen or the tab
                is hidden, so they do no work while nobody is looking.
              </P>
              <P>
                Your own components can do the same with the hooks the effects use:{" "}
                <InlineCode>useReducedMotion</InlineCode>, <InlineCode>useInView</InlineCode> and{" "}
                <InlineCode>usePageVisible</InlineCode>.
              </P>
            </>
          ),
        },

        {
          id: "scrolling-layouts",
          title: "Scrolling layouts",
          content: (
            <>
              <P>
                If your main area scrolls instead of the page, give that area{" "}
                <InlineCode>position: relative</InlineCode>, and do the same for anything else you
                make scroll. A Checkbox, Select or other custom control with a{" "}
                <InlineCode>name</InlineCode> has a visually hidden input beside it, and text for
                screen readers is hidden the same way. Without that position, hidden content can
                make the page itself longer and add a second scrollbar.
              </P>
              <P>
                Give a sticky header a <InlineCode>z-index</InlineCode>, and anything else you lay
                over a form. Without one, some components show on top of it and take its clicks.
              </P>
              <CodeBlock lang="css" code={scrollingLayout} />
            </>
          ),
        },

        {
          id: "content-security-policy",
          title: "Strict Content Security Policy",
          content: (
            <>
              <P>
                If your Content-Security-Policy restricts <InlineCode>style-src</InlineCode>, Glowyx
                UI needs <InlineCode>&apos;unsafe-inline&apos;</InlineCode> there. Effects add their
                keyframes in a <InlineCode>style</InlineCode> element, and components set CSS
                variables in <InlineCode>style</InlineCode> attributes. No component needs an inline
                script.
              </P>
            </>
          ),
        },

        {
          id: "versions",
          title: "Versions",
          content: (
            <>
              <P>
                Until 1.0, names and props may change in a minor version, such as 0.2.0. The{" "}
                <TextLink href="https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md">
                  changelog
                </TextLink>{" "}
                lists every change and what to do about it. Patch versions, such as 0.1.1, never
                break anything.
              </P>
            </>
          ),
        },
      ]}
    />
  );
}
