import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-health",
  title: "Animated Health Icons",
  description: "Heartbeat, medicine, sport and food for clinics and fitness.",
  category: "icons",
  keywords: [
    "health",
    "medical",
    "heartbeat",
    "doctor",
    "clinic",
    "pharmacy",
    "dentist",
    "vet",
    "fitness",
    "gym",
    "running",
    "nutrition",
  ],
  imports: ["AnimatedStethoscopeIcon", "Button"],
  usage:
    'export function BookAVisit() {\n  return (\n    <Button nativeButton={false} render={<a href="/appointments" />}>\n      <AnimatedStethoscopeIcon />\n      Book a visit\n    </Button>\n  );\n}',
  examples: [
    "animated-health-basic",
    "animated-health-clinic",
    "animated-health-goals",
    "animated-health-button",
  ],
  exampleTitles: {
    "animated-health-clinic": "What a practice offers",
    "animated-health-goals": "When a goal is ticked off",
    "animated-health-button": "In buttons",
  },
  notes: [
    {
      id: "which",
      title: "The twelve icons",
      text: "`AnimatedHeartPulseIcon`, `AnimatedStethoscopeIcon`, `AnimatedPillIcon`, `AnimatedSyringeIcon`, `AnimatedToothIcon`, `AnimatedBandageIcon`, `AnimatedDumbbellIcon`, `AnimatedRunningIcon`, `AnimatedAppleIcon`, `AnimatedDropletIcon`, `AnimatedLeafIcon` and `AnimatedPawIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "no-cross",
      title: "No red cross",
      text: "The red cross is a protected sign that only a few organisations may use, so there is none here. For first aid take the bandage, for a practice the stethoscope.",
    },
    {
      id: "no-reading",
      title: "The heart isn't a reading",
      text: "It beats once when it plays and then rests. A heart that goes on beating beside a number looks as if it showed somebody's pulse, so leave `repeat` alone in an app for patients.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "heart-pulse",
        "stethoscope",
        "pill",
        "syringe",
        "tooth",
        "bandage",
        "dumbbell",
        "running",
        "apple",
        "droplet",
        "leaf",
        "paw",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: { icon: ["running"], look: ["duotone"] },
        why: "The runner is made of lines and has no closed shape to tint.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers, so put the word beside it. Give it a label only where it stands alone. The runner turns round in right-to-left text and runs on in reading direction.",
  motion:
    "Each moves once and comes back to rest: the pill opens, the plunger goes in, the weight goes up, the toes press down in turn. It takes 0.6 to 1 second, by the browser's own animations. With reduced motion it stands still.",
  size: {
    limit: 1_850,
    why: "It is twelve drawings with their movements. An app carries only those it imports.",
  },
} as const satisfies Item;
