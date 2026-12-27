import type {
  ThemeChangeDetails,
  ThemeMenuLabels,
  ThemeMenuOwnProps,
  ThemeToggleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { alignRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const looks = {
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Shows the label beside the icon, in place of a tooltip.",
  },
  variant: {
    type: '"ghost" | "outline" | "secondary"',
    default: '"ghost"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description: "The corners of a square follow --radius.",
  },
  tooltipSide: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"top"',
    description: "The side the tooltip shows on. It moves to the other side if there is no room.",
  },
} satisfies Partial<PropDocs<ThemeToggleOwnProps>>;

const toggleProps: PropDocs<ThemeToggleOwnProps> = {
  value: {
    type: '"light" | "dark"',
    description:
      "The theme one sees. While it is undefined, the icon follows the page around it and no state is told.",
  },
  defaultValue: {
    type: '"light" | "dark"',
    description: "The theme at first, when the button keeps it itself.",
  },
  onValueChange: {
    type: '(value: "light" | "dark", details: ThemeChangeDetails) => void',
    description: "Called with the other theme when the button is pressed. Change the page here.",
  },
  label: {
    type: "string",
    default: '"Dark theme"',
    description:
      "The button's name and the words of its tooltip. It stays the same in both themes, since the state is told besides.",
  },
  ...looks,
};

const menuProps: PropDocs<ThemeMenuOwnProps> = {
  value: {
    type: '"light" | "dark" | "system"',
    description:
      "What was chosen. While it is undefined, the icon follows the page around it and nothing is marked.",
  },
  defaultValue: {
    type: '"light" | "dark" | "system"',
    description: "The choice at first, when the menu keeps it itself.",
  },
  onValueChange: {
    type: '(value: "light" | "dark" | "system", details: ThemeChangeDetails) => void',
    description: "Called when another theme is chosen. Change the page here.",
  },
  label: {
    type: "string",
    default: '"Theme"',
    description: "The button's name and the words of its tooltip. The menu has the same name.",
  },
  labels: {
    type: "Partial<ThemeMenuLabels>",
    description: "The words of the three choices, for another language.",
  },
  ...looks,
  open: {
    type: "boolean",
    description: "Whether the menu is open. Use it with onOpenChange.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the menu starts open.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the menu opens or closes.",
  },
  side: sideRow("the menu", "the button"),
  align: alignRow("the menu", "the button", '"end"'),
};

const labels: PropDocs<ThemeMenuLabels> = {
  light: { type: "string", default: '"Light"', description: "The light theme." },
  dark: { type: "string", default: '"Dark"', description: "The dark theme." },
  system: { type: "string", default: '"System"', description: "The theme of the device." },
};

const details: PropDocs<ThemeChangeDetails> = {
  trigger: {
    type: "HTMLElement | null",
    description: "The button, also when the theme was chosen in the menu.",
  },
  event: { type: "Event", description: "The press or the key it came from." },
  reason: { type: "string", description: "What led to the change, in Base UI's words." },
  cancel: {
    type: "() => void",
    description: "Leaves the theme as it is, where the button keeps it itself.",
  },
  isCanceled: { type: "boolean", description: "Whether cancel was called." },
};

