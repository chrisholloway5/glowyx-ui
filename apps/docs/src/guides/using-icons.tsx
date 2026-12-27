import { onNpm } from "../content/on-npm.ts";
import { items } from "../lists/items.ts";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List, Names, Snippet, WhenThere } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import { Delivery, IconStyles, MirroredIcon } from "./icon-art";
import type { Guide } from "./types";

const moving = items.filter(({ kind }) => kind === "icon").map(({ id }) => id);

/** Asked while it is drawn: the version on npm is known at build time only. */
function NotYet() {
  if (onNpm("icons")) return null;
  return (
    <P>
      The icons aren't in the version on npm yet. They come with the next one.
      <WhenThere path="/docs/icons/">
        {" "}
        Until then, copy one from <A href="/docs/icons/">Icons</A> as JSX or SVG.
      </WhenThere>
    </P>
  );
}

export const guide: Guide = {
  lead: (
    <>
      Every icon is a component of its own, drawn in five styles. It has the size and the colour of
      the text it stands in until you say otherwise.
    </>
  ),
  sections: [
    {
      id: "import-one",
      title: "Import one",
      content: (
        <>
          <NotYet />
          <Delivery />
          <Snippet file="icons.tsx" title="delivery.tsx" />
          <P>
            Each drawing has a path of its own, with the component for each style in it.{" "}
            <InlineCode>glowyx-ui/icons</InlineCode> has them all, and a build keeps only those you
            use. But Vite reads the whole list once in development, so a drawing's own path starts
            sooner.
          </P>
          <P>
            If you copy the components, copy the icons as well: the CLI has none of these drawings.
            <WhenThere path="/docs/icons/">
              {" "}
              <A href="/docs/icons/">Icons</A> gives you each one as a component, as JSX or as SVG.
            </WhenThere>
          </P>
        </>
      ),
    },
    {
      id: "five-styles",
      title: "Five styles",
      content: (
        <>
          <IconStyles />
          <P>
            The style is in the name, before <InlineCode>Icon</InlineCode>. Without one it is the
            outline. Keep to one style in a row of icons, and take solid for the one that is chosen.
          </P>
        </>
      ),
    },
    {
      id: "size-and-colour",
      title: "Size and colour",
      content: (
        <>
          <P>
            An icon is as large as the text around it. <InlineCode>size</InlineCode> takes a number
            of pixels or any CSS length, and with Tailwind a class such as{" "}
            <InlineCode>size-5</InlineCode> does the same. In a Button, a Toggle or a menu's item
            you need neither: they give their icons the size that fits.
          </P>
          <CodeBlock
            lang="tsx"
            code={'<CalendarIcon size={20} />\n<CalendarIcon size="1.5rem" />'}
          />
          <P>
            They are drawn on a grid of 24 pixels, so 24 and 48 are the sharpest. The colour is the
            text's: <InlineCode>text-primary</InlineCode> on the icon, or on anything around it,
            changes it.
          </P>
        </>
      ),
    },
    {
      id: "in-a-sentence",
      title: "In a sentence",
      content: (
        <>
          <P>
            Tailwind's base styles put every SVG on a line of its own. In the middle of a sentence,
            give the icon the class <InlineCode>inline</InlineCode>:
          </P>
          <CodeBlock
            lang="tsx"
            code={'<p>\n  Press <CalendarIcon className="inline" /> to choose a day.\n</p>'}
          />
          <P>
            In a flex row, as in the first example and in every Button, it needs nothing. Without
            Tailwind it stays in the line but sits a little high, until you give it{" "}
            <InlineCode>vertical-align: middle</InlineCode>.
          </P>
        </>
      ),
    },
    {
      id: "tone",
      title: "The second tone",
      content: (
        <>
          <P>
            A duotone icon has a pale part in the same colour. How strong it is, is a variable. Set
            it on one icon, or on a part of the page:
          </P>
          <CodeBlock
            lang="css"
            code={`.quiet {
  --glowyx-icon-tone: 0.15;
}`}
          />
          <P>
            0 leaves the lines alone, and 1 fills the pale part. Most drawings start at 0.25, and
            those with a pale line at 0.4.
          </P>
        </>
      ),
    },
    {
      id: "names",
      title: "When it needs a name",
      content: (
        <List>
          <li>
            Beside a word that says the same, it needs none. Screen readers skip it by themselves.
          </li>
          <li>
            Alone in a button or a link, name the button: <InlineCode>aria-label</InlineCode> on the
            Button, and nothing on the icon.
          </li>
          <li>
            Alone on the page, as a sign in a table, give the icon a <InlineCode>title</InlineCode>.
            It is read out, and browsers show it as a tooltip.
          </li>
        </List>
      ),
    },
    {
      id: "mirroring",
      title: "Mirroring",
      content: (
        <>
          <MirroredIcon />
          <P>
            Icons that point along the text, such as arrows to the next page, turn round by
            themselves inside <InlineCode>dir="rtl"</InlineCode>. A clock, a tick or a play button
            means the same in every language and stays as it is.
          </P>
          <P>If one that turns has to stay, such as an arrow on a map, take the turn away:</P>
          <CodeBlock lang="tsx" code={'<ArrowRightIcon style={{ scale: "none" }} />'} />
          <P>
            An SVG that you copied never turns. Give it the class{" "}
            <InlineCode>rtl:-scale-x-100</InlineCode>.{" "}
            <GuideLink to="right-to-left">Right to left</GuideLink> has the rest of the page.
          </P>
        </>
      ),
    },
    {
      id: "icons-that-move",
      title: "Icons that move",
      content: (
        // Not a P, which can't hold a list that opens.
        <div className="max-w-[36rem] text-pretty leading-7">
          Some icons show a change, such as a menu that becomes a cross. They are components with
          props of their own: <Names ids={moving} />.
        </div>
      ),
    },
  ],
};
