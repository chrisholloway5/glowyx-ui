import { A, GuideLink, List, Names } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: (
    <>
      We build to WCAG 2.2, level AA. No outside body has checked us, so this is what we test, what
      we don't, and what we know is wrong.
    </>
  ),
  sections: [
    {
      id: "what-we-test",
      title: "What we test",
      content: (
        <>
          <P>These run on every change, and a failure stops it:</P>
          <List>
            <li>
              <strong className="font-semibold">Names, roles and states.</strong> axe checks every
              component's markup, in its common states. A test fails if a component has no such
              check.
            </li>
            <li>
              <strong className="font-semibold">Keyboard.</strong> The tests work the components
              from the keyboard, and check where focus goes when something opens and closes.
            </li>
            <li>
              <strong className="font-semibold">Contrast.</strong> Text in the default theme, and
              with each of our colour presets, is at 4.5:1 or more, and control edges, the focus
              ring and chart colours at 3:1 or more, in light and dark. The tests work it out from
              the colours themselves.
            </li>
            <li>
              <strong className="font-semibold">Motion.</strong> With reduced motion on, effects
              hold still.
            </li>
          </List>
          <P>
            The parts with hard keyboard and focus rules, such as Dialog, Menu, Select and Tabs, are
            built on <A href="https://base-ui.com/">Base UI</A>.
          </P>
        </>
      ),
    },
    {
      id: "what-we-dont-test",
      title: "What we don't test",
      content: (
        <>
          <List>
            <li>
              <strong className="font-semibold">Screen readers.</strong> We check what the browser
              is told, not what NVDA, JAWS, VoiceOver or TalkBack then say. If you use one, your
              report is worth more than our tests.
            </li>
            <li>
              <strong className="font-semibold">Real phones and tablets.</strong> We test touch in a
              desktop browser that acts like a phone.
            </li>
            <li>
              <strong className="font-semibold">Speech control and switches.</strong> We haven't
              tried either.
            </li>
            <li>
              <strong className="font-semibold">Your colours.</strong> The contrast above is that of
              ours.{" "}
              <GuideLink to="theming" hash="contrast">
                Theming by hand
              </GuideLink>{" "}
              says what to check in yours.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "known-gaps",
      title: "Gaps we know of",
      content: (
        <>
          <List>
            <li>
              <A href="/docs/components/toast/">Toast</A>: if you came to it with Tab, closing the
              last one loses your place on the page. If you came with F6, you go back to where you
              were.
            </li>
            <li>
              <A href="/docs/components/spinner/">Spinner</A>: one that is already on the page when
              it loads may not be read out. If the wait matters, say it in text.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "who-needs-more",
      title: "For people who need more",
      content: (
        <>
          <P>
            Some of our stylesheets help where the default theme isn't enough. Import those you
            want:
          </P>
          <List>
            <li>
              <Names ids={["mode-contrast"]} />: text at 7:1 and clear edges, by itself for whoever
              has asked their system for more contrast.
            </li>
            <li>
              <Names ids={["mode-signals"]} />: status colours that people who confuse red and green
              can tell apart.
            </li>
            <li>
              <Names ids={["preset-text"]} />: larger text, on top of what the browser is set to.
            </li>
          </List>
          <P>
            Make them settings of your app. The{" "}
            <A href="/docs/components/theme-provider/#settings">Theme Provider</A> remembers what
            each visitor chose.
          </P>
        </>
      ),
    },
    {
      id: "your-part",
      title: "Your part",
      content: (
        <>
          <P>A component can't know what your page means. These are left to you:</P>
          <List>
            <li>
              Name every control. A field takes a label; a button that shows only an icon needs{" "}
              <InlineCode>aria-label</InlineCode>.
            </li>
            <li>
              Name what scrolls. A <A href="/docs/components/table/">Table</A> or{" "}
              <A href="/docs/components/scroll-area/">Scroll Area</A> takes focus when its content
              overflows. Give it a caption or an <InlineCode>aria-label</InlineCode>, so that a
              screen reader has something to say there.
            </li>
            <li>
              Give headings the level that fits the page. <InlineCode>CardTitle</InlineCode> is a{" "}
              <InlineCode>div</InlineCode> until you pass{" "}
              <InlineCode>{"render={<h2 />}"}</InlineCode>.
            </li>
            <li>
              Give a page with moving effects{" "}
              <GuideLink to="motion">a button that stops them</GuideLink>.
            </li>
            <li>Never let colour alone carry the meaning. Say it in words as well.</li>
          </List>
          <P>Each component's page has a section on its keys and what it needs from you.</P>
        </>
      ),
    },
    {
      id: "report-a-problem",
      title: "Report a problem",
      content: (
        <>
          <P>
            <A href="https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml">
              Open a bug report
            </A>{" "}
            and tick “This is an accessibility problem”. Say which component, what you use (browser,
            screen reader, keyboard, zoom), what you expected and what happened. You don't need to
            know the cause or the rule it breaks. The form needs a GitHub account.
          </P>
        </>
      ),
    },
  ],
};
