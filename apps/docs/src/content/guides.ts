export interface GuideData {
  slug: string;
  /** The heading, the sidebar's link and the search result. */
  title: string;
  /** The page's title in a search engine, before " | Glowyx UI". */
  searchTitle: string;
  /** 70 to 155 characters. */
  description: string;
  /** What people type when this page would help them, the most wanted first. */
  keywords: readonly string[];
  /** No words yet. */
  soon?: true;
}

/** Every guide, in the order of the sidebar. The words are in guides/<slug>.tsx. */
export const guideList = [
  {
    slug: "getting-started",
    title: "Getting started",
    searchTitle: "Getting started: install or copy",
    description:
      "Install the glowyx-ui package or copy the components with the shadcn CLI, add the theme, and use them beside shadcn/ui.",
    keywords: [
      "install",
      "installation",
      "quick start",
      "setup",
      "npm",
      "cli",
      "shadcn",
      "components.json",
      "registry",
      "tailwind",
      "typescript",
    ],
  },
  {
    slug: "nextjs",
    title: "Next.js",
    searchTitle: "Set up in Next.js",
    description:
      "Set up Glowyx UI in a new or existing Next.js app, with server components and dark mode.",
    keywords: ["next", "app router", "server components", "rsc", "use client", "webpack"],
    soon: true,
  },
  {
    slug: "vite",
    title: "Vite",
    searchTitle: "Set up in Vite",
    description: "Set up Glowyx UI in a new or existing Vite app, with or without Tailwind CSS.",
    keywords: ["spa", "without tailwind", "alias"],
    soon: true,
  },
  {
    slug: "common-tasks",
    title: "Common tasks",
    searchTitle: "Common tasks in every component",
    description:
      "Stop what a component does, pass a value that loads later, style one part, set up Jest, and use a shadow root.",
    keywords: [
      "preventdefault",
      "cancel",
      "undefined value",
      "data-slot",
      "z-index",
      "scrollbar",
      "jest",
      "shadow dom",
    ],
    soon: true,
  },
  {
    slug: "theming",
    title: "Theming by hand",
    searchTitle: "Theming with CSS variables",
    description: "Change the colours, corners and fonts of every component with CSS variables.",
    keywords: [
      "colors",
      "tokens",
      "css variables",
      "brand",
      "radius",
      "font",
      "customize",
      "change the theme",
    ],
    soon: true,
  },
  {
    slug: "dark-mode",
    title: "Dark mode",
    searchTitle: "Dark mode without a flash",
    description: "Follow the system setting, remember a choice, and avoid a flash of light.",
    keywords: ["theme toggle", "light mode", "night mode", "next-themes", "color scheme", "flash"],
    soon: true,
  },
  {
    slug: "motion",
    title: "Motion",
    searchTitle: "Pausing effects and reduced motion",
    description:
      "What moves, what reduced motion changes, and one button that stops everything on a page.",
    keywords: ["reduced motion", "pause", "animation", "stop", "prefers-reduced-motion"],
    soon: true,
  },
  {
    slug: "accessibility",
    title: "Accessibility",
    searchTitle: "Accessibility: what we test",
    description: "What we test, what we don't, the gaps we know of, and how to report a problem.",
    keywords: ["a11y", "wcag", "screen reader", "keyboard", "contrast", "axe", "aria-label"],
    soon: true,
  },
  {
    slug: "right-to-left",
    title: "Right to left",
    searchTitle: "Right-to-left pages",
    description: "Use the components in Arabic, Hebrew and other right-to-left languages.",
    keywords: ["rtl", "arabic", "hebrew", "direction", "dir"],
    soon: true,
  },
  {
    slug: "content-security-policy",
    title: "Content Security Policy",
    searchTitle: "Content Security Policy: what to allow",
    description: "What a strict policy blocks, component by component, and the policy to send.",
    keywords: ["csp", "nonce", "unsafe-inline", "security headers"],
    soon: true,
  },
  {
    // /docs/icons/ is the page of all drawn icons.
    slug: "using-icons",
    title: "Using icons",
    searchTitle: "Using the icons in React",
    description:
      "Import one icon, set its size and its second tone, and mirror it in pages that read from right to left.",
    keywords: ["icon import", "icon size", "duotone", "mirror icons", "icon label"],
    soon: true,
  },
  {
    slug: "using-templates",
    title: "Using templates",
    searchTitle: "Using a template in your app",
    description:
      "Copy a template, put your own words and data in it, and keep it accessible while you do.",
    keywords: ["copy a template", "starter page", "change the text", "blocks"],
    soon: true,
  },
] as const satisfies readonly GuideData[];

export type GuideSlug = (typeof guideList)[number]["slug"];

export const guideHref = (slug: GuideSlug): `/docs/${GuideSlug}/` => `/docs/${slug}/`;
