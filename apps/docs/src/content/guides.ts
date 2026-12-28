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
  },
  {
    slug: "vite",
    title: "Vite",
    searchTitle: "Set up in Vite",
    description: "Set up Glowyx UI in a new or existing Vite app, with or without Tailwind CSS.",
    keywords: ["spa", "without tailwind", "alias"],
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
      "vitest",
      "shadow dom",
    ],
  },
  {
    slug: "forms",
    title: "Forms",
    searchTitle: "Forms with React Hook Form and Zod",
    description:
      "Check a form with Zod, alone or with React Hook Form, and send it to a server action or with fetch.",
    keywords: [
      "zod",
      "react hook form",
      "form validation",
      "server action",
      "send a form",
      "tanstack form",
      "fetch",
    ],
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
  },
  {
    slug: "dark-mode",
    title: "Dark mode",
    searchTitle: "Dark mode without a flash",
    description: "Follow the system setting, remember a choice, and avoid a flash of light.",
    keywords: ["theme toggle", "light mode", "night mode", "next-themes", "color scheme", "flash"],
  },
  {
    slug: "motion",
    title: "Motion",
    searchTitle: "Pausing effects and reduced motion",
    description:
      "What moves, what reduced motion changes, and one button that stops everything on a page.",
    keywords: ["reduced motion", "pause", "animation", "stop", "prefers-reduced-motion"],
  },
  {
    slug: "accessibility",
    title: "Accessibility",
    searchTitle: "Accessibility: what we test",
    description: "What we test, what we don't, the gaps we know of, and how to report a problem.",
    keywords: ["a11y", "wcag", "screen reader", "keyboard", "contrast", "axe", "aria-label"],
  },
  {
    slug: "other-languages",
    title: "Other languages",
    searchTitle: "Using the components in other languages",
    description:
      "Give the components your words, keep them in one file, and write dates, numbers and prices in the language of the page.",
    keywords: [
      "i18n",
      "translate",
      "translation",
      "language",
      "locale",
      "internationalization",
      "localization",
      "l10n",
      "labels",
      "german",
      "french",
      "spanish",
      "plural",
    ],
  },
  {
    slug: "right-to-left",
    title: "Right to left",
    searchTitle: "Right-to-left pages",
    description: "Use the components in Arabic, Hebrew and other right-to-left languages.",
    keywords: ["rtl", "arabic", "hebrew", "direction", "dir"],
  },
  {
    slug: "content-security-policy",
    title: "Content Security Policy",
    searchTitle: "Content Security Policy: what to allow",
    description: "What a strict policy blocks, component by component, and the policy to send.",
    keywords: ["csp", "nonce", "unsafe-inline", "security headers"],
  },
  {
    // /docs/icons/ is the page of all drawn icons.
    slug: "using-icons",
    title: "Using icons",
    searchTitle: "Using the icons in React",
    description:
      "Import one icon, set its size and its second tone, and mirror it in pages that read from right to left.",
    keywords: ["icon import", "icon size", "duotone", "mirror icons", "icon label"],
  },
  {
    slug: "using-templates",
    title: "Using sections",
    searchTitle: "Using a section in your app",
    description:
      "Copy a section, put your own words and data in it, and keep it accessible while you do.",
    keywords: ["copy a section", "starter page", "change the text", "blocks", "using templates"],
  },
  {
    slug: "figma-kit",
    title: "Figma kit",
    searchTitle: "Figma kit: components, icons and variables",
    description:
      "Put the components, icons and colours of the library into a Figma file, with the same names as in the code.",
    keywords: ["figma", "design file", "ui kit", "figma plugin", "figma variables", "designer"],
  },
  {
    slug: "pricing",
    title: "Licence and prices",
    searchTitle: "Licence and prices",
    description:
      "Glowyx UI is free for non-commercial use. What counts as commercial, what a licence for it costs, and what you get.",
    keywords: [
      "license",
      "pricing",
      "price",
      "buy",
      "commercial use",
      "cost",
      "free",
      "terms",
      "client work",
    ],
  },
  {
    slug: "terms",
    title: "Terms of sale",
    searchTitle: "Terms of sale",
    description:
      "Who sells the licence for commercial use of Glowyx UI, what you buy, what we promise, and which law applies.",
    keywords: ["terms", "terms and conditions", "legal", "company", "contact", "liability", "law"],
  },
  {
    slug: "refunds",
    title: "Refunds",
    searchTitle: "Refunds: your money back within 14 days",
    description:
      "You can have your money back within 14 days of buying a licence, for any reason. How to ask for it, and what happens then.",
    keywords: ["refund", "money back", "cancel", "return", "withdrawal", "order"],
  },
  {
    slug: "privacy",
    title: "Privacy",
    searchTitle: "Privacy: what this website keeps",
    description:
      "This website sets no cookies and counts no visitors. What is kept when you visit it or buy a licence, and your rights.",
    keywords: ["privacy policy", "cookies", "gdpr", "data protection", "personal data", "tracking"],
  },
] as const satisfies readonly GuideData[];

export type GuideSlug = (typeof guideList)[number]["slug"];

export const guideHref = (slug: GuideSlug): `/docs/${GuideSlug}/` => `/docs/${slug}/`;
