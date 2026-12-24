import type { ToggleOwnProps } from "glowyx-ui";
import type { PropDocs } from "../types.ts";

/** What the pages of Toggle and Toggle Group say in the same words. */

export const toggleOwnProps: PropDocs<ToggleOwnProps> = {
  variant: {
    type: '"default" | "outline"',
    default: '"default"',
    description: '"default" has no border until pressed; "outline" has an input-coloured border.',
  },
  size: {
    type: '"sm" | "md" | "default" | "lg" | "icon-sm" | "icon" | "icon-lg"',
    default: '"md"',
    description:
      'Height: 32, 40 or 44 px. The icon sizes are squares of the same heights, for a toggle with only an icon. "default" is another name for "md", for code written for shadcn/ui.',
  },
};

/** For Toggle and Toggle Group. */
export const pressedColourNote = {
  id: "pressed-colour",
  title: "The colour of a pressed toggle",
  text: "A pressed toggle takes its border and its fill from `--primary`. A light brand colour, such as yellow, hardly shows on a light page: use a darker `--primary` there, or add `data-pressed:border-foreground` to the toggles. A pressed fill of your own needs the same colour under the pointer and while it is held down: `data-pressed:bg-green-700 data-pressed:hover:bg-green-700 data-pressed:active:bg-green-700`.",
};
