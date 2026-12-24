import type { ThemeRevealOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<ThemeRevealOptions> = {
  shape: {
    type: '"circle" | "wipe" | "fade"',
    default: '"circle"',
    description:
      "circle opens round the element the change came from, wipe runs from the top to the bottom, and fade stays in place.",
  },
  duration: {
    type: "number",
    default: "400",
    description:
      "Milliseconds it takes. Don't go above 400: the page is under a picture for that long. 0 makes the change at once.",
  },
};

export default {
  kind: "hook",
  id: "use-theme-reveal",
  title: "useThemeReveal",
  description: "Lets a new theme spread over the page from the button that chose it.",
  category: "hooks",
  keywords: [
    "dark mode",
    "theme toggle",
    "theme transition",
    "view transition",
    "circle reveal",
    "wipe",
  ],
  imports: ["Button", "ThemeIcon", "useThemeReveal"],
  usage: `export function ThemeButton() {
  const reveal = useThemeReveal();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Switch between light and dark"
      onClick={(event) =>
        reveal(() => document.documentElement.classList.toggle("dark"), event.currentTarget)
      }
    >
      <ThemeIcon />
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-theme-reveal-basic", "use-theme-reveal-shapes", "use-theme-reveal-wireframe"],
  exampleTitles: {
    "use-theme-reveal-basic": "From the button",
    "use-theme-reveal-shapes": "Circle, wipe and fade",
    "use-theme-reveal-wireframe": "Another change of the whole page",
  },
  notes: [
    {
      id: "any-change",
      title: "Any change of the whole page",
      text: "The hook knows nothing of themes. Give it the function that makes the change: a class on `html`, the setter of your theme package, or a state of your own. React's part of the change is drawn before the browser takes its picture. The function runs a moment after the press, in the browser's next frame, so read what it depends on inside it.",
      code: 'reveal(() => setTheme("dark"), event.currentTarget);',
    },
    {
      id: "from-a-menu",
      title: "From a menu",
      text: "The circle starts at the element you name, so in a menu that may be the item that was pressed or the button that opened it. Without one, and when the element isn't shown, it starts in the middle of the window.",
    },
    {
      id: "one-picture",
      title: "One picture of the page",
      text: "For the run, the page is one picture. Elements with a `view-transition-name` of their own don't move apart, and CSS transitions are off, so that no colour is still fading while the new page is shown. Afterwards your own page transitions work as before. A press during the run ends it and reaches what is under the pointer, so somebody who changes their mind needn't wait.",
    },
    {
      id: "without",
      title: "Where it changes at once",
      text: "In a browser without view transitions, in a hidden tab and with reduced motion, the change is simply made. The page works the same, so there is nothing to check for.",
    },
  ],
  signature:
    "useThemeReveal(options?: ThemeRevealOptions): (change: () => void, from?: Element | null) => void",
  parameters: {
    "options.shape": options.shape,
    "options.duration": options.duration,
  },
  returns: {
    type: "(change: () => void, from?: Element | null) => void",
    description:
      "Makes the change and lets it spread from the middle of the element. The function is the same in every render.",
  },
  accessibility:
    "Nothing is announced and no focus moves: the button that calls it carries the name and the state. With reduced motion the change is made at once, which is asked at each call.",
  motion:
    "The browser draws it from two pictures of the page, so nothing on the page moves or changes its size. It is quick at first and soft at the end.",
} as const satisfies Item;
