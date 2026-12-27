import type { Item } from "../item.ts";
import { directionNote, illustrationRows, pictureNote } from "../shared/illustrations.ts";

export default {
  kind: "component",
  id: "error-illustrations",
  title: "Error Illustrations",
  description: "Pictures for pages not found, broken, offline, closed or forbidden.",
  category: "data-display",
  keywords: [
    "picture",
    "spot illustration",
    "error page",
    "404",
    "500",
    "offline",
    "maintenance",
    "access denied",
  ],
  imports: ["NotFoundIllustration"],
  usage:
    'export function NotFound() {\n  return (\n    <div className="flex flex-col items-center gap-4 text-center">\n      <NotFoundIllustration size="lg" />\n      <h1 className="font-semibold text-xl">404: this page isn\'t here</h1>\n      <a href="/">Go to the front page</a>\n    </div>\n  );\n}',
  examples: [
    "error-illustrations-basic",
    "error-illustrations-not-found-page",
    "error-illustrations-offline",
    "error-illustrations-payment-failed",
    "error-illustrations-maintenance",
  ],
  exampleTitles: {
    "error-illustrations-not-found-page": "Page not found",
    "error-illustrations-payment-failed": "In a checkout",
  },
  notes: [
    {
      id: "which",
      title: "Which picture when",
      text: "`NotFoundIllustration` for an address that leads nowhere, `ExpiredIllustration` for a link or an invitation that no longer works. `ServerErrorIllustration` when something broke on your side, `TimeoutIllustration` when the answer took too long, `TooManyRequestsIllustration` for a limit. `OfflineIllustration` for a missing connection. `ForbiddenIllustration` when somebody may not go in, `MaintenanceIllustration` while you are at work. `UnsupportedIllustration` for a browser or a file that you can't deal with, `PaymentFailedIllustration` for a payment.",
    },
    {
      id: "words",
      title: "What stands beside it",
      text: "Say what happened, what became of people's work, and what they can do now. A number such as 404 belongs into the heading, as text: no picture has one.",
    },
    {
      id: "without-styles",
      title: "When nothing else loads",
      text: "The pictures are inline shapes and need no file, no font and no request, so they show on a page that is offline. Without the library's styles they are drawn in plain greys, at their own size.",
    },
    {
      id: "colours",
      title: "Its colours",
      text: 'They are grey by default, unlike the other illustrations: `tone="primary"` brings your accent. One thing in each is out of place, and only that has the theme\'s warning colour. For another one set `--glowyx-art-warning`.',
      code: '<ForbiddenIllustration className="[--glowyx-art-warning:var(--destructive)]" />',
    },
    {
      id: "moving",
      title: "Moving parts",
      text: "With `animated` one or two parts come in after the rest, once, when the picture appears.",
    },
    directionNote,
  ],
  props: [
    {
      component: "Every picture",
      rows: {
        ...illustrationRows,
        tone: {
          ...illustrationRows.tone,
          default: '"neutral"',
          description:
            "The colour of the accent and of the light behind the picture. What is out of place keeps the warning colour.",
        },
      },
      inherits: pictureNote,
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      tone: ["primary", "neutral", "warm"],
      picture: [
        "NotFound",
        "ServerError",
        "Offline",
        "Forbidden",
        "Maintenance",
        "Expired",
        "Timeout",
        "Unsupported",
        "PaymentFailed",
        "TooManyRequests",
      ],
    },
  },
  accessibility:
    "Hidden from screen readers, because the heading beside it says the same. With label it is an image with that name. No picture has words, letters or numbers in it. In forced colours the lines, the accent and the warning colour have the text's colour, the surfaces that of the page, and the light goes.",
  motion:
    "Still unless you set animated. Then a few parts move once in just over half a second, by CSS alone. With reduced motion the finished picture is there at once.",
} as const satisfies Item;
