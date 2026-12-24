import type { ThemeIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const themeIconProps: PropDocs<ThemeIconOwnProps> = {
  theme: {
    type: '"light" | "dark" | "system"',
    default: "follows the page around it",
    description:
      "The theme to show: a sun, a moon, or a screen with a half-filled circle. Left out, the icon follows the theme around it in CSS alone.",
  },
  shows: {
    type: '"current" | "next"',
    default: '"current"',
    description:
      "With next, it shows what a press will bring: the moon while it is light. The screen of system is the same either way.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "theme-icon",
  title: "Theme Icon",
  description: "A sun that turns into a moon with the theme, without a flash on loading.",
  category: "icons",
  keywords: ["dark mode", "sun", "moon", "theme toggle", "light mode", "system theme"],
  imports: ["Button", "ThemeIcon"],
  usage:
    'export function ThemeButton() {\n  return (\n    <Button\n      variant="ghost"\n      size="icon"\n      aria-label="Change the theme"\n      onClick={() => document.documentElement.classList.toggle("dark")}\n    >\n      <ThemeIcon />\n    </Button>\n  );\n}',
  clientUsage: true,
  picture: { example: "theme-icon-states" },
  examples: ["theme-icon-basic", "theme-icon-states", "theme-icon-menu"],
  exampleTitles: { "theme-icon-menu": "In a menu of themes" },
  notes: [
    {
      id: "follows",
      title: "It follows the page",
      text: "Without `theme`, the icon has no state to wait for. It reads the theme that is in force where it stands, from the token `--glow-dark` or the class `dark` around it, so a page from a server shows the right one before any script runs. Icons that ask a theme library first show the wrong one, or nothing, until it answers.",
    },
    {
      id: "system",
      title: "Showing the setting",
      text: "Pass `theme` to show what somebody has chosen rather than how the page looks, which is the only way to see `system`. A server doesn't know that choice, so read it once the page has mounted, and leave `theme` undefined until then: the icon follows the page meanwhile.",
      code: "<ThemeIcon theme={mounted ? choice : undefined} />",
    },
  ],
  props: [{ component: "ThemeIcon", rows: themeIconProps, inherits: svgNote }],
  // `shows` is no axis: what comes after light is the drawing of dark.
  variants: {
    axes: {
      theme: ["light", "dark", "system"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
  },
  accessibility:
    'Hidden from screen readers, so the button has to carry the name and the state: "Dark mode" with aria-pressed, or "Change the theme". It is made of lines in the text colour and stays visible in forced colours. The moon isn\'t turned round in right-to-left text.',
  motion:
    "The rays draw back while the disc grows and a crescent is cut out of it, in 300 ms, and the other way round. It is CSS alone, so nothing plays when the page opens. With reduced motion, or while an app switches its transitions off to change the theme, the icon changes at once.",
} as const satisfies Item;
