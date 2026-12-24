import { CodeBlock } from "../site/code-block";
import { List, Snippet } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import { PublishPanel } from "./publish-panel";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: <>Things that work the same way in every component, and that are hard to guess.</>,
  sections: [
    {
      id: "stop-what-a-component-does",
      title: "Stop what a component does",
      content: (
        <>
          <P>
            Call <InlineCode>details.cancel()</InlineCode> in its change handler, such as{" "}
            <InlineCode>onOpenChange</InlineCode> or <InlineCode>onValueChange</InlineCode>.{" "}
            <InlineCode>details</InlineCode> is the second argument. This button opens the dialog
            only once the page is saved:
          </P>
          <PublishPanel />
          <Snippet file="stop-action.tsx" title="publish-button.tsx" />
          <P>
            <InlineCode>event.preventDefault()</InlineCode> in <InlineCode>onClick</InlineCode>{" "}
            doesn't stop it. <InlineCode>event.preventBaseUIHandler()</InlineCode> does, but only
            where the click itself acts, as on a Dialog's trigger. Menu, Select and Tabs act before
            the click.
          </P>
        </>
      ),
    },
    {
      id: "a-value-that-loads-later",
      title: "Pass a value that loads later",
      content: (
        <>
          <P>
            Most controls that start with <InlineCode>undefined</InlineCode> ignore a value given
            later. While the data loads, pass an empty value instead:
          </P>
          <List>
            <li>
              Input and Textarea: <InlineCode>""</InlineCode>
            </li>
            <li>
              Checkbox and Switch: <InlineCode>false</InlineCode>
            </li>
            <li>
              Slider: a number, such as <InlineCode>0</InlineCode>
            </li>
            <li>
              Select, Combobox, Radio Group and Number Field: <InlineCode>null</InlineCode>
            </li>
            <li>
              A group where several can be chosen: <InlineCode>[]</InlineCode>
            </li>
          </List>
          <Snippet file="late-values.tsx" title="settings-form.tsx" />
        </>
      ),
    },
    {
      id: "style-one-part",
      title: "Style one part",
      content: (
        <>
          <P>
            Every part has a <InlineCode>data-slot</InlineCode> for your CSS to select, and the
            names are stable:
          </P>
          <CodeBlock
            lang="css"
            code={`[data-slot="dialog-title"] {
  letter-spacing: 0;
}`}
          />
          <P>
            Most effects have an attribute named after them instead, such as{" "}
            <InlineCode>[data-glowyx-aurora]</InlineCode>. To change one use of a part, give it a{" "}
            <InlineCode>className</InlineCode>: your classes win over ours.
          </P>
        </>
      ),
    },
    {
      id: "inside-a-layout-that-scrolls",
      title: "Inside a layout that scrolls",
      content: (
        <>
          <P>
            If your main area scrolls instead of the page, give that area{" "}
            <InlineCode>position: relative</InlineCode>, and do the same for anything else you make
            scroll. Custom controls with a <InlineCode>name</InlineCode>, such as Checkbox and
            Select, have a hidden input beside them, and text for screen readers is hidden the same
            way. Without that position, hidden content can make the page itself longer and add a
            second scrollbar.
          </P>
          <P>
            Give a sticky header a <InlineCode>z-index</InlineCode>, and anything else you lay over
            a form. Without one, some components show on top of it and take its clicks.
          </P>
          <Snippet file="scrolling-layout.css" title="Your stylesheet" />
        </>
      ),
    },
    {
      id: "tests-with-jest",
      title: "Tests with Vitest or Jest",
      content: (
        <>
          <P>
            In code that you test, import from a component's own path, such as{" "}
            <InlineCode>glowyx-ui/button</InlineCode>. An import from{" "}
            <InlineCode>glowyx-ui</InlineCode> makes Vitest and Jest load every component, again for
            each test file, which takes seconds.
          </P>
          <P>
            Vitest needs no setting. Jest can stop at the import with “Must use import to load ES
            Module”, because the package holds ES modules only and Jest leaves installed packages as
            they are. Let it transform this one in your Jest config:
          </P>
          <CodeBlock
            lang="tsx"
            code={`transformIgnorePatterns: [
  "/node_modules/(?!.pnpm|glowyx-ui)",
],`}
          />
          <P>
            The transform has to take <InlineCode>.js</InlineCode> files too. With ts-jest, that is
            the preset <InlineCode>ts-jest/presets/js-with-ts</InlineCode>.
          </P>
          <P>
            <InlineCode>next/jest</InlineCode> keeps its own list. There, add{" "}
            <InlineCode>transpilePackages: ["glowyx-ui"]</InlineCode> to{" "}
            <InlineCode>next.config.ts</InlineCode> instead.
          </P>
        </>
      ),
    },
    {
      id: "in-a-shadow-root",
      title: "In a shadow root",
      content: (
        <>
          <P>
            A widget or a browser extension can draw the components in a shadow root. Put{" "}
            <InlineCode>glowyx-ui/styles.css</InlineCode> inside it, because the page's own styles
            don't reach in. In Vite, <InlineCode>?inline</InlineCode> gives you the stylesheet as
            text:
          </P>
          <Snippet file="shadow-root.tsx" title="widget.tsx" />
          <P>
            It starts from our theme, not the page's. Put the class <InlineCode>dark</InlineCode>{" "}
            and your own colours on the element that holds the root.
          </P>
          <P>
            Menus, dialogs and toasts go to the end of the page by default, where these styles
            aren't. Give their content, or <InlineCode>Toaster</InlineCode>, a{" "}
            <InlineCode>container</InlineCode> inside the root.
          </P>
        </>
      ),
    },
  ],
};
