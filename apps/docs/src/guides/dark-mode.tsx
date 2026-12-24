import { darkClasses } from "../content/recipes.ts";
import { CodeBlock } from "../site/code-block";
import { GuideLink, List, Names, Snippet } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import { BothModes } from "./both-modes";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: (
    <>
      Put the class <InlineCode>dark</InlineCode> on the <InlineCode>html</InlineCode> element and
      every component switches. The rest is choosing when.
    </>
  ),
  sections: [
    {
      id: "one-class",
      title: "One class",
      content: (
        <>
          <P>
            This is one card, twice. Its code is the same on both sides, and only the class around
            it differs:
          </P>
          <BothModes />
        </>
      ),
    },
    {
      id: "choose-before-the-first-paint",
      title: "Choose before the first paint",
      content: (
        <>
          <P>
            Did <InlineCode>shadcn init</InlineCode> make your app? Then this is done, and a second
            script or button would work against it. Call <InlineCode>setTheme</InlineCode> instead,
            as the{" "}
            <GuideLink to="nextjs" hash="dark-mode">
              Next.js
            </GuideLink>{" "}
            and{" "}
            <GuideLink to="vite" hash="dark-mode">
              Vite
            </GuideLink>{" "}
            guides say.
          </P>
          <P>
            In any other app, this follows the system setting until the visitor chooses, and then
            remembers the choice. Put it in the page's <InlineCode>head</InlineCode>, before any
            stylesheet. There it runs before anything is drawn, so nobody sees a flash of the wrong
            theme.
          </P>
          <Snippet file="theme-script.html" />
          <P>
            In Next.js it goes in the root layout:{" "}
            <GuideLink to="nextjs" hash="dark-mode">
              here is the file
            </GuideLink>
            .
          </P>
          <P>
            If you would rather not keep this code yourself, <Names ids={["theme-provider"]} />{" "}
            comes with the script, remembers the choice and tells your own components which mode is
            on.
          </P>
        </>
      ),
    },
    {
      id: "add-a-button",
      title: "Add a button",
      content: (
        <>
          <Snippet file="theme-toggle.tsx" title="theme-toggle.tsx" />
          <P>
            The icons come from lucide-react. If your app doesn't have it, run{" "}
            <InlineCode>npm install lucide-react</InlineCode>.
          </P>
          <P>
            CSS picks the icon, so the button is right from the first paint too. Its name says what
            it does, whichever theme is on.
          </P>
        </>
      ),
    },
    {
      id: "the-browsers-own-parts",
      title: "The browser's own parts",
      content: (
        <>
          <P>
            Our theme sets <InlineCode>color-scheme</InlineCode> as well, so scrollbars, date
            pickers and everything else the browser draws turn dark across the whole page. If your
            own CSS sets <InlineCode>color-scheme</InlineCode>, as Vite's starter does, yours can
            win: take that line out. The theme's rule also beats a{" "}
            <InlineCode>{'<meta name="color-scheme">'}</InlineCode>.
          </P>
          <P>If you copied the components and kept your own theme, set it yourself:</P>
          <CodeBlock
            lang="css"
            code={`:root {
  color-scheme: light;
}

.dark {
  color-scheme: dark;
}`}
          />
          <P>
            If your dark theme hangs on another selector than <InlineCode>.dark</InlineCode>, move{" "}
            <InlineCode>--overlay</InlineCode>, <InlineCode>--popup-shadow</InlineCode> and{" "}
            <InlineCode>--glow-dark</InlineCode> into your own dark rule too. The CLI adds them
            under <InlineCode>.dark</InlineCode>, and without the move they keep their light values.
          </P>
        </>
      ),
    },
    {
      id: "good-to-know",
      title: "Good to know",
      content: (
        <>
          <List>
            <li>
              Tailwind's own <InlineCode>dark:</InlineCode> classes follow the system setting, not
              the class, until your stylesheet says otherwise. The button above needs them to:
              <div className="py-3">
                <CodeBlock lang="css" code={darkClasses} />
              </div>
              An app made with <InlineCode>shadcn init</InlineCode> has a line like it, and so do
              our install steps. The CLI also adds one when it copies into a project that has none.
            </li>
            <li>
              Using next-themes? Set <InlineCode>attribute="class"</InlineCode> and leave the script
              out: it brings its own.
            </li>
            <li>
              A strict <GuideLink to="content-security-policy">Content Security Policy</GuideLink>{" "}
              blocks an inline script unless it has a nonce or its hash is allowed.
            </li>
            <li>
              Colours you have changed need a value for each mode. See{" "}
              <GuideLink to="theming">Theming by hand</GuideLink>.
            </li>
          </List>
        </>
      ),
    },
  ],
};
