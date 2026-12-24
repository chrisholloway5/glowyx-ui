import type { ThemeScopeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ThemeScopeOwnProps> = {
  mode: {
    type: '"light" | "dark" | "inherit"',
    default: '"inherit"',
    description: "The mode of the part. inherit stays as it is around it, and follows it.",
  },
  theme: {
    type: "string",
    description: "The name of a theme of your own: forest gives the class theme-forest.",
  },
  popups: {
    type: '"inherit" | "page"',
    default: '"inherit"',
    description:
      "How a menu, a dialog or a tooltip opened inside looks: as the part, or as the page. In a scope inside another, the outer one's is the default.",
  },
  brand: { type: '"red" | "orange" | … | "rose"', description: "The main colour." },
  gray: {
    type: '"gray" | "slate" | "heather" | "sage" | "sand" | "clay"',
    description: "The tint of the quiet colours.",
  },
  corners: {
    type: '"square" | "sharp" | "small" | "medium" | "round" | "large" | "pill"',
    description: "How round the corners are.",
  },
  density: {
    type: '"compact" | "cozy" | "normal" | "touch"',
    description: "The heights and gaps.",
  },
  depth: {
    type: '"flat" | "line" | "quiet" | "soft" | "deep" | "hard"',
    description: "Shadows and lines.",
  },
  fields: {
    type: '"outline" | "filled" | "underline" | "plain"',
    description: "The look of what one types in.",
  },
  focus: {
    type: '"ring" | "double" | "block" | "inset" | "glow"',
    description: "What shows the focus.",
  },
  motion: {
    type: '"none" | "calm" | "normal" | "quick" | "springy"',
    description: "The pace of movement.",
  },
  text: {
    type: '"small" | "normal" | "large" | "largest"',
    description: "The size of all letters.",
  },
  night: { type: '"normal" | "dim" | "black"', description: "How dark the dark mode is." },
  contrast: {
    type: '"system" | "more" | "normal"',
    description:
      "More contrast, or the normal one. system leaves it as it is around the part: as the device asks, unless a scope says more.",
  },
  signals: {
    type: "boolean",
    description:
      "Signal colours that people who mix up red and green can tell apart. false leaves it as it is around the part.",
  },
  wireframe: {
    type: "boolean",
    description:
      "Grey, square and flat. Nothing inside can leave it again, not even with wireframe={false}.",
  },
};

export default {
  kind: "component",
  id: "theme-scope",
  title: "Theme Scope",
  description: "Gives one part of a page its own theme, mode or density, popups included.",
  category: "layout",
  keywords: [
    "dark section",
    "nested theme",
    "local theme",
    "inverted section",
    "theme preview",
    "portal",
    "density",
  ],
  imports: ["Button", "ThemeScope"],
  usage:
    '<ThemeScope mode="dark" className="rounded-lg p-6">\n  <Button>Play</Button>\n</ThemeScope>',
  examples: [
    "theme-scope-basic",
    "theme-scope-dense",
    "theme-scope-side-by-side",
    "theme-scope-popups",
  ],
  exampleTitles: {
    "theme-scope-basic": "A dark player, its menu too",
    "theme-scope-dense": "A compact table in a normal page",
    "theme-scope-side-by-side": "One card in three looks",
    "theme-scope-popups": "A dialog that looks like the page",
  },
  notes: [
    {
      id: "files",
      title: "Import what you use",
      text: "`mode` and `wireframe` are in the theme that you have already. Every other setting is a file of its own in `glowyx-ui/themes/`; without it the prop only gives a class that nothing answers to. `theme` is for a theme of your own, which your CSS styles by its class.",
      lang: "css",
      code: '@import "glowyx-ui/theme.css";\n@import "glowyx-ui/themes/preset-density.css";\n@import "glowyx-ui/themes/preset-radius.css";\n\n.theme-forest {\n  --primary: oklch(0.5 0.13 155);\n}',
    },
    {
      id: "nesting",
      title: "One in another",
      text: 'What is left out goes on from outside: a compact table in a dark part is dark and compact. The default takes a part back: `density="normal"` in a compact one.',
    },
    {
      id: "background",
      title: "The background",
      text: "Where a setting changes the colours, the part gets `bg-background` and `text-foreground`, or light text would stand on a light page. Give it another surface with `className`, such as `bg-card`. With only a density or corners it paints nothing.",
    },
    {
      id: "own-colours",
      title: "Light parts and your own colours",
      text: 'If your own stylesheet sets the colours, as it does after shadcn\'s `init` too, a part with `mode="light"` in a dark page needs yours by name. Write `.dark .light` beside `:root`, or it stays dark. A dark part takes what stands in `.dark`.',
      lang: "css",
      code: ":root,\n.dark .light {\n  --primary: oklch(0.5 0.13 155);\n}\n\n.dark {\n  --primary: oklch(0.78 0.14 155);\n}",
    },
    {
      id: "own-portal",
      title: "A portal of your own",
      text: "What goes through a portal stands at the end of the page, outside the part. The popups of this library take the part's classes with them. For your own, put `useThemeScope()` on the outermost element. It is undefined where there is no scope.",
      code: "function Note({ children }: { children: ReactNode }) {\n  const classes = useThemeScope();\n  return createPortal(<div className={classes}>{children}</div>, document.body);\n}",
    },
    {
      id: "toasts",
      title: "Toasts",
      text: "Toasts look like the place where the `Toaster` stands, not like the part that calls `toast()`. Keep it in the root layout, outside a scope.",
    },
  ],
  props: [{ component: "ThemeScope", rows, inherits: renderNote("div") }],
  variants: null,
  accessibility:
    "A plain element without a role: pass `render={<section />}` and a name where it is one. Focus rings and what the browser draws, such as scrollbars, take the mode of the part. Forced colours win over every theme.",
} as const satisfies Item;
