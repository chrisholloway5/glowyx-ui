import type { ThemeProviderProps, ThemeState } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const provider: PropDocs<ThemeProviderProps> = {
  defaultMode: {
    type: '"light" | "dark" | "system"',
    default: '"system"',
    description: "The mode until somebody chooses one. system follows the device.",
  },
  defaultSettings: {
    type: "ThemeSettings",
    description: "The theme, the density and the other settings until somebody chooses.",
  },
  allowed: {
    type: "{ theme?: string[]; brand?: string[]; … }",
    description:
      "The values that count when they come from the storage. List your themes; every other setting has all its values, unless you list some.",
  },
  storage: {
    type: '"local" | "cookie" | "none"',
    default: '"local"',
    description: "Where a choice is kept. A server can read a cookie. none keeps it for the visit.",
  },
  storageKey: {
    type: "string",
    default: '"theme"',
    description: 'The key of the mode. The settings are stored under this and "-settings".',
  },
  forcedMode: {
    type: '"light" | "dark"',
    description: "One mode whatever was chosen. setMode then does nothing.",
  },
  mode: {
    type: '"light" | "dark" | "system"',
    description: "The mode, when your app keeps it. Nothing is stored for it here then.",
  },
  onModeChange: {
    type: "(mode: ThemeMode) => void",
    description: "Called when setMode or reset asks for another mode.",
  },
  settings: {
    type: "ThemeSettings",
    description: "The settings, when your app keeps them. Nothing is stored for them here then.",
  },
  onSettingsChange: {
    type: "(settings: ThemeSettings) => void",
    description: "Called with all the settings when setSettings or reset asks for others.",
  },
  transition: {
    type: "boolean",
    default: "false",
    description:
      "Lets the page's own transitions run while the look changes. Without it everything changes in one frame.",
  },
  themeColor: {
    type: "boolean",
    default: "false",
    description:
      "Keeps a meta element named \"theme-color\" at the page's --background, so that a phone's bar matches.",
  },
  applyTo: {
    type: '"page" | "none"',
    default: '"page"',
    description:
      "none leaves the html element alone, for an app that is a part of somebody's page. Give what useTheme says to a ThemeScope.",
  },
  children: { type: "ReactNode", description: "Your app." },
};

const state: PropDocs<ThemeState> = {
  mode: {
    type: '"light" | "dark" | "system" | undefined',
    description:
      "What the person chose, or the default. undefined until hydration is over, unless you give the provider its mode.",
  },
  resolvedMode: {
    type: '"light" | "dark" | undefined',
    description: "The mode one sees: for system, what the device asks for.",
  },
  systemMode: {
    type: '"light" | "dark" | undefined',
    description: "What the device asks for.",
  },
  forcedMode: {
    type: '"light" | "dark" | undefined',
    description: "The mode this page holds. Switch your control off while there is one.",
  },
  settings: {
    type: "ThemeSettings",
    description: "The settings chosen, over the defaults. Until hydration is over, the defaults.",
  },
  setMode: { type: "(mode: ThemeMode) => void", description: "Changes the mode and stores it." },
  setSettings: {
    type: "(settings: ThemeSettings) => void",
    description:
      "Changes the settings it is given and leaves the rest. undefined takes one back to its default.",
  },
  reset: { type: "() => void", description: "Forgets every choice: the defaults count again." },
};

