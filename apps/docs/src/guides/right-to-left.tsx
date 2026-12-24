import { CodeBlock } from "../site/code-block";
import { GuideLink, List, Names, Snippet } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import { DirectionPanel } from "./direction-panel";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: (
    <>
      Two settings: one for the browser, which lays the page out, and one for the components, which
      handle the arrow keys.
    </>
  ),
  sections: [
    {
      id: "set-the-direction",
      title: "Set the direction",
      content: (
        <>
          <P>Here is a small page in Arabic with both. Switch one off to see what it does:</P>
          <DirectionPanel />
          <P>In your app they stand in the layout, round everything:</P>
          <Snippet file="rtl-layout.tsx" title="app/layout.tsx" />
          <P>
            Keep what your own layout has, such as fonts and metadata. The provider is Base UI's,
            and the package passes it on. If you copied the source, import it from{" "}
            <InlineCode>@base-ui/react/direction-provider</InlineCode>, which the CLI has installed.
          </P>
          <P>
            In a Vite app, put <InlineCode>lang</InlineCode> and <InlineCode>dir</InlineCode> on the{" "}
            <InlineCode>html</InlineCode> element in <InlineCode>index.html</InlineCode>, and the
            provider around your app.
          </P>
        </>
      ),
    },
    {
      id: "what-the-provider-changes",
      title: "What the provider changes",
      content: (
        <>
          <P>
            Without it the page looks right and the keys are wrong: the left arrow goes the way the
            right one should. It matters in these, and in whatever is built on them:
          </P>
          <List>
            <li>Tabs, Radio Group and Toggle Group, where the arrows move between items</li>
            <li>
              Slider, where they change the value, and where a press on the track would set the
              value at its other end
            </li>
            <li>Menu and Context Menu, where they open and close a submenu</li>
          </List>
          <P>
            For a right-to-left part of a left-to-right page, put <InlineCode>dir="rtl"</InlineCode>{" "}
            on the part and the provider around it.
          </P>
        </>
      ),
    },
    {
      id: "what-stays-put",
      title: "What stays put",
      content: (
        <>
          <List>
            <li>
              <InlineCode>Toaster</InlineCode> positions and <InlineCode>Drawer</InlineCode> sides
              say left and right, and mean it. Both start on the right. To mirror them, set{" "}
              <InlineCode>position="bottom-left"</InlineCode> and{" "}
              <InlineCode>side="left"</InlineCode>.
            </li>
            <li>
              Charts run from left to right. What stands around one, such as its legend and its
              table, follows the page.
            </li>
            <li>
              Most icons. Those that point along a line of text can turn round:{" "}
              <GuideLink to="using-icons" hash="mirroring">
                Using icons
              </GuideLink>{" "}
              says how.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "room-for-the-script",
      title: "Room for the script",
      content: (
        <>
          <P>
            Arabic letters need more room between lines than Latin ones, and no extra space between
            the letters. Import <InlineCode>glowyx-ui/language-styles.css</InlineCode> after the
            theme: it goes by <InlineCode>lang</InlineCode> and sets variables for each script.{" "}
            <Names ids={["pull-quote"]} /> and our other text components read them, and your own CSS
            can too:
          </P>
          <CodeBlock
            lang="css"
            code={`p {
  line-height: calc(1.5 + var(--glowyx-text-leading-extra, 0));
}`}
          />
        </>
      ),
    },
    {
      id: "what-we-have-checked",
      title: "What we have checked",
      content: (
        <>
          <P>
            The components above, by keyboard, and the look of Dialog, Toast and Menu, in Chromium.
            If something sits on the wrong side,{" "}
            <GuideLink to="accessibility" hash="report-a-problem">
              tell us
            </GuideLink>
            .
          </P>
        </>
      ),
    },
  ],
};
