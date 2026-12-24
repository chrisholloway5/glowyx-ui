import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-window-size",
  title: "useWindowSize",
  description: "The width and height of the window, at most once a frame.",
  category: "hooks",
  keywords: [
    "viewport size",
    "innerWidth",
    "innerHeight",
    "resize event",
    "window dimensions",
    "screen size",
    "canvas",
  ],
  imports: ["useWindowSize"],
  usage: `export function Room() {
  const size = useWindowSize();
  if (!size) return null;

  const tiles = Math.floor(size.width / 64) * Math.floor(size.height / 64);
  return <p>There is room for {tiles} tiles.</p>;
}`,
  clientUsage: true,
  examples: ["use-window-size-basic", "use-window-size-canvas"],
  exampleTitles: {
    "use-window-size-basic": "The numbers",
    "use-window-size-canvas": "A drawing that fills the window",
  },
  notes: [
    {
      id: "not-for-layout",
      title: "Not for a layout",
      text: "On a phone the height changes while people scroll, because the browser's bars come and go. A layout made of these numbers trembles, and a server can't know them. CSS does it better: `100dvh` is the height as it is now, `100svh` the height with all bars showing, and a media query is right from the first paint. This hook is for a canvas, a game or a sum that needs the numbers.",
      code: '<main className="min-h-dvh">…</main>',
    },
    {
      id: "wide-enough",
      title: "To ask whether it is wide enough",
      text: "This hook renders for every pixel. Where only a border counts, `matchMedia` tells you when it is crossed, and Tailwind's `md:` needs no script at all. For the room that an element has, use a container query or a `ResizeObserver`.",
    },
    {
      id: "server",
      title: "On a server",
      text: "The answer is `undefined` on a server and while its page wakes up, so the two never disagree. Draw something of the same size until the numbers are there. A component that mounts later has them in its first render.",
    },
    {
      id: "what-counts",
      title: "What counts as the window",
      text: "The numbers include the scrollbars, as in media queries, so an element as wide as `width` can be wider than the page. Inside a frame they are the frame's. Zooming with the keyboard changes them, since a zoomed window holds fewer CSS pixels.",
    },
  ],
  signature: "useWindowSize(): { width: number; height: number } | undefined",
  parameters: {},
  returns: {
    type: "{ width: number; height: number } | undefined",
    description:
      "The size in CSS pixels, or undefined on a server and while its page wakes up. It is the same object until a number changes, so it can stand in a dependency list.",
  },
  accessibility:
    "Don't take controls away because the window is small. A desktop at 400% zoom is a small window too, and people there need everything.",
  motion:
    "All components share one listener. Sizes that come faster than the screen draws are read once a frame.",
} as const satisfies Item;