export default {
  kind: "component",
  id: "theme-provider",
  title: "Theme Provider",
  description:
    "Remembers a person's mode, theme and settings, and sets them before the first paint.",
  category: "layout",
  keywords: [
    "dark mode",
    "system theme",
    "useTheme",
    "color mode",
    "colour scheme",
    "no flash",
    "theme switcher",
    "prefers-color-scheme",
  ],
  imports: ["Button", "ThemeProvider", "useTheme"],
  usage:
    'export function App() {\n  return (\n    <ThemeProvider>\n      <ModeSwitch />\n    </ThemeProvider>\n  );\n}\n\nfunction ModeSwitch() {\n  const { resolvedMode, setMode } = useTheme();\n\n  return (\n    <Button\n      variant="outline"\n      aria-pressed={resolvedMode && resolvedMode === "dark"}\n      onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}\n    >\n      Dark mode\n    </Button>\n  );\n}',
  clientUsage: true,
  examples: [
    "theme-provider-basic",
    "theme-provider-presets",
    "theme-provider-settings",
    "theme-provider-forced",
  ],
  picture: { example: "theme-provider-presets" },
  exampleTitles: {
    "theme-provider-basic": "Light, dark or as the device",
    "theme-provider-presets": "A main colour, a grey and how dark the night is",
    "theme-provider-settings": "More to choose, and a way back",
    "theme-provider-forced": "A page that is always dark",
  },
  notes: [
    {
      id: "next",
      title: "In Next.js",
      text: "Two things belong in the root layout: `ThemeScript` in the head, which sets the stored look before the first paint, and `ThemeProvider` round the app. Give both the same options. `suppressHydrationWarning` stands on `html` because the script changes its class before React starts; it covers that one element only.",
      code: 'const theme = { allowed: { theme: ["ink", "forest"] } } satisfies ThemeScriptOptions;\n\nexport default function RootLayout({ children }: { children: ReactNode }) {\n  return (\n    <html lang="en" suppressHydrationWarning>\n      <head>\n        <ThemeScript {...theme} />\n      </head>\n      <body>\n        <ThemeProvider {...theme}>{children}</ThemeProvider>\n      </body>\n    </html>\n  );\n}',
    },
    {
      id: "vite",
      title: "In Vite, or any static page",
      text: "`themeScript` gives the same script as text. Let the build write it into the head of `index.html`, before everything else, and put `ThemeProvider` round the app in `main.tsx`.",
      code: 'import react from "@vitejs/plugin-react";\nimport { themeScript } from "glowyx-ui/theme-script";\nimport { defineConfig } from "vite";\nimport { theme } from "./src/theme-options.ts";\n\nexport default defineConfig({\n  plugins: [\n    react(),\n    {\n      name: "theme-script",\n      transformIndexHtml: () => [\n        { tag: "script", children: themeScript(theme), injectTo: "head-prepend" },\n      ],\n    },\n  ],\n});',
    },
    {
      id: "before-hydration",
      title: "Until the mode is known",
      text: "A server can't know the mode, so `mode`, `resolvedMode` and `systemMode` are undefined until hydration is over. The page itself has the right colours by then. Draw your control so that it fits either way: leave out `aria-pressed`, or mark no choice. To show one of two icons, let the class decide: `dark:hidden` on the one and `hidden dark:block` on the other. In Tailwind that needs the line with `@custom-variant dark` that Getting started shows, or `dark:` follows the device.",
    },
    {
      id: "settings",
      title: "Themes and other settings",
      text: "Besides the mode it remembers a theme, a main colour, corners, density and all else in `themeSettings`. Each choice is a class on `html`. Your themes have to be named in `allowed`; a stored name that isn't in the lists is ignored, so nobody can put a class into your page through the storage. Only what a person chose is stored, so a new default of yours reaches everybody else.",
      code: '<ThemeProvider\n  allowed={{ theme: ["ink", "forest"], density: ["compact", "normal"] }}\n  defaultSettings={{ theme: "forest" }}\n>\n  {children}\n</ThemeProvider>',
    },
    {
      id: "stylesheets",
      title: "The stylesheets of the settings",
      text: "What a class looks like stands in a file of `glowyx-ui/themes/`. Import the ones for the settings that you offer, after `theme.css`, or without Tailwind after `styles.css`. Without its file a setting gives its class and changes nothing; `wireframe` alone needs none.",
      code: '@import "glowyx-ui/theme.css";\n@import "glowyx-ui/themes/preset-brand.css";\n@import "glowyx-ui/themes/preset-gray.css";\n@import "glowyx-ui/themes/preset-radius.css"; /* corners */\n@import "glowyx-ui/themes/preset-density.css";\n@import "glowyx-ui/themes/preset-shadow.css"; /* depth */\n@import "glowyx-ui/themes/preset-field.css";\n@import "glowyx-ui/themes/preset-focus.css";\n@import "glowyx-ui/themes/preset-motion.css";\n@import "glowyx-ui/themes/preset-text.css";\n@import "glowyx-ui/themes/preset-night.css";\n@import "glowyx-ui/themes/mode-contrast.css";\n@import "glowyx-ui/themes/mode-signals.css";',
      lang: "css",
    },
    {
      id: "cookie",
      title: "Written by the server",
      text: 'With `storage="cookie"` a server can write the classes itself. The mode can be `"system"`, which only the device knows, so keep the script. Reading a cookie makes a page in Next.js dynamic: for a static one stay with the local storage and the script. A new app has `cacheComponents` in its `next.config.ts` and needs the line with `instant`; without that setting, leave it out.',
      code: 'const theme = { storage: "cookie" } satisfies ThemeScriptOptions;\n\n// For cacheComponents in next.config.ts.\nexport const instant = false;\n\nexport default async function RootLayout({ children }: { children: ReactNode }) {\n  const { mode, settings } = settingsFromCookie((await headers()).get("cookie"), theme);\n  const classes = themeClasses({ mode: mode === "system" ? undefined : mode, ...settings });\n  return (\n    <html lang="en" className={classes} suppressHydrationWarning>\n      <head>\n        <ThemeScript {...theme} />\n      </head>\n      <body>\n        <ThemeProvider {...theme}>{children}</ThemeProvider>\n      </body>\n    </html>\n  );\n}',
    },
    {
      id: "forced",
      title: "One page in one mode",
      text: "A second `ThemeProvider` inside the first holds its `forcedMode` for as long as it is there, and stores nothing. Put a `ThemeScope` into it: that is dark in the server's HTML already, so the page doesn't flash when it is the first one somebody opens.",
      code: '<ThemeProvider forcedMode="dark">\n  <ThemeScope mode="dark" className="min-h-dvh">\n    <Player />\n  </ThemeScope>\n</ThemeProvider>',
    },
    {
      id: "policy",
      title: "With a Content Security Policy",
      text: "Give `ThemeScript` your `nonce`. Without one, name the hash of the script: the same options always give the same text, so print it in your build and again after an update of the library.",
      code: 'const hash = createHash("sha256").update(themeScript(theme)).digest("base64");\nconst policy = ["script-src", "\'self\'", "\'sha256-" + hash + "\'"].join(" ");',
    },
    {
      id: "moving",
      title: "Coming from another package",
      text: "The mode is stored as a plain word under `theme`, as common theme packages do it, so your visitors keep their choice. You can also stay with your package: the components read only the classes `dark` and `light`, and it may set those.",
    },
  ],
  props: [
    { component: "ThemeProvider", rows: provider },
    { component: "useTheme()", rows: state },
  ],
  variants: null,
  accessibility:
    "It draws nothing. Until a person chooses, the page follows the device. `color-scheme` goes with the mode, so scrollbars, date pickers and autofill match. The change isn't read out: the control that makes it has to say its state, by `aria-pressed` or a marked choice, and keep its name.",
  motion:
    "All colours change in one frame, or each part would fade at a pace of its own. `transition` leaves the page's transitions on.",
} as const satisfies Item;
