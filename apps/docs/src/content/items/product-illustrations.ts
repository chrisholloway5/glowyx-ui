import type { Item } from "../item.ts";
import { directionNote, illustrationRows, pictureNote } from "../shared/illustrations.ts";

export default {
  kind: "component",
  id: "product-illustrations",
  title: "Product Illustrations",
  description: "Pictures that explain a feature: safety, teams, speed, reports and more.",
  category: "data-display",
  keywords: [
    "picture",
    "spot illustration",
    "feature",
    "onboarding",
    "security",
    "teamwork",
    "analytics",
    "upgrade",
  ],
  imports: ["SecurityIllustration"],
  usage:
    'export function SafeByDefault() {\n  return (\n    <div className="flex flex-col items-center gap-4 text-center">\n      <SecurityIllustration />\n      <h3 className="font-semibold">Only you decide who sees it</h3>\n    </div>\n  );\n}',
  examples: [
    "product-illustrations-basic",
    "product-illustrations-feature-row",
    "product-illustrations-first-steps",
    "product-illustrations-upgrade",
  ],
  notes: [
    {
      id: "which",
      title: "Which picture for what",
      text: "`SecurityIllustration` for safety and access rights, `TeamworkIllustration` for sharing, `SpeedIllustration` for short waits, `InsightsIllustration` for reports, `AutomationIllustration` for rules and workflows, `IntegrationsIllustration` for connections to other tools, `NotificationsIllustration` for alerts, `StorageIllustration` for files and archives, `GlobalIllustration` for countries and languages, `UpgradeIllustration` for a bigger plan or a new version.",
    },
    {
      id: "in-a-row",
      title: "In a row",
      text: "All ten stand on the same ground line and have the same weight. Give those beside each other one `size` and one `tone`, and align the columns at the top, so that the line runs through.",
    },
    {
      id: "instead-of",
      title: "Icon, picture or screenshot",
      text: "In a dense list an Icon Tile is enough. These are for features that get a heading and a sentence of their own. When people have to see how the thing looks, show a screenshot.",
    },
    {
      id: "colours",
      title: "Its colours",
      text: "They follow the theme and the mode, and `tone` changes the accent and the light. An accent of your own goes on the picture:",
      code: '<StorageIllustration className="[--glowyx-art-accent:var(--info)]" />',
    },
    {
      id: "figures",
      title: "No figures",
      text: "The curve in `InsightsIllustration` and the needle in `SpeedIllustration` are shapes and stand for no number. For real ones take a chart.",
    },
    directionNote,
  ],
  props: [{ component: "Every picture", rows: illustrationRows, inherits: pictureNote }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      tone: ["primary", "neutral", "warm"],
      picture: [
        "Security",
        "Teamwork",
        "Speed",
        "Insights",
        "Automation",
        "Integrations",
        "Notifications",
        "Storage",
        "Global",
        "Upgrade",
      ],
    },
  },
  accessibility:
    "Hidden from screen readers, because the heading beside it says the same. With label it is an image with that name. No picture has words, letters or numbers in it. In forced colours the lines and the accent have the text's colour, the surfaces that of the page, and the light goes.",
  motion:
    "Still unless you set animated. Then a few parts move once in just over half a second, by CSS alone. With reduced motion the finished picture is there at once.",
} as const satisfies Item;
