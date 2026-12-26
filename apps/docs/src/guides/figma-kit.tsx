import { GITHUB_URL } from "../content/site.ts";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: (
    <>
      The components, the icons and the colours of this library as a Figma file. A small plugin
      draws them from the code, so a Button in Figma has the variants, the sizes and the names that
      it has in React.
    </>
  ),
  sections: [
    {
      id: "make-the-plugin",
      title: "Make the plugin",
      content: (
        <>
          <P>
            The kit isn't in the Figma Community yet. For now, somebody who has{" "}
            <A href="https://nodejs.org/">Node.js</A> makes the plugin from{" "}
            <A href={GITHUB_URL}>our repository</A>:
          </P>
          <CodeBlock
            lang="bash"
            code={`git clone ${GITHUB_URL}.git
cd glowyx-ui
npm ci
npx playwright install chromium
npm run build
npm run figma:kit`}
          />
          <P>
            The last step opens every component in a browser and measures it, which takes about an
            hour the first time. Then the plugin is in the folder{" "}
            <InlineCode>apps/figma/dist</InlineCode>. It is three files, and a designer needs
            nothing else: send them the folder.
          </P>
        </>
      ),
    },
    {
      id: "run-it",
      title: "Run it in Figma",
      content: (
        <>
          <P>You need Figma's desktop app, as the browser can't open a plugin from your disk.</P>
          <ol className="flex max-w-[36rem] list-decimal flex-col gap-2 text-pretty ps-5 leading-7 marker:text-muted-foreground">
            <li>Open a new, empty design file.</li>
            <li>
              In the menu, choose Plugins, Development, then Import new plugin from manifest, and
              take <InlineCode>manifest.json</InlineCode> from the folder.
            </li>
            <li>Choose Plugins, Development, Glowyx UI kit.</li>
            <li>
              Tick what you want and press Make the kit. With all of it, let it work for a while.
              You can stop it and go on later.
            </li>
          </ol>
          <P>
            The plugin has no access to the network. It writes into the open file and nowhere else.
          </P>
        </>
      ),
    },
    {
      id: "what-is-in-it",
      title: "What is in the file",
      content: (
        <List>
          <li>
            Variables for colours, sizes, spaces, corners and type. They have the names of the CSS
            variables in <GuideLink to="theming">Theming by hand</GuideLink>. Change{" "}
            <InlineCode>primary</InlineCode>, and every component that uses it follows. Only some
            colours under <InlineCode>mixed</InlineCode> don't: CSS mixes those from two others, and
            Figma can't.
          </li>
          <li>Text styles, and an effect style for each shadow.</li>
          <li>Every icon as a component, with its five styles as variants.</li>
          <li>
            One component set for each component. The properties are the props of the code, such as{" "}
            <InlineCode>variant=outline</InlineCode> and <InlineCode>size=sm</InlineCode>. Hover,
            focus and pressed are values of <InlineCode>state</InlineCode>.
          </li>
        </List>
      ),
    },
    {
      id: "the-free-plan",
      title: "On Figma's free plan",
      content: (
        <>
          <P>
            The kit is complete there too, but in another form. The free Starter plan gives a
            collection of variables only one mode. So the dark look has variables and components of
            its own, with "dark" at the end of their names, beside the light ones.
          </P>
          <P>
            It also has three pages for each file, so all components share one page, with a section
            for each category. On a paid plan, each category has a page, and one component is light
            or dark by the mode of the frame around it.
          </P>
          <P>
            With two of each component the file is large. If Figma warns you that it is running out
            of memory, make two files, each with half of the ticks.
          </P>
        </>
      ),
    },
    {
      id: "a-new-version",
      title: "When a new version comes out",
      content: (
        <P>
          Run the new plugin in the same file. It changes what it made and doubles nothing, so the
          copies you placed in your designs stay connected and take on the new look. What you drew
          yourself, it leaves alone. But its own variables and components go back to how the code
          has them. If you changed a colour of the kit, change it again afterwards.
        </P>
      ),
    },
    {
      id: "what-is-missing",
      title: "What is missing",
      content: (
        <List>
          <li>
            Components that Figma can't show as they are: those that draw on a canvas, that fade out
            behind a mask, or that are nothing without their movement.
          </li>
          <li>
            Some combinations of variants. Where a component has very many, the file has every value
            of every property, but not each with all others. The set's description says so.
          </li>
          <li>
            Fonts of your own. The components are in Inter, code is in JetBrains Mono and serif text
            in Source Serif 4. All three are in Figma already.
          </li>
          <li>
            Figures of equal width in tables and charts. A plugin can't switch them on, so a number
            may be a hair narrower than in the browser.
          </li>
        </List>
      ),
    },
  ],
};
