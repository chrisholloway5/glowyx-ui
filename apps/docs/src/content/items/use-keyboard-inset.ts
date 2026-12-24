import type { UseKeyboardInsetOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseKeyboardInsetOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description:
      "false stops looking and takes the variable off the element, for a bar that isn't at the bottom just now.",
  },
};

export default {
  kind: "hook",
  id: "use-keyboard-inset",
  title: "useKeyboardInset",
  description: "How much of the page the phone's keyboard covers, so a bar can stay above it.",
  category: "hooks",
  keywords: [
    "virtual keyboard",
    "on-screen keyboard",
    "soft keyboard",
    "visualViewport",
    "iOS keyboard",
    "message box",
    "fixed bottom",
  ],
  imports: ["Input", "useKeyboardInset"],
  usage: `export function ReplyBar() {
  const { ref } = useKeyboardInset();

  return (
    <form ref={ref} className="fixed inset-x-0 bottom-[var(--glowyx-keyboard-inset,0px)] bg-card p-3">
      <Input aria-label="Your reply" />
    </form>
  );
}`,
  clientUsage: true,
  examples: ["use-keyboard-inset-composer", "use-keyboard-inset-tabs"],
  exampleTitles: {
    "use-keyboard-inset-composer": "A message box above the keyboard",
    "use-keyboard-inset-tabs": "Tabs that go while somebody types",
  },
  notes: [
    {
      id: "try-it",
      title: "Try it on a phone",
      text: "On a computer no keyboard covers the page, so the examples look like any bar and any tabs there. The small screen in a browser's developer tools has no keyboard either.",
    },
    {
      id: "why",
      title: "Why CSS isn't enough",
      text: "iOS, and Chrome on Android by default, lay the keyboard over the page. The page keeps its height, `100dvh` too, so what is fixed to its bottom is behind the keyboard. iOS may also push the page up to show the field, and the hook leaves out what that has uncovered. Where the page does get shorter, as with `interactive-widget=resizes-content` in the viewport meta tag, the variable stays `0px`, so there is no gap.",
    },
    {
      id: "bottom-of-window",
      title: "For what stands at the bottom of the window",
      text: "The number is counted from the window's lower edge. In a box that ends higher up it is too much. A Dialog with `scroll=\"body\"` keeps above the keyboard by itself and doesn't need the hook.",
    },
    {
      id: "column",
      title: "A chat that fills the screen",
      text: "Put the ref on the column and use the variable as its padding: the list gives up the room, and the message box stays in the flow.",
      code: '<div ref={ref} className="flex h-dvh flex-col pb-[var(--glowyx-keyboard-inset,0px)]" />',
    },
    {
      id: "home-bar",
      title: "Phones with a home bar",
      text: "The keyboard covers the strip that a phone keeps for its home bar. Take the larger of the two, not their sum, or a gap is left above the keyboard.",
      code: '<div className="pb-[max(env(safe-area-inset-bottom),var(--glowyx-keyboard-inset,0px))]" />',
    },
    {
      id: "open",
      title: "What counts as a keyboard",
      text: "More than 80px have to be gone: less is the browser's own bars, or the strip that a hardware keyboard brings. A page zoomed in with two fingers counts as having no keyboard. iOS zooms in by itself on a field with text under 16px, so give fields 16px on phones, as the Input here does. Where the page gets shorter instead, `open` is true when somebody types on a touch screen and a quarter of the height has gone since the hook began to look.",
    },
  ],
  signature: "useKeyboardInset(options?: UseKeyboardInsetOptions): KeyboardInset",
  parameters: { "options.enabled": options.enabled },
  returns: {
    type: "{ ref: RefCallback<HTMLElement>; open: boolean; inset: () => number }",
    description:
      "ref goes on the element that gets --glowyx-keyboard-inset, in px. open says whether the keyboard is open, for things that should go meanwhile. inset() gives the same number to a script, such as one that scrolls to the last message. On a server, and in a browser without visualViewport, it is closed and 0.",
  },
  accessibility:
    "The field somebody types in stays in view instead of behind the keyboard (WCAG 2.4.11). Hide only what people can do without while they type: with the keyboard closed it is back.",
  motion:
    "The hook moves nothing and starts no animation. It writes at most once a frame, and only a change of `open` renders. Put no transition on the property that uses the variable, or the bar trails behind the keyboard.",
} as const satisfies Item;
