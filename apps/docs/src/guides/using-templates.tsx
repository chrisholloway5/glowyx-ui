import { itemHref } from "../content/kinds.ts";
import { items } from "../lists/items.ts";
import { BlockThumbnail } from "../site/block-thumbnail";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List } from "../site/guide-parts";
import { InstallCommand } from "../site/install-command";
import { Picture } from "../site/picture";
import { InlineCode, P, PartLink } from "../site/prose";
import type { Guide } from "./types";

/** The section that the guide copies. */
const ID = "analytics-dashboard";
const section = items.filter((item) => item.kind === "block").find(({ id }) => id === ID);
if (!section) throw new Error(`Using sections copies "${ID}", which isn't there`);
const page = itemHref(section);

export const guide: Guide = {
  lead: (
    <>
      A section is a part of a page, or a whole one, made of the components. Copy its files into
      your app, put your own words in, and it is yours to change. To begin with a whole site, take a{" "}
      <A href="/docs/templates/">template</A>: its pages are put together from these sections
      already.
    </>
  ),
  sections: [
    {
      id: "copy-one",
      title: "Copy one",
      content: (
        <>
          <P>
            This one is <A href={page}>{section.title}</A>, and the rest of this guide copies it:
          </P>
          <BlockThumbnail id={ID} screen="desktop">
            <Picture id={ID} width={1280} />
          </BlockThumbnail>
          <P>
            Choose yours in <A href="/docs/blocks/">Sections</A>. Each opens in a page of its own,
            so you can try it at every width before you take it. With the CLI, one command brings
            its files and the components they use. You need Tailwind CSS v4 and our registry in{" "}
            <InlineCode>components.json</InlineCode>:{" "}
            <GuideLink to="nextjs" hash="copy-the-source">
              Next.js
            </GuideLink>{" "}
            and{" "}
            <GuideLink to="vite" hash="copy-the-source">
              Vite
            </GuideLink>{" "}
            show both.
          </P>
          <InstallCommand
            command={`npx shadcn@latest add @glowyx/${ID}`}
            what="the command for a section"
            choice
          />
          <P>
            The files go into a folder with the section's name. If you have components of the same
            names from shadcn/ui, such as <InlineCode>card.tsx</InlineCode>, the CLI asks before it
            replaces them. The section needs ours.
          </P>
          <P>
            If you installed the package, copy the files from the Package tab of{" "}
            <A href={page}>the section's page</A>. Those import from{" "}
            <InlineCode>glowyx-ui</InlineCode>, and nothing of yours is replaced.
          </P>
        </>
      ),
    },
    {
      id: "put-it-on-a-page",
      title: "Put it on a page",
      content: (
        <>
          <CodeBlock
            lang="tsx"
            title="app/dashboard/page.tsx"
            code={`import { AnalyticsDashboard } from "@/components/${ID}/${ID}";

export default function DashboardPage() {
  return (
    <main className="p-6">
      <AnalyticsDashboard />
    </main>
  );
}`}
          />
          <P>
            In a Vite app, write the same in <InlineCode>src/App.tsx</InlineCode>. The section needs
            no props to begin with, and takes a <InlineCode>className</InlineCode>. Its width is
            that of the place you give it, so it also fits beside a sidebar.
          </P>
        </>
      ),
    },
    {
      id: "change-its-words",
      title: "Change its words",
      content: (
        <>
          <P>
            The sample words, figures and links are in a file beside it whose name ends in{" "}
            <InlineCode>-data.ts</InlineCode>. Replace them there, in the same shape, and TypeScript
            tells you what is missing.
          </P>
          <List>
            <li>
              The language and the currency of its figures are in that file too. Change them once,
              and every number follows.
            </li>
            <li>
              Totals and changes are worked out from the rows. Change the rows, not the totals.
            </li>
            <li>
              For figures from a server, make what the section imports from that file its props, and
              pass them in. The part "Make it yours" on a section's page says where.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "change-its-look",
      title: "Change its look",
      content: (
        <>
          <P>
            It has the colours, corners and font of your app from the start.{" "}
            <GuideLink to="theming">Theming by hand</GuideLink> changes them for everything at once.
          </P>
          <P>
            To leave a part out, take out its element, its function and the imports that nothing
            uses any more. On a wide screen its place stays empty until a neighbour gets the room,
            here with <InlineCode>@2xl:col-span-2</InlineCode> on that one's Card. Look at the page
            in every width afterwards.
          </P>
        </>
      ),
    },
    {
      id: "keep-it-accessible",
      title: "Keep it accessible",
      content: (
        <>
          <P>We check each section as it comes. What you change is yours to check:</P>
          <List>
            <li>
              One <InlineCode>h1</InlineCode> on a page. Where you put two sections on one, turn the
              second one's into an <InlineCode>h2</InlineCode>, and what is under it a step down
              with it.
            </li>
            <li>
              Give it a <InlineCode>main</InlineCode>, as above, unless the page around it has one.
            </li>
            <li>
              Say in a link where it goes. "Prices" does, "Read more" five times on a page doesn't.
            </li>
            <li>
              Describe your own pictures in <InlineCode>alt</InlineCode>. A picture that says
              nothing gets an empty one.
            </li>
            <li>
              Rename what is named: a chart, a table and a group of buttons each have a name for
              screen readers, which still says what the sample showed.
            </li>
            <li>
              Check your colours again, in light and in dark:{" "}
              <GuideLink to="theming" hash="contrast">
                Keep it readable
              </GuideLink>{" "}
              has the numbers.
            </li>
            <li>
              If something on it keeps moving, give the page{" "}
              <GuideLink to="motion">a button that stops it</GuideLink>.
            </li>
          </List>
          <P>
            Then go through it once with Tab alone.{" "}
            <GuideLink to="accessibility" hash="your-part">
              Accessibility
            </GuideLink>{" "}
            has the rest of your part.
          </P>
        </>
      ),
    },
    {
      id: "updates",
      title: "Updates",
      content: (
        <P>
          A copy is yours: nothing changes it but you. To see what is new, add the section again in
          a branch and compare. Those who <PartLink to="copy-one">use the package</PartLink> get the
          newest components with npm, and their copy of the section goes on as it is.
        </P>
      ),
    },
  ],
};
