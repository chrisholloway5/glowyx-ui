import type { BrowserFrameOwnProps, BrowserFrameScreenOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const frame: PropDocs<BrowserFrameOwnProps> = {
  bar: {
    type: '"address" | "tabs" | "title" | "none"',
    default: '"address"',
    description:
      "What the bar shows: an address, tabs, the title of a desktop app's window, or no bar at all. With tabs, an address stands in a second row.",
  },
  address: {
    type: "string",
    description:
      "The address, as text: nobody can type in it or follow it. When it is too long, its path is cut and never its host.",
  },
  tabs: {
    type: "readonly { title: string; icon?: ReactNode }[]",
    description:
      "The tabs, the first of which is the current one. Those without room are left out.",
  },
  title: { type: "string", description: 'The title of the window, for bar="title".' },
  controls: {
    type: '"dots" | "symbols" | "none"',
    default: '"dots"',
    description: "Three dots, three signs for small, large and close, or nothing.",
  },
  controlsSide: {
    type: '"start" | "end"',
    description: "Where they stand. Default the start for dots, and the end for symbols.",
  },
  finish: {
    type: '"surface" | "dark" | "outline"',
    default: '"surface"',
    description:
      "The page's own surface, a bar that is dark in both modes, or only lines, for a wireframe. The content keeps its own mode in all three.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height of the bar: 32, 40 or 48px. The window is as wide as its place; a class such as max-w-xl changes that.",
  },
  actions: {
    type: "ReactNode",
    description:
      "Something real at the end of the bar, such as a Button that opens the page. It can always be reached.",
  },
  glow: { type: "boolean", default: "false", description: "Lays the brand's light under it." },
  label: {
    type: "string",
    description:
      "What the picture shows, such as “The report page in a browser”. Without it the window is decoration, and screen readers pass it by.",
  },
  interactive: {
    type: "boolean",
    default: "false",
    description:
      "Whether people can press and reach what is in the window. Without it the content takes no pointer and no focus.",
  },
};

const screen: PropDocs<BrowserFrameScreenOwnProps> = {
  ratio: {
    type: "number",
    description:
      "Width divided by height of the part under the bar. Without it that is as tall as its content. Default 16 / 10 with pageSrc.",
  },
  screenWidth: {
    type: "number",
    description:
      "Lays the content out at this width in px, such as 1280, and makes it smaller or larger as a whole, so that a real page fits.",
  },
  pageSrc: {
    type: "string",
    description:
      "Another page of your site, shown in a frame. With screenWidth its media queries see that width. It loads when it comes near the view.",
  },
  pageTitle: {
    type: "string",
    description: "What that page is called, for the frame. Needed with interactive.",
  },
  scroll: {
    type: "boolean",
    default: "false",
    description:
      "Lets what is too tall be scrolled under the bar, instead of cutting it off. Give it a ratio or a maxHeight, and the BrowserFrame a label.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "The greatest height of the part under the bar, in px or as a length such as “20rem”.",
  },
};

export default {
  kind: "component",
  id: "browser-frame",
  title: "Browser Frame",
  description: "Puts a page of yours in a plain browser or app window, live or as a picture.",
  category: "media",
  keywords: ["mockup", "browser window", "app window", "screenshot", "address bar", "iframe"],
  imports: ["BrowserFrame", "BrowserFrameScreen"],
  usage:
    '<BrowserFrame address="app.example.com/reports" label="The report page in a browser">\n  <BrowserFrameScreen ratio={16 / 10}>\n    <img src="/reports.webp" alt="" className="size-full object-cover" />\n  </BrowserFrameScreen>\n</BrowserFrame>',
  examples: [
    "browser-frame-picture",
    "browser-frame-live",
    "browser-frame-app-window",
    "browser-frame-long-page",
    "browser-frame-with-phone",
    "browser-frame-widths",
  ],
  exampleTitles: {
    "browser-frame-picture": "A picture of a page",
    "browser-frame-live": "Live components, scaled into the window",
    "browser-frame-app-window": "The window of a desktop app",
    "browser-frame-long-page": "A page that scrolls",
    "browser-frame-with-phone": "Beside a Device Frame",
    "browser-frame-widths": "One page at three widths",
  },
  props: [
    { component: "BrowserFrame", rows: frame, inherits: renderNote("div") },
    { component: "BrowserFrameScreen", rows: screen, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      bar: ["address", "tabs", "title", "none"],
      controls: ["dots", "symbols", "none"],
      finish: ["surface", "dark", "outline"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { bar: ["none"], controls: ["dots", "symbols"] },
        why: "Without a bar there is no place for them.",
      },
      { when: { bar: ["none"], size: ["sm", "lg"] }, why: "The size is that of the bar." },
      { when: { bar: ["none"], finish: ["dark"] }, why: "Only the bar is dark." },
    ],
  },
  notes: [
    {
      id: "real-page",
      title: "A real page in the window",
      text: "With `screenWidth` the content is laid out at that width and then made smaller as a whole. CSS does it, so a server's page is right at once and the window needs no script to follow its place. Without a `ratio` the height is only known in the browser, and what is below may move then: give one. The content is a container, so `@3xl:grid-cols-3` asks for the width it is laid out at. Media queries still ask for the visitor's window.",
    },
    {
      id: "page-src",
      title: "How a page looks at another width",
      text: "Only a frame has a width of its own for media queries: that is `pageSrc`, best for pages of your own site. Many other sites refuse to be framed, and the window then stays empty. A page in a frame scrolls by itself once the window is `interactive`; `scroll` is for content of yours.",
    },
    {
      id: "honest",
      title: "An address that isn't one",
      text: "The bar is a drawing. An address that takes the focus, or a tab that can be pressed, fools people, so neither is possible. Something that works goes into `actions`. For examples there are hosts that nobody can own: `example.com` and every name that ends in `.example`.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Go to the actions, and to a window that scrolls." },
    { keys: "Arrow keys", action: "Scroll the window that has the focus, with scroll set." },
  ],
  accessibility:
    "Dots, tabs and address are decoration. By default the content is inert and the whole is one image with the name you give as label: say what it shows, not that it is a window. A window that scrolls, or is interactive, is a group with that name. Two windows that make one picture get one name, on an element around them. With interactive leave out screenWidth or choose a wide place, so that targets keep at least 24px.",
  motion: "Nothing moves by itself. A video in the window is yours to stop.",
  variables: [
    {
      name: "--glowyx-browser-frame-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the window.",
    },
    {
      name: "--glowyx-browser-frame-bar-height",
      default: "2.5rem",
      description: "The least height of the bar with the address.",
      part: "browser-frame-row",
    },
  ],
} as const satisfies Item;
