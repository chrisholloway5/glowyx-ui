import { GITHUB_URL } from "../content/site.ts";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";

/** Where the finished file is in Figma's Community, as soon as it is there: docs/figma-kit.md. */
const COMMUNITY_URL: string | undefined = undefined;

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
      id: "get-it",
      title: "Get the kit",
      content: (
        <>
          {COMMUNITY_URL && (
            <P>
              The quickest way is <A href={COMMUNITY_URL}>the finished file</A> in Figma's
              Community. Open a copy of it, and skip to{" "}
              <GuideLink to="figma-kit" hash="use-it">
                Design with it
              </GuideLink>
              . With the plugin you can also draw it into a file of your own.
            </P>
          )}
          {!COMMUNITY_URL && (
            <P>
              The plugin is new, and hasn't run in Figma itself yet. It was tested in a stand-in
              that refuses what Figma refuses. If something goes wrong,{" "}
              <A href={`${GITHUB_URL}/issues`}>please tell us</A>.
            </P>
          )}
          <P>
            From version 0.3.0 on, <A href={`${GITHUB_URL}/releases`}>each release on GitHub</A> has
            the plugin among its files, as <InlineCode>glowyx-ui-figma-kit.zip</InlineCode>.
            Download it, and unpack it to a place where it can stay, for Figma opens the plugin from
            there. You need no code.
          </P>
          <P>
            You also need Figma's desktop app, as the browser can't open a plugin from your disk.
          </P>
          <ol className="flex max-w-[36rem] list-decimal flex-col gap-2 text-pretty ps-5 leading-7 marker:text-muted-foreground">
            <li>Open a new, empty design file.</li>
            <li>
              Open the Figma menu at the top left. Choose Plugins, Development, then Import new
              plugin from manifest, and take <InlineCode>manifest.json</InlineCode> from the folder.
              You do this only once.
            </li>
            <li>In the same menu, choose Plugins, Development, Glowyx UI kit. A window opens.</li>
            <li>
              For a first look, take away the tick at Everything, set the one at Overlays, and press
              Make the kit.
            </li>
            <li>
              Press Back, tick Everything or what you want of it, and press Make the kit again. All
              of it takes a while. You can stop it and go on later.
            </li>
          </ol>
          <P>
            The plugin has no access to the network. It writes into the open file and nowhere else.
          </P>
        </>
      ),
    },
    {
      id: "use-it",
      title: "Design with it",
      content: (
        <List>
          <li>
            Open Assets, search for a component by its name, and drag it into your design. Its
            properties are the props of the code, so what you choose is what a developer writes.
          </li>
          <li>
            In many components the words are properties too, such as <InlineCode>title</InlineCode>{" "}
            or <InlineCode>label</InlineCode>. All others you change on the layer itself.
          </li>
          <li>
            For the dark look, select a frame, and under Appearance choose the mode Dark of the
            collection Colours. With nothing selected, you choose it for the whole page. On{" "}
            <GuideLink to="figma-kit" hash="the-free-plan">
              the free plan
            </GuideLink>
            , take the component whose name ends in "dark".
          </li>
          <li>
            For your own colours, open Variables in the bar on the left and change one. Every
            component that uses it follows. The <A href="/theme/">theme maker</A> shows which
            colours go together.
          </li>
          <li>
            A component's description says what it is for, and links to its page here, with the
            code.
          </li>
        </List>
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
            With two of each component the file is large, so a component with very many variants has
            fewer combinations of them there. Draw the icons into a file of their own: there are
            thousands. If Figma still warns you that it is running out of memory, take away the tick
            at "A dark copy of each component".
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
            Components that Figma can't show as they are: those that draw on a canvas, that play a
            video, or whose words are turned.
          </li>
          <li>
            Some combinations of variants. Where a component has very many, the file has every value
            of every property, but not each with all others. Of a few that are very large, such as
            the calendar of a year, it has only the first variants. The set's description says so.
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
    {
      id: "make-the-plugin",
      title: "Make the plugin yourself",
      content: (
        <>
          <P>
            For a kit of the newest code, or of a library that you changed. You need{" "}
            <A href="https://nodejs.org/">Node.js</A>:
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
            The last step opens every component in a browser and measures it, which takes an hour or
            two the first time. Then the plugin is in the folder{" "}
            <InlineCode>apps/figma/dist</InlineCode>. With names behind it, such as{" "}
            <InlineCode>npm run figma:kit button dialog</InlineCode>, it makes a kit of only these.
          </P>
        </>
      ),
    },
  ],
};
