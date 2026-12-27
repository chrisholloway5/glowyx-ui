import type { LinkRouter, UseRouterLinksOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const router: PropDocs<LinkRouter> = {
  push: {
    type: "(to: string) => void",
    description:
      'Goes to an address of the app, such as "/about?tab=team#contact". It is all that the hook needs.',
  },
  prefetch: {
    type: "(to: string) => void",
    description:
      "Gets a page ready that somebody is about to open. Called once for each page, with its path and what follows the ?.",
  },
};

const options: PropDocs<UseRouterLinksOptions> = {
  base: {
    type: "string",
    description:
      'The path that the app stands under, such as "/shop". Links that lead out of it are the browser\'s, and the router gets its addresses without it.',
  },
  within: {
    type: "RefObject<Element | null>",
    description: "The element whose links go to the router. By default those of the whole page.",
  },
  skip: {
    type: "(to: string) => boolean",
    description:
      "true leaves an address to the browser, such as that of another app on the same host.",
  },
};

export default {
  kind: "hook",
  id: "use-router-links",
  title: "useRouterLinks",
  description: "Lets your router open the plain links of a page, whoever wrote them.",
  category: "hooks",
  keywords: [
    "client-side navigation",
    "next/link",
    "markdown links",
    "intercept links",
    "prefetch on hover",
    "single page app",
  ],
  imports: ["useRouterLinks"],
  usageImports: [{ from: "next/navigation", names: ["useRouter"] }],
  usage:
    "// Render it once, in the root layout.\nexport function RouterLinks() {\n  useRouterLinks(useRouter());\n  return null;\n}",
  clientUsage: true,
  examples: ["use-router-links-basic", "use-router-links-ready"],
  exampleTitles: {
    "use-router-links-basic": "Links that know of no router",
    "use-router-links-ready": "A page that is there before the click",
  },
  notes: [
    {
      id: "why",
      title: "Why plain links",
      text: "A text from Markdown, a section you copied and a component from a package write `<a href>`. A browser follows it by loading the whole app anew. With this hook the same link opens like one of your router, and it stays a link: it works before the script has loaded, a new tab opens with Ctrl or Cmd, and a server component needs nothing for it. Where you write a link yourself, your router's own does as well.",
    },
    {
      id: "with-your-router",
      title: "With another router",
      text: "Anything with a function that goes to an address will do.",
      code: "// React Router\nconst navigate = useNavigate();\nuseRouterLinks({ push: navigate });\n\n// TanStack Router\nconst router = useRouter();\nuseRouterLinks({\n  push: (to) => router.history.push(to),\n  prefetch: (to) => void router.preloadRoute({ to }),\n});",
    },
    {
      id: "left-to-the-browser",
      title: "What the browser keeps",
      text: 'Links to other sites, to another tab, with `download` or `rel="external"`, to a place on the same page, and those whose path ends like a file, such as `/prices.pdf`. A click that your own code has taken with `preventDefault` stays yours. `skip` leaves more to the browser.',
      code: 'useRouterLinks(router, { skip: (to) => to.startsWith("/admin") });',
    },
    {
      id: "under-a-path",
      title: "An app under a path",
      text: "Plain links carry the whole path, and most routers want it without. Pass the same path as `base`.",
      code: '// next.config.ts has basePath: "/shop".\nuseRouterLinks(useRouter(), { base: "/shop" }); // /shop/lamps is /lamps to the router',
    },
    {
      id: "ready",
      title: "Ready before the click",
      text: "If the router has `prefetch`, it is called when a mouse rests on a link or the focus comes to it, and at once when a finger touches it. Whoever only passes by fetches nothing. Where people have told their browser to save data, it waits for the press. Next.js fetches in advance only in a built app, not while you develop. Next.js 16.5 leaves the page empty if that breaks off just after the click, as it does on a weak connection. Hand over its `push` alone, and nothing is fetched ahead. That cost our templates 20 to 30 ms for each page on a fast connection, and up to half a second at 1.6 Mbit/s. `next/link` has the same fault: give it `prefetch={false}`.",
      code: "// Next.js 16.5\nconst { push } = useRouter();\nuseRouterLinks({ push });",
    },
    {
      id: "leave-guard",
      title: "With useLeaveGuard",
      text: "`useLeaveGuard` hears a click first. The link goes to the router once people have said that they want to leave.",
    },
  ],
  signature: "useRouterLinks(router: LinkRouter, options?: UseRouterLinksOptions): void",
  parameters: {
    "router.push": router.push,
    "router.prefetch": router.prefetch,
    "options.base": options.base,
    "options.within": options.within,
    "options.skip": options.skip,
  },
  returns: { type: "void", description: "Nothing: it listens while the component is there." },
  accessibility:
    "The links stay links, with their role, their keys and the browser's own menu. Enter on one is a click like any other. What an app has to do when its page changes stays its own: Next.js reads out the new title, and with other routers Route Announcer does that and moves the focus.",
} as const satisfies Item;
