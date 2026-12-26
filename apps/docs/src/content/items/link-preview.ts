import type {
  LinkPreviewLabels,
  LinkPreviewOwnProps,
  LinkPreviewSkeletonOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const layout: PropRow = {
  type: '"card" | "row" | "inline"',
  default: '"row"',
  description:
    "card has the picture above the text, row has a small one at the end, and inline is an icon and the title within a sentence.",
};
const size: PropRow = {
  type: '"sm" | "md" | "lg"',
  default: '"md"',
  description:
    "The size of the text, the room around it and the picture of a row. inline takes the size of the sentence.",
};
const surface: PropRow = {
  type: '"outline" | "muted"',
  default: '"outline"',
  description: "A line around it, or a quiet ground. Not for inline.",
};
const lines: PropRow = {
  type: "number",
  default: "2",
  description:
    "How many lines the text gets below the title. A title that takes two leaves the text one fewer, so that all are of one height. 0 leaves the text out.",
};

const preview: PropDocs<LinkPreviewOwnProps> = {
  href: {
    type: "string",
    description:
      "Where it leads. Only http, https, mailto and an address in your own site become a link. Required.",
  },
  title: { type: "string", default: "the address", description: "The title of the page." },
  description: { type: "string", description: "What the page says about itself." },
  image: {
    type: "string | ReactElement",
    description:
      "The address of a picture, or an element that fills the box. A picture that can't be loaded takes its box with it; an element sees to that itself.",
  },
  imageAlt: {
    type: "string",
    default: '""',
    description: "What the picture shows, where that says more than the title.",
  },
  site: {
    type: "string",
    description: "What the site calls itself. Its real address always stands beside it.",
  },
  icon: {
    type: "string | ReactElement",
    default: "the first letter of the site's address",
    description: "The address of the site's small icon, or an element such as an icon of yours.",
  },
  layout,
  size,
  surface,
  lines,
  status: {
    type: '"ready" | "loading" | "error"',
    default: '"ready"',
    description:
      "loading holds the room with grey bars. error shows the plain address, which is still a link.",
  },
  onRemove: {
    type: "() => void",
    description:
      "Adds a button that removes it, for a message that somebody is writing. Taking it away is up to you. Not for inline.",
  },
  newTab: {
    type: "boolean",
    default: "false",
    description: "Opens the link in a new tab, and says so to screen readers.",
  },
  linkRender: {
    type: "ReactElement",
    description: "Your router's link, in place of a plain one.",
  },
  labels: {
    type: "Partial<LinkPreviewLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
};

const skeleton: PropDocs<LinkPreviewSkeletonOwnProps> = {
  layout,
  size,
  surface,
  lines,
  image: {
    type: "boolean",
    default: "true",
    description: "Whether it keeps room for a picture.",
  },
};

const labels: PropDocs<LinkPreviewLabels> = {
  remove: {
    type: "(title: string) => string",
    default: '"Remove preview of Tide tables for March"',
    description: "The name of the button that removes it.",
  },
  newTab: {
    type: "string",
    default: '"opens in a new tab"',
    description: "What screen readers add to a link that opens a new tab.",
  },
};

export default {
  kind: "component",
  id: "link-preview",
  title: "Link Preview",
  category: "data-display",
  description: "Shows what a web address leads to: site, title, a line of text and a picture.",
  keywords: [
    "link preview",
    "link card",
    "url preview",
    "unfurl",
    "rich link",
    "bookmark card",
    "open graph",
    "embed",
    "website preview",
    "mention",
  ],
  imports: ["LinkPreview"],
  usage: `export function Tides() {
  return (
    <LinkPreview
      href="https://harbour.example/tides"
      title="Tide tables for March"
      description="High and low water at the north quay for every day of the month."
      site="Harbour Office"
    />
  );
}`,
  examples: [
    "link-preview-basic",
    "link-preview-cards",
    "link-preview-inline",
    "link-preview-writing",
  ],
  exampleTitles: {
    "link-preview-basic": "Under a message",
    "link-preview-cards": "Saved articles",
    "link-preview-inline": "Within a sentence",
    "link-preview-writing": "While somebody writes",
  },
  notes: [
    {
      id: "data",
      title: "Where the data comes from",
      text: "A browser can't read the pages of other sites, so your server does, and keeps what it found. People choose the address, so it must not lead into your own network: check it, and check it again each time the page sends the server on. Set a limit for the time and for the length. A name can change its address between the check and the call, so run this where it can't reach your other machines. Read `og:title`, `og:description`, `og:site_name` and `og:image` from the result with an HTML parser.",
      code: `import { lookup } from "node:dns/promises";
import { BlockList } from "node:net";

// All that isn't the open internet: this machine, your network, and what leads there.
const inside = new BlockList();
for (const net of [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16", "172.16.0.0/12",
  "192.0.0.0/24", "192.168.0.0/16", "198.18.0.0/15", "224.0.0.0/3",
  "::/3", "2001::/32", "2002::/16", "4000::/2", "8000::/1",
]) {
  const [address = "", bits] = net.split("/");
  inside.addSubnet(address, Number(bits), net.includes(":") ? "ipv6" : "ipv4");
}

export async function readPage(href: string, hops = 3): Promise<string> {
  const url = new URL(href);
  if (!/^https?:$/.test(url.protocol) || url.port) throw new Error("Not a web page");
  const found = await lookup(url.hostname.replace(/^\\[|\\]$/g, ""), { all: true });
  if (found.some((at) => inside.check(at.address, at.family === 6 ? "ipv6" : "ipv4"))) {
    throw new Error("Not on the open internet");
  }

  const answer = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) });
  const next = answer.headers.get("location");
  if (next && answer.status < 400) {
    if (hops === 0) throw new Error("Sent on too often");
    return readPage(new URL(next, url).href, hops - 1);
  }
  const type = answer.headers.get("content-type") ?? "";
  if (!answer.ok || !answer.body || !type.startsWith("text/html")) throw new Error("No page");

  let html = "";
  for await (const part of answer.body.pipeThrough(new TextDecoderStream())) {
    html += part;
    if (html.length > 200_000) break;
  }
  return html;
}`,
    },
    {
      id: "trust",
      title: "What a stranger's page can say",
      text: "A page chooses its own title, name and picture, and any of them can lie. So the real address of the site always stands in the preview, whole and never cut, and in its `xn--` form where it has letters that can pass for others. An address that would run a script stays text. Pictures are asked for without saying which page they are on, but the other site still sees who asks: to avoid that, keep a copy of the picture on your server.",
    },
    {
      id: "room",
      title: "Nothing jumps",
      text: "A `row` is as high while it loads as when it is there, with a picture and without, so a chat stays where it is. A `card` closes up when it turns out to have no picture. For a preview whose address isn't known yet, there is `LinkPreviewSkeleton`.",
    },
    {
      id: "removing",
      title: "After it is removed",
      text: "The button goes away with the preview, and the focus with it. Put the focus back into the text field in `onRemove`.",
      code: "<LinkPreview\n  href={href}\n  onRemove={() => {\n    setHidden(href);\n    field.current?.focus();\n  }}\n/>",
    },
    {
      id: "short-address",
      title: "The address alone",
      text: "`shortAddress` gives an address in the few letters that people read. It works on a server too.",
      code: 'shortAddress("https://www.harbour.example/tides/?from=mail"); // "harbour.example/tides"',
    },
  ],
  props: [
    { component: "LinkPreview", rows: preview, inherits: renderNote("div") },
    { component: "LinkPreviewSkeleton", rows: skeleton, inherits: renderNote("div") },
    { component: "LinkPreviewLabels", rows: labels },
  ],
  variants: {
    axes: {
      layout: ["card", "row", "inline"],
      size: ["sm", "md", "lg"],
      surface: ["outline", "muted"],
      image: ["with", "without"],
      status: ["ready", "loading", "error"],
    },
    except: [
      {
        when: { layout: ["inline"], size: ["sm", "lg"] },
        why: "inline takes the size of the sentence it is in.",
      },
      {
        when: { layout: ["inline"], surface: ["muted"] },
        why: "inline has one ground of its own.",
      },
      { when: { layout: ["inline"], image: ["with"] }, why: "inline has no picture." },
      {
        when: { status: ["loading", "error"], image: ["with"] },
        why: "Until it is there nobody knows whether it has a picture, and a plain address has none.",
      },
      {
        when: { status: ["error"], layout: ["card"] },
        why: "The plain address looks the same in a card and in a row.",
      },
      {
        when: { status: ["error"], surface: ["muted"] },
        why: "The plain address stands on no ground.",
      },
    ],
  },
  variables: [
    {
      name: "--glowyx-link-preview-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corners of a card and of a row.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes to the link, and then to the button that removes it." },
    { keys: "Enter", action: "Opens the link, or presses the button." },
  ],
  accessibility:
    "The whole preview is one link, named by its title and the real address of its site: “Tide tables for March, harbour.example”. The button that removes it stands beside the link and not in it, and is named by what it removes. The picture and the icon are decoration, unless `imageAlt` says what the picture shows. Grey bars are hidden from screen readers, and nothing is announced while it loads.",
  motion:
    "The grey bars pulse while it loads, and stand still with reduced motion. Under the pointer the line around it gets a soft light.",
} as const satisfies Item;
