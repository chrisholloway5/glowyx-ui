import { colorFamilies, systemFonts, tokenNames, typeScales } from "glowyx-ui";
import { Fragment } from "react";
import { type ThemeSort, themeSort } from "../content/kinds.ts";
import { chartColoursCode } from "../content/shared/charts.ts";
import { items } from "../lists/items.ts";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List, Names, Snippet, WhenThere } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import { BrandSample } from "./brand-sample";
import { TokenList } from "./token-list";
import type { Guide } from "./types";

/** The stylesheets of `themes/`, besides the theme that the page is about. */
const sheets = (...sorts: ThemeSort[]) =>
  items.flatMap(({ id, kind }) =>
    kind === "theme" && id !== "theme" && sorts.includes(themeSort(id)) ? [id] : [],
  );
const otherThemes = sheets("theme").length > 0;
/** The corners of one kind of part each, besides the buttons', which the page sets. */
const corners = tokenNames.filter(
  (name) => name.startsWith("--glowyx-radius-") && name !== "--glowyx-radius-control",
);

/** What a Tailwind prefix asks for, wherever a theme or a mode has to win. */
const NeedsLayer = ({ children }: { children: string }) => (
  <GuideLink to="getting-started" hash="prefix-or-v3">
    {children}
  </GuideLink>
);

/** Names as code in a sentence. */
function Codes({ names }: { names: readonly string[] }) {
  return names.map((name, i) => (
    <Fragment key={name}>
      {i === 0 ? null : i === names.length - 1 ? " and " : ", "}
      <InlineCode>{name}</InlineCode>
    </Fragment>
  ));
}

