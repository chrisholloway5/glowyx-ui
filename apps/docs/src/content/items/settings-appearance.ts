import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-appearance",
  category: "app-templates",
  family: "settings-you",
  title: "Appearance Settings",
  description:
    "Light or dark, colour, text size, room, contrast and movement, shown as you choose.",
  keywords: [
    "theme settings",
    "dark mode",
    "accent color",
    "font size",
    "density",
    "high contrast",
    "reduced motion",
    "date format",
  ],
  makeItYours: [
    {
      text: "Give each choice to the ThemeProvider around your app, and the page itself changes at once. `settingsOf` and `lookOf`, in the file with the small window, turn the choices into its settings and back. Read the look from `useTheme` as well: then the section follows a button for light and dark elsewhere on the page, and another tab. Wait for `earlier` before you save: then two quick choices reach your server in their order.",
      code: '"use client";\n\nconst { mode, settings, setMode, setSettings } = useTheme();\n\n<SettingsAppearance\n  appearance={{ ...saved, ...lookOf(settings), mode: mode ?? saved.mode }}\n  onChange={async (next, { isEverywhere, change, earlier }) => {\n    setMode(next.mode);\n    setSettings(settingsOf(next));\n    await earlier;\n    return isEverywhere ? saveAppearance(change) : keepInBrowser(change);\n  }}\n/>',
    },
    {
      text: "Save the `change` and nothing else. It holds what was chosen here and what an earlier answer refused. The rest of the page may be older than what another device has saved meanwhile, and would undo it.",
      code: '// { brand: "teal" }\nawait db.appearance.update({ where: { userId }, data: change });',
    },
    {
      text: "Put ThemeScript into the head of your page. It sets the stored choice before anything is drawn, so nobody who chose dark sees a white flash.",
    },
    {
      text: "The choices need their files after your theme. Leave out a file, and take its choice out as well.",
      code: '@import "glowyx-ui/themes/preset-brand.css";\n@import "glowyx-ui/themes/preset-text.css";\n@import "glowyx-ui/themes/preset-density.css";\n@import "glowyx-ui/themes/preset-motion.css";\n@import "glowyx-ui/themes/mode-contrast.css";',
    },
    {
      text: "Give back `{ ok: false }` when your server didn't keep it. The page keeps the look, says so and offers to save again. Without `onChange` the section says that it is a sample.",
    },
    {
      text: "`isEverywhere` says whether the choices are kept in the account or in this browser. Pass `null` for somebody who isn't signed in.",
      code: "<SettingsAppearance isEverywhere={user ? user.keepsLook : null} />",
    },
    {
      text: "Give the language, the clock and the first day of the week to a DateSettingsProvider, and every date in your app follows.",
    },
    {
      text: "`brands={[]}` takes the colours out, for a company whose colour is set.",
    },
  ],
  accessibility:
    "The three looks, the colours, the sizes and the room are groups of one choice each, with a name for every colour. What the device asks for, more contrast or less movement, is on and says so, and can't be turned off here. A choice never moves the focus. The small window is one picture for a screen reader.",
  motion:
    "Nothing moves by itself. Less movement takes away what other parts of the page do, and nothing here asks for more than the device allows.",
} as const satisfies Item;
