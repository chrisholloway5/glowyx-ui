import type { SkipLinkItem, SkipLinkOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const skipLinkOwnProps: PropDocs<SkipLinkOwnProps> = {
  href: {
    type: "string",
    default: '"#main"',
    description: "# and the id of the part of the page to jump to.",
  },
  children: {
    type: "ReactNode",
    default: '"Skip to content"',
    description: "The link's words.",
  },
  links: {
    type: "readonly SkipLinkItem[]",
    description:
      "Several links instead of one. They stand side by side, and href and children aren't used. ref, className and the other props then go to the nav element around them.",
  },
  label: {
    type: "string",
    default: '"Skip links"',
    description: "Accessible name of the navigation landmark around several links.",
  },
};

const skipLinkItemProps: PropDocs<SkipLinkItem> = {
  href: { type: "string", description: "# and the id of the part of the page to jump to." },
  label: { type: "string", description: 'The link\'s words, such as "Skip to search".' },
};

export default {
  kind: "component",
  id: "skip-link",
  title: "Skip Link",
  description: "Lets keyboard users jump past the navigation, straight to the page's content.",
  category: "navigation",
  keywords: ["skip to content", "skip navigation", "bypass blocks", "jump link", "accessibility"],
  imports: ["SkipLink"],
  usage:
    'export function Page() {\n  return (\n    <>\n      <SkipLink />\n      <header>\n        <a href="/prices">Prices</a>\n      </header>\n      <main id="main">\n        <h1>Garden guides</h1>\n      </main>\n    </>\n  );\n}',
  examples: ["skip-link-basic", "skip-link-several", "skip-link-sticky-header"],
  notes: [
    {
      id: "placement",
      title: "Where it goes",
      text: "Put it first in the body, before the header, so that it is the first thing Tab reaches. In Next.js that is the root layout. The part it leads to needs an `id` and nothing else: leave out `tabIndex`, which Skip Link adds for the jump and takes away again. A tabindex that stays makes every click on the page's text focus the whole part.",
    },
    {
      id: "sticky-header",
      title: "Under a sticky header",
      text: "The content stops at the top edge of the window, where a sticky header covers it. Tell the page how high the header is, and every jump to an anchor stops below it.",
      code: "html {\n  scroll-padding-top: 4rem;\n}",
      lang: "css",
    },
    {
      id: "routers",
      title: "With a router",
      text: "Once the page's script runs, Skip Link moves the page and the focus itself. The address stays as it is, so a router that keeps its page in the hash doesn't lose it. Before that it is a plain link to an anchor. A link to another page, such as `/help#main`, is left to the browser.",
    },
    {
      id: "corner",
      title: "Another corner",
      text: "It stands 0.5rem from the top and the start of the window. Move it with classes. An ancestor with a transform, a filter or layout containment takes the window's place, so keep it out of those.",
      code: '<SkipLink className="start-1/2 top-4 -translate-x-1/2 rtl:translate-x-1/2" />',
    },
  ],
  props: [
    {
      component: "SkipLink",
      rows: skipLinkOwnProps,
      inherits: {
        text: "Also takes any attribute of a link. More on render in",
        label: "Base UI's useRender",
        href: "https://base-ui.com/react/utils/use-render",
      },
    },
    { component: "SkipLinkItem", rows: skipLinkItemProps },
  ],
  variants: { axes: { links: ["one", "several"] } },
  keyboard: [
    { keys: "Tab", action: "Shows the link. With several, moves to the next one." },
    {
      keys: "Enter",
      action:
        "Moves the page and the focus to the content. The next Tab goes to the first control in it.",
    },
  ],
  accessibility:
    'Meets WCAG 2.4.1, Bypass Blocks. It is a real link that screen readers and voice control find by its words, also while it is out of sight. Several links are a list in a navigation landmark named "Skip links" (set label to rename it). The focus moves with the page: what can\'t take it gets tabindex -1 while it holds it, without an outline around the whole content. A field or a link you skip to shows its focus as always. In development, a warning in the console names a link that leads to nothing.',
  motion: "None: it appears and goes at once.",
  variables: [
    {
      name: "--glowyx-skip-link-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
