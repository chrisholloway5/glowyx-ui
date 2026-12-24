import { effectLists } from "../content/what-pieces-do.ts";
import { A, GuideLink, List, Names, Snippet } from "../site/guide-parts";
import { InstallCommand } from "../site/install-command";
import { InlineCode, P, SubHeading } from "../site/prose";
import { MotionPanel } from "./motion-panel";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: (
    <>
      Effects hold still for people who ask for less motion, and stop when nobody is looking. For
      everyone else, give the page a button.
    </>
  ),
  sections: [
    {
      id: "one-button-for-a-page",
      title: "One button for a page",
      content: (
        <>
          <MotionPanel />
          <P>
            Anything that starts on its own, moves for more than five seconds and sits beside other
            content needs a way to stop it. That is{" "}
            <A href="https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html">
              WCAG 2.2.2
            </A>
            , at level A. The reduced-motion setting alone doesn't meet it: many people have never
            found that setting.
          </P>
          <P>
            Every effect that keeps moving takes <InlineCode>paused</InlineCode>. This file keeps
            one answer for all of them, on the <InlineCode>html</InlineCode> element, and remembers
            it for the next visit:
          </P>
          <Snippet file="page-motion.tsx" title="page-motion.tsx" />
          <P>
            The icons come from lucide-react. If your app doesn't have it, run{" "}
            <InlineCode>npm install lucide-react</InlineCode>.
          </P>
          <P>
            Put one <InlineCode>PauseButton</InlineCode> near the top of the page and pass{" "}
            <InlineCode>usePaused()</InlineCode> to each effect. There is no provider to add. This
            is the panel above, and its button works for this whole site:
          </P>
          <Snippet file="page-motion-hero.tsx" title="hero.tsx" />
          <P>
            The button hides itself when the system asks for less motion, because then nothing moves
            and it would have nothing to stop. That takes Tailwind's{" "}
            <InlineCode>motion-reduce:</InlineCode>; without Tailwind, hide it in a{" "}
            <InlineCode>prefers-reduced-motion</InlineCode> media query.
          </P>
          <P>
            Animations of your own can listen too:{" "}
            <InlineCode>html[data-motion="paused"]</InlineCode> matches in your CSS while the page
            is paused.
          </P>
        </>
      ),
    },
    {
      id: "which-effects-pause",
      title: "Which effects need it",
      content: (
        <>
          <List>
            <li>
              <strong className="font-semibold">These keep moving, and take</strong>{" "}
              <InlineCode>paused</InlineCode>: <Names ids={effectLists.moving} />.
            </li>
            <li>
              <strong className="font-semibold">These stop by themselves</strong> within five
              seconds: <Names ids={effectLists.ending} />. Keep it that way if you raise a{" "}
              <InlineCode>duration</InlineCode> or a <InlineCode>delay</InlineCode>.
            </li>
            <li>
              <strong className="font-semibold">These answer the visitor</strong>, and rest when the
              pointer does: <Names ids={effectLists.answering} />.
            </li>
            {effectLists.still.length > 0 ? (
              <li>
                <strong className="font-semibold">These never move</strong>:{" "}
                <Names ids={effectLists.still} />.
              </li>
            ) : null}
          </List>
          <P>
            Other pieces move when something happens, or while they load. A few go on if you ask
            them to:
          </P>
          <List>
            <li>
              <Names ids={["voice-orb"]} /> takes <InlineCode>paused</InlineCode> too.
            </li>
            <li>
              <Names ids={["status", "indicator"]} /> have a ring while{" "}
              <InlineCode>pulse</InlineCode> is set: write{" "}
              <InlineCode>{"pulse={!paused}"}</InlineCode>.
            </li>
            <li>
              <Names ids={["liquid-gauge"]} /> rests after five seconds of waves. To let it go on,
              write <InlineCode>{"playing={!paused}"}</InlineCode>.
            </li>
            <li>
              <Names ids={["live-chart", "bar-race-chart"]} /> have a Pause button of their own.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "reduced-motion",
      title: "Reduced motion",
      content: (
        <>
          <P>
            When the system asks for less motion, every effect shows a finished, still picture, and
            text is there to read from the start. Dialogs, menus and toasts appear without sliding.
            You have nothing to set.
          </P>
          <P>To see it, turn the setting on:</P>
          <List>
            <li>Windows: Settings, Accessibility, Visual effects, Animation effects off.</li>
            <li>macOS: System Settings, Accessibility, Motion, Reduce motion.</li>
            <li>iPhone and iPad: Settings, Accessibility, Motion, Reduce Motion.</li>
            <li>
              Android: Settings, Accessibility, Remove animations. Some phones word it differently.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "off-screen",
      title: "Off screen",
      content: (
        <>
          <P>
            Effects also stop when they scroll out of view or the tab is hidden, and carry on when
            they come back.
          </P>
        </>
      ),
    },
    {
      id: "your-own-motion",
      title: "Your own motion",
      content: (
        <>
          <P>
            The effects use three hooks, and you can too. This counter runs only while it is on
            screen, in a visible tab, for someone who hasn't asked for less motion:
          </P>
          <Snippet file="ticker.tsx" title="ticker.tsx" />
          <P>Copying the source? Add the hooks as you would a component:</P>
          <InstallCommand
            command={
              "npx shadcn@latest add @glowyx/use-in-view @glowyx/use-page-visible @glowyx/use-reduced-motion"
            }
            what="the command for the hooks"
            choice
          />
          <SubHeading>In CSS</SubHeading>
          <P>
            Tailwind's <InlineCode>motion-safe:</InlineCode> and{" "}
            <InlineCode>motion-reduce:</InlineCode> do the same for a transition. More on what we
            test is in <GuideLink to="accessibility">Accessibility</GuideLink>.
          </P>
        </>
      ),
    },
  ],
};
