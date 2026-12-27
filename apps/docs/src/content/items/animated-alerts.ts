import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-alerts",
  title: "Animated Alerts",
  description: "Info, warning, success, error and other signs that something matters.",
  category: "icons",
  keywords: [
    "status icon",
    "notification",
    "exclamation mark",
    "tick",
    "cross",
    "help",
    "forbidden",
    "emergency",
  ],
  imports: ["AnimatedCircleCheckIcon"],
  usage:
    'export function Saved() {\n  return (\n    <p role="status" className="flex items-center gap-2">\n      <AnimatedCircleCheckIcon trigger="view" className="text-success" />\n      Your changes are saved\n    </p>\n  );\n}',
  examples: [
    "animated-alerts-basic",
    "animated-alerts-message",
    "animated-alerts-again",
    "animated-alerts-checks",
  ],
  exampleTitles: {
    "animated-alerts-message": "As a message appears",
    "animated-alerts-again": "When it goes wrong again",
    "animated-alerts-checks": "In a list of findings",
  },
  notes: [
    {
      id: "which",
      title: "The eight icons",
      text: "`AnimatedInfoIcon`, `AnimatedWarningIcon`, `AnimatedCircleCheckIcon`, `AnimatedCircleXIcon`, `AnimatedQuestionIcon`, `AnimatedBanIcon`, `AnimatedFlameIcon` and `AnimatedSirenIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "appears",
      title: "In a message that appears",
      text: 'With `trigger="view"` the icon plays once when the message comes on screen, and never again by itself. When the same message comes a second time, nothing on the page changes and people think that nothing happened: give `playKey` the number of tries, and the sign moves once more.',
      code: '<AnimatedWarningIcon trigger="view" playKey={tries} />',
    },
    {
      id: "status",
      title: "For a task that is under way",
      text: "These come back to the drawing they began with. For a ring that turns while something runs and then closes round a tick, take `TaskStatusIcon`. Its ring and its marks are the same as here, so both can stand in one list.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: ["info", "warning", "circle-check", "circle-x", "question", "ban", "flame", "siren"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
  },
  accessibility:
    "Hidden from screen readers, so say in words what has happened. The signs differ in shape, and nobody has to tell them apart by their colour, which is that of the text around them. A sign that goes on shaking keeps people from reading, so leave `repeat` alone.",
  motion:
    "The point drops, the triangle shakes once, ring and tick draw themselves, the rays of the siren go out one after the other. It takes 0.35 to 0.9 seconds, by the browser's own animations, and ends at the drawing it began with. With reduced motion the icon stands still.",
} as const satisfies Item;
