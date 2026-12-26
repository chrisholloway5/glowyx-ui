import type { Item } from "../item.ts";
import { directionNote, illustrationRows, pictureNote } from "../shared/illustrations.ts";

export default {
  kind: "component",
  id: "empty-illustrations",
  title: "Empty Illustrations",
  description: "Pictures for lists, searches, inboxes and carts with nothing in them.",
  category: "data-display",
  keywords: [
    "picture",
    "spot illustration",
    "empty state",
    "zero state",
    "no results",
    "no data",
    "first use",
    "placeholder",
  ],
  imports: ["NoOrdersIllustration"],
  usage:
    'export function NoOrders() {\n  return (\n    <div className="flex flex-col items-center gap-4 text-center">\n      <NoOrdersIllustration />\n      <h2 className="font-semibold">No orders yet</h2>\n    </div>\n  );\n}',
  examples: [
    "empty-illustrations-basic",
    "empty-illustrations-first-use",
    "empty-illustrations-in-a-table",
    "empty-illustrations-three-moments",
    "empty-illustrations-side-panel",
  ],
  exampleTitles: {
    "empty-illustrations-first-use": "First use",
    "empty-illustrations-in-a-table": "In a table",
    "empty-illustrations-three-moments": "Three moments",
    "empty-illustrations-side-panel": "In a side panel",
  },
  notes: [
    {
      id: "moments",
      title: "Three different moments",
      text: "Nothing there yet, nothing found and all done are three moments, and one picture for all of them misleads. `NoResultsIllustration` belongs to a search or a filter: there are entries, only none like that one. The others say that something can still come. For a list in which everything is done take `AllDoneIllustration` from Success Illustrations.",
    },
    {
      id: "which",
      title: "Which picture where",
      text: "`EmptyListIllustration` for a list that people fill themselves, `NoResultsIllustration` for a search. `EmptyInboxIllustration` for mail, `NoMessagesIllustration` for a chat, `NoNotificationsIllustration` for alerts. `NoFilesIllustration` and `NoImagesIllustration` for uploads. `NoDataIllustration` stands where a chart will be. `EmptyCartIllustration` and `NoOrdersIllustration` for a shop, `NoFavoritesIllustration` for what people keep, `NoEventsIllustration` for a calendar, `NoMembersIllustration` for a team.",
    },
    {
      id: "words",
      title: "What stands beside it",
      text: "The picture alone helps nobody. Say what is missing in a heading, and add a button with what to do now: add the first one, or clear the search. Empty State has a place for all of it. In a table it goes into a cell over all columns.",
    },
    {
      id: "dashes",
      title: "The dashed outline",
      text: "Each picture has one, and it means: something could be here. It has the colour of the accent, so `tone` and an accent of your own change it.",
      code: '<EmptyListIllustration className="[--glowyx-art-accent:var(--info)]" />',
    },
    {
      id: "moving",
      title: "Moving parts",
      text: "With `animated` the outline comes in after the rest, once, when the picture appears. Leave it out of a list that people search: the picture would move with every letter that finds nothing.",
    },
    {
      ...directionNote,
      text: "The pictures stay as they are drawn, because a mirrored magnifier or chart would look wrong.",
    },
  ],
  props: [{ component: "Every picture", rows: illustrationRows, inherits: pictureNote }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      tone: ["primary", "neutral", "warm"],
      picture: [
        "EmptyList",
        "NoResults",
        "EmptyInbox",
        "NoNotifications",
        "NoMessages",
        "NoFiles",
        "NoData",
        "EmptyCart",
        "NoFavorites",
        "NoEvents",
        "NoMembers",
        "NoImages",
        "NoOrders",
      ],
    },
  },
  accessibility:
    "Hidden from screen readers, because the heading beside it says the same. With label it is an image with that name. No picture has words, letters or numbers in it. In forced colours the lines and the accent have the text's colour, the surfaces that of the page, and the light goes.",
  motion:
    "Still unless you set animated. Then a few parts move once in just over half a second, by CSS alone. With reduced motion the finished picture is there at once.",
} as const satisfies Item;
