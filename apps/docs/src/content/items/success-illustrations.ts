import type { Item } from "../item.ts";
import { directionNote, illustrationRows, pictureNote } from "../shared/illustrations.ts";

export default {
  kind: "component",
  id: "success-illustrations",
  title: "Success Illustrations",
  description: "Pictures for done, sent, paid, welcome and other good moments.",
  category: "data-display",
  keywords: [
    "picture",
    "spot illustration",
    "thank you page",
    "confirmation",
    "order placed",
    "inbox zero",
    "verify email",
    "welcome",
  ],
  imports: ["MessageSentIllustration"],
  usage:
    'export function Sent() {\n  return (\n    <div className="flex flex-col items-center gap-4 text-center">\n      <MessageSentIllustration animated />\n      <h2 className="font-semibold">Your message is on its way</h2>\n    </div>\n  );\n}',
  examples: [
    "success-illustrations-basic",
    "success-illustrations-order-placed",
    "success-illustrations-check-inbox",
    "success-illustrations-inbox-zero",
  ],
  notes: [
    {
      id: "which",
      title: "Which picture when",
      text: "`AllDoneIllustration` for a list with nothing left to do. `MessageSentIllustration` for a message or a form. `PaymentDoneIllustration` for a payment, and `OrderPlacedIllustration` for what will be delivered. `WelcomeIllustration` for the first page after signing up, `AccountReadyIllustration` once an account or a profile is set up. `PublishedIllustration` for an article, a site or a version. `GoalReachedIllustration` for a target. `CheckInboxIllustration` isn't the end yet: people still have to open a link in an email.",
    },
    {
      id: "large-moments",
      title: "For large moments",
      text: "Something people save ten times a day needs a Toast and no picture. Keep these for the end of something, one on a page, with a heading that says what happened. The larger the moment, the larger the picture.",
    },
    {
      id: "colours",
      title: "Its colours",
      text: "They follow the theme and the mode. `tone` changes the accent and the light, and the theme's `--success` colours one thing in each picture: the tick, the seal, the flag or the door's handle. For another colour there, set `--glowyx-art-success`.",
      code: '<GoalReachedIllustration className="[--glowyx-art-success:var(--primary)]" />',
    },
    {
      id: "moving",
      title: "Moving parts",
      text: "With `animated` the tick draws itself and the main thing grows into place, once, when the picture appears. Leave it out where the picture comes and goes, as in a list that people filter.",
    },
    directionNote,
    {
      id: "own",
      title: "A picture of your own",
      text: "Draw it with Illustration, which has the same sizes, tones and colours.",
    },
  ],
  props: [{ component: "Every picture", rows: illustrationRows, inherits: pictureNote }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      tone: ["primary", "neutral", "warm"],
      picture: [
        "AllDone",
        "MessageSent",
        "PaymentDone",
        "Welcome",
        "AccountReady",
        "OrderPlaced",
        "Published",
        "GoalReached",
        "CheckInbox",
      ],
    },
  },
  accessibility:
    "Hidden from screen readers, because the heading beside it says the same. With label it is an image with that name. No picture has words or letters in it. In forced colours the lines, the accent and the success colour have the text's colour, the surfaces that of the page, and the light goes.",
  motion:
    "Still unless you set animated. Then a few parts move once in just over half a second, by CSS alone. With reduced motion the finished picture is there at once.",
} as const satisfies Item;