export const guide: Guide = {
  lead: (
    <>
      Every colour and corner comes from a CSS variable. Change the variable and every component
      follows, in light and in dark.
    </>
  ),
  sections: [
    {
      id: "make-it-yours",
      title: "Make it yours",
      content: (
        <>
          <WhenThere path="/theme/">
            <P>
              If you have a brand colour, start with the <A href="/theme/">Theme maker</A>. It works
              out the rest, checks the contrast and gives you the CSS.
            </P>
          </WhenThere>
          {otherThemes ? (
            <P>
              Or start from one of our <A href="/docs/themes/">themes</A>: import it after ours, and
              put its class on the <InlineCode>html</InlineCode> element or on a part of a page. The
              page of each has the lines. With a Tailwind prefix,{" "}
              <NeedsLayer>it needs a layer</NeedsLayer>.
            </P>
          ) : null}
          <P>
            To do it by hand, set the variables again in your own stylesheet, or edit them in place
            if you copied the theme. This makes the primary colour green and the corners tighter:
          </P>
          <BrandSample />
          <Snippet file="brand.css" title="Your stylesheet" />
          <P>
            Set each colour in both blocks: one you set in <InlineCode>:root</InlineCode> alone also
            replaces ours in dark mode. <InlineCode>--ring</InlineCode> is the ring round what has
            the keyboard's focus, and <InlineCode>--chart-1</InlineCode> the first colour of a
            chart.
          </P>
        </>
      ),
    },
    {
      id: "ready-made-settings",
      title: "Ready-made settings",
      content: (
        <>
          <P>
            To change one trait and leave the rest, take a preset: a stylesheet with a few classes
            that go over any theme, on the page or on a part of it.
          </P>
          <CodeBlock
            lang="css"
            code={`@import "glowyx-ui/theme.css";
@import "glowyx-ui/themes/preset-brand.css";
@import "glowyx-ui/themes/preset-density.css";`}
          />
          <CodeBlock lang="html" code={`<html class="brand-teal density-compact">`} />
          <P>
            There are presets for the main colour, the greys, corners, density, depth, fields, the
            focus ring, motion, the size of text and darker nights, and modes for more contrast and
            for clearer status colours. <A href="/docs/themes/#presets">Themes</A> shows them all.
            To let people choose for themselves, use the{" "}
            <A href="/docs/components/theme-provider/#settings">Theme Provider</A>, which remembers
            what they chose.
          </P>
          <List>
            <li>
              Without Tailwind, import the same files after <InlineCode>styles.css</InlineCode>.
              With a Tailwind prefix, <NeedsLayer>they need a layer</NeedsLayer>.
            </li>
            <li>What you set by hand, as above, wins over a preset.</li>
            <li>
              For a part, <Names ids={["theme-scope"]} /> sets the classes, on the menus and dialogs
              that open from it too:{" "}
              <InlineCode>{'<ThemeScope brand="teal" density="compact">'}</InlineCode>.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "contrast",
      title: "Keep it readable",
      content: (
        <>
          <P>
            Our own values pass these checks, and our tests hold them to it. When you change one,
            check it again in both modes:
          </P>
          <List>
            <li>
              Text on its background is at 4.5:1 or more: every <InlineCode>-foreground</InlineCode>{" "}
              on the colour it is named after, and <InlineCode>--primary</InlineCode> on the page,
              since links use it.
            </li>
            <li>
              <InlineCode>--input</InlineCode>, <InlineCode>--ring</InlineCode> and the twelve chart
              colours are at 3:1 or more against the page, cards and popovers.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "chart-colours",
      title: "Chart colours",
      content: (
        <>
          <P>
            A chart draws its series in <InlineCode>--chart-1</InlineCode> to{" "}
            <InlineCode>--chart-5</InlineCode>, and many charts go on to{" "}
            <InlineCode>--chart-8</InlineCode>. Our theme sets them, and adding a chart with the CLI
            brings them, unless your app has its own.
          </P>
          <P>
            shadcn/ui's default chart colours are greys, and some are too faint for charts. Put
            these in their place, or check each of yours at 3:1 against the surface your charts sit
            on:
          </P>
          <CodeBlock lang="css" code={chartColoursCode} />
          <P>
            Charts need whole colours, such as <InlineCode>hsl(12 76% 61%)</InlineCode>, in these
            variables and in <InlineCode>--muted-foreground</InlineCode>. A theme that came from
            Tailwind CSS v3 may hold bare numbers, such as <InlineCode>12 76% 61%</InlineCode>,
            which leave the charts without colours: move <InlineCode>hsl()</InlineCode> from{" "}
            <InlineCode>@theme</InlineCode> into the variables.
          </P>
        </>
      ),
    },
    {
      id: "colours",
      title: "The colours",
      content: (
        <>
          <P>
            The names are shadcn/ui's, plus <InlineCode>success</InlineCode>,{" "}
            <InlineCode>warning</InlineCode>, <InlineCode>info</InlineCode>, three glows and the
            veil behind a dialog. With Tailwind each is also a class, such as{" "}
            <InlineCode>bg-primary</InlineCode> or <InlineCode>text-muted-foreground</InlineCode>.
            The circles show the theme you are reading in now.
            <WhenThere path="/docs/variables/">
              {" "}
              <A href="/docs/variables/">Variables</A> has the value of each in light, dark and
              wireframe mode, and many more to set: how a button looks under the pointer, the parts
              of a chart, shadows, sizes and times.
            </WhenThere>
          </P>
          <TokenList />
          <P>
            A theme with tinted text sets three more by hand in light mode:{" "}
            <InlineCode>--overlay</InlineCode>, <InlineCode>--popup-shadow</InlineCode> and{" "}
            <InlineCode>--shadow-color</InlineCode>, the colour of every other shadow, hold our own
            dark blue and don't follow <InlineCode>--foreground</InlineCode>.
            <WhenThere path="/theme/"> The Theme maker does this for you.</WhenThere>
          </P>
          <P>
            Two tokens aren't colours. <InlineCode>--popup-shadow</InlineCode> is the shadow under
            menus, dialogs and toasts, whole, so a class such as{" "}
            <InlineCode>shadow-red-500</InlineCode> on a popup doesn't recolour it.{" "}
            <InlineCode>--glow-dark</InlineCode> is 0 in light mode and 1 in dark, and tells the
            effects which of the two they are in. Leave it as it is.
          </P>
        </>
      ),
    },
    {
      id: "corners",
      title: "Corners",
      content: (
        <>
          <P>
            One variable, <InlineCode>--radius</InlineCode>, sets them all, and each kind of part
            takes its share. It is <InlineCode>1rem</InlineCode>: a field has a little less, a card
            a quarter more, and a button four times as much, so its ends are round. Set it to{" "}
            <InlineCode>0rem</InlineCode> for square corners.
          </P>
          <P>Each kind also has a variable of its own. This gives the buttons small corners:</P>
          <CodeBlock
            lang="css"
            code={`:root {
  --glowyx-radius-control: 0.5rem;
}`}
          />
          <P>
            The others are <Codes names={corners} />.{" "}
            <A href="/docs/variables/#layout">Variables</A> says what each is for.
          </P>
        </>
      ),
    },
    {
      id: "fonts",
      title: "Fonts",
      content: (
        <>
          <P>
            The components use your page's font. With Tailwind, name it once and the{" "}
            <InlineCode>font-sans</InlineCode> class and the page follow:
          </P>
          <CodeBlock
            lang="css"
            code={`@theme inline {
  --font-sans: "Archivo Variable", ui-sans-serif, system-ui, sans-serif;
}`}
          />
          <P>
            <A href="/docs/fonts/">Fonts</A> has typefaces that go with the components, and the
            lines that load each one. To load none, import{" "}
            <InlineCode>glowyx-ui/system-fonts.css</InlineCode> after the theme and put one of its
            classes on the <InlineCode>html</InlineCode> element. They take fonts that devices have
            already: <Codes names={Object.keys(systemFonts).map((name) => `font-stack-${name}`)} />.
          </P>
          <P>
            Both ways, a <InlineCode>font-family</InlineCode> in your own{" "}
            <InlineCode>body</InlineCode> rule wins. Write{" "}
            <InlineCode>font-family: var(--font-sans)</InlineCode> there, or take the line out.
          </P>
        </>
      ),
    },
    {
      id: "part-of-a-page",
      title: "Part of a page",
      content: (
        <>
          <P>
            Set the variables on any element and everything inside takes them. For a dark section in
            a light page, use the class:
          </P>
          <CodeBlock
            lang="tsx"
            code={`<section className="dark bg-background text-foreground">
  <Button>Dark, whatever the page is</Button>
</section>`}
          />
          <P>
            The class <InlineCode>light</InlineCode> makes a part inside it light again. The two
            nest in any order, and the nearest one counts:
          </P>
          <CodeBlock
            lang="html"
            code={`<html class="dark">
  <body>
    <main>…</main>
    <aside class="light">…</aside>
  </body>
</html>`}
          />
          <P>
            If you set colours of your own, name the light parts beside{" "}
            <InlineCode>:root</InlineCode>. Without that, they have ours:
          </P>
          <CodeBlock
            lang="css"
            code={`:root,
.dark .light {
  --primary: oklch(0.5 0.13 155);
}

.dark {
  --primary: oklch(0.78 0.14 155);
}`}
          />
          <P>
            Your own <InlineCode>dark:</InlineCode> classes still apply everywhere inside{" "}
            <InlineCode>.dark</InlineCode>, so use the variables in a light part:{" "}
            <InlineCode>bg-card</InlineCode> rather than <InlineCode>bg-white</InlineCode> with{" "}
            <InlineCode>dark:bg-black</InlineCode>.
          </P>
          <P>
            Menus, dialogs, tooltips and toasts are drawn at the end of the page, outside your
            section, so they keep the page's theme. <Names ids={["theme-scope"]} /> in place of your
            element gives them the section's: <InlineCode>{'<ThemeScope mode="dark">'}</InlineCode>.
            By hand, put the class on their content as well.{" "}
            <GuideLink to="dark-mode">Dark mode</GuideLink> covers the whole page.
          </P>
        </>
      ),
    },
    {
      id: "wireframe-mode",
      title: "Wireframe mode",
      content: (
        <>
          <P>
            Add the <InlineCode>wireframe</InlineCode> class to the <InlineCode>html</InlineCode>{" "}
            element and every component turns grey, with square corners and no shadow under popups.
            It helps to settle what goes where before anyone talks about colours. It works in light
            and dark mode, over any theme, your own too:
          </P>
          <CodeBlock lang="html" code={'<html class="wireframe">'} />
          <P>
            With a Tailwind prefix, your own colours <NeedsLayer>need a layer for that</NeedsLayer>.
          </P>
          <P>
            On any other element, it changes what is inside. Dialogs, menus and other popups open at
            the end of the page, outside that element, so they keep their colours.
          </P>
          <P>
            It comes with <InlineCode>theme.css</InlineCode>,{" "}
            <InlineCode>theme-only.css</InlineCode> and <InlineCode>styles.css</InlineCode>. If you
            copied the components, it comes with{" "}
            <GuideLink to="getting-started" hash="copy-with-the-shadcn-cli">
              the theme
            </GuideLink>
            .
          </P>
        </>
      ),
    },
    {
      id: "for-your-own-elements",
      title: "For your own elements",
      content: (
        <>
          <P>
            The package has more stylesheets, for what you draw yourself. Import one after the
            theme:
          </P>
          <List>
            <li>
              <InlineCode>glowyx-ui/colors.css</InlineCode>: {colorFamilies.length} colours in
              twelve steps, for light and dark. With Tailwind CSS v4 they are classes, such as{" "}
              <InlineCode>bg-teal-3</InlineCode>, and without it variables, such as{" "}
              <InlineCode>--glowyx-teal-3</InlineCode>. One colour alone has a file of its own, such
              as <InlineCode>glowyx-ui/colors/teal.css</InlineCode>.
            </li>
            <li>
              <InlineCode>glowyx-ui/type-scale.css</InlineCode>: sizes, line heights and weights for
              text, as variables such as <InlineCode>--glowyx-text-title-lg-size</InlineCode>. A
              class on the page or on a part picks one of these sets:{" "}
              <Codes names={Object.keys(typeScales).map((name) => `type-${name}`)} />.
            </li>
            <li>
              Ready classes with effects: <Names ids={sheets("style")} />. Their pages have the
              lines to import.
            </li>
          </List>
        </>
      ),
    },
  ],
};