export default {
  kind: "component",
  id: "theme-toggle",
  title: "Theme Toggle",
  description: "Switches between light, dark and the system's theme.",
  category: "forms",
  keywords: [
    "dark mode",
    "light mode",
    "theme switcher",
    "mode toggle",
    "color mode",
    "system theme",
    "sun",
    "moon",
  ],
  imports: ["ThemeProvider", "ThemeToggle", "useTheme"],
  usage:
    'export function App() {\n  return (\n    <ThemeProvider>\n      <SiteHeader />\n    </ThemeProvider>\n  );\n}\n\nfunction SiteHeader() {\n  const { resolvedMode, setMode } = useTheme();\n\n  return (\n    <header className="flex justify-end p-4">\n      <ThemeToggle value={resolvedMode} onValueChange={setMode} />\n    </header>\n  );\n}',
  clientUsage: true,
  examples: [
    "theme-toggle-basic",
    "theme-toggle-menu",
    "theme-toggle-words",
    "theme-toggle-reveal",
  ],
  picture: { example: "theme-toggle-words" },
  exampleTitles: {
    "theme-toggle-basic": "Light and dark",
    "theme-toggle-menu": "With the system's theme",
    "theme-toggle-words": "With a word, and in another language",
    "theme-toggle-reveal": "The new theme spreads from the button",
  },
  notes: [
    {
      id: "wire",
      title: "What changes the page",
      text: "The two buttons say what was asked for, and change nothing on the page by themselves. `ThemeProvider` does that, and remembers the choice. `ThemeToggle` takes the theme one sees, which is `resolvedMode`. `ThemeMenu` takes what was chosen, which is `mode` and may be the system's.",
      code: "const { mode, setMode } = useTheme();\n\nreturn <ThemeMenu value={mode} onValueChange={setMode} />;",
    },
    {
      id: "package",
      title: "With next-themes",
      text: "It works in the same way with a package you have already. Hand on its theme and its setter: `resolvedTheme` to `ThemeToggle`, `theme` to `ThemeMenu`.",
      code: 'import { useTheme } from "next-themes";\n\nexport function SiteHeader() {\n  const { resolvedTheme, setTheme } = useTheme();\n\n  return (\n    <ThemeToggle\n      value={resolvedTheme as "light" | "dark" | undefined}\n      onValueChange={(theme) => setTheme(theme)}\n    />\n  );\n}',
    },
    {
      id: "unknown",
      title: "Until the theme is known",
      text: "A server doesn't know what somebody has chosen, so `value` is undefined there. You needn't wait with the button until the page has mounted: its icon follows the class `dark` around it in CSS, so it is right from the first picture on, and the button keeps its place. Only the state is left out until the value comes. A press before that asks for the opposite of what the page shows.",
    },
    {
      id: "three",
      title: "Two themes or three",
      text: "With the system's theme as a third choice, take the menu. A button that goes round three themes is a riddle, because nobody knows what the next press brings. While System is chosen, the menu's button shows a screen, and not the sun or the moon that it happens to be.",
    },
    {
      id: "spread",
      title: "Let the new theme spread",
      text: "Wrap the change in `useThemeReveal` and give it `details.trigger`. That is the button for `ThemeMenu` too, since the entry that was pressed is gone by then. With reduced motion the page changes at once.",
      code: "const reveal = useThemeReveal();\nconst { mode, setMode } = useTheme();\n\nreturn (\n  <ThemeMenu\n    value={mode}\n    onValueChange={(theme, { trigger }) => reveal(() => setMode(theme), trigger)}\n  />\n);",
    },
  ],
  props: [
    {
      component: "ThemeToggle",
      rows: toggleProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
    {
      component: "ThemeMenu",
      rows: menuProps,
      inherits: {
        ...everyPropOf("button", "Base UI Button"),
        text: "Also takes disabled, className and any attribute for its button, but not render. More on the button in",
      },
    },
    { component: "ThemeMenuLabels", rows: labels },
    { component: "ThemeChangeDetails", rows: details },
  ],
  variants: {
    axes: {
      button: ["toggle", "menu"],
      theme: ["light", "dark", "system"],
      variant: ["ghost", "outline", "secondary"],
      size: ["sm", "md", "lg"],
      shape: ["circle", "square"],
      content: ["icon", "word"],
    },
    except: [
      {
        when: { button: ["toggle"], theme: ["system"] },
        why: "ThemeToggle knows two themes. For the system's there is ThemeMenu.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the button. Its tooltip shows at once." },
    {
      keys: "Enter or Space",
      action: "Asks for the other theme. On ThemeMenu it opens the menu, and in it chooses.",
    },
    { keys: "Arrow down or up", action: "Opens the menu, and goes through the three choices." },
    { keys: "A letter", action: "To the choice that begins with it." },
    { keys: "Escape", action: "Closes the menu and leaves the theme as it was." },
  ],
  accessibility:
    'ThemeToggle is a toggle button. Its name stays "Dark theme", and aria-pressed says whether it is on, so a screen reader never hears that "Light theme" is pressed. While the theme isn\'t known, aria-pressed is left out. ThemeMenu is a menu button with three choices of which one is marked. After a choice the menu closes and the focus is back on the button.',
  motion:
    "The sun turns into the moon in 300 ms. The menu and the tooltip fade in over 150 ms. With reduced motion everything changes at once.",
} as const satisfies Item;
