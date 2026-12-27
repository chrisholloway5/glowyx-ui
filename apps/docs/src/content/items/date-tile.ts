import type { DateTileOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DateTileOwnProps> = {
  value: {
    type: "string | number | Date | null",
    description:
      "The day, such as 2026-12-24, or a moment together with timeZone. null and undefined draw an empty tile.",
  },
  end: {
    type: "string | number | Date | null",
    description: "The last day, for what goes on for several. Two months make the tile wider.",
  },
  timeZone: {
    type: "string",
    description:
      "Whose day a moment is on, such as Europe/Berlin. A moment without it draws nothing, with a warning in development.",
  },
  show: {
    type: '("month" | "day" | "weekday" | "year")[]',
    default: '["month", "day"]',
    description:
      "What is written. The tile keeps its own order. Without the month the weekday stands on top.",
  },
  year: {
    type: '"always" | "auto"',
    default: '"always"',
    description:
      'With "year" in show: auto leaves this year out, and keeps its line free so that all tiles of a list are as high.',
  },
  variant: {
    type: '"split" | "soft" | "solid"',
    default: '"split"',
    description: "A tinted head over a card's surface, one tint, or filled.",
  },
  tone: {
    type: '"brand" | "default" | "info" | "success" | "warning" | "error"',
    default: '"brand"',
    description: "What it is about, which sets the colour. default is neutral.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At least 44, 56 or 80px wide.",
  },
  muted: {
    type: "boolean",
    default: "false",
    description: "For what is over: grey, whatever the tone.",
  },
  decorative: {
    type: "boolean",
    default: "false",
    description: "Screen readers pass over it, because the words beside it say the date.",
  },
  emptyLabel: {
    type: "string",
    default: '"TBA"',
    description: "What an empty tile says.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language. Default: that of DateSettingsProvider, else the visitor's once the page is hydrated, and en-US until then.",
  },
  now: {
    type: "string | number | Date",
    description: 'The time on the server, for year="auto" in its HTML.',
  },
};

export default {
  kind: "component",
  id: "date-tile",
  title: "Date Tile",
  description: "A day as a small tile with month and number, for lists of events and tickets.",
  category: "dates",
  keywords: ["event date", "calendar icon", "date badge", "ticket", "agenda", "day"],
  imports: ["DateTile"],
  usage:
    'export function Concert() {\n  return (\n    <div className="flex items-center gap-4">\n      <DateTile value="2026-12-24" />\n      <p>Carols by candlelight</p>\n    </div>\n  );\n}',
  examples: ["date-tile-list", "date-tile-range", "date-tile-ticket"],
  exampleTitles: {
    "date-tile-list": "Beside events",
    "date-tile-range": "Over several days",
    "date-tile-ticket": "On a ticket",
  },
  notes: [
    {
      id: "days",
      title: "Days and moments",
      text: "A plain date such as `2026-12-24` is the same everywhere and never moves. A moment is on another day elsewhere, so it needs the `timeZone` of the place where the event is. Without one the tile draws nothing, rather than a day that is wrong for some.",
      code: '<DateTile value="2026-12-24" />\n<DateTile value="2026-12-25T00:30:00Z" timeZone="America/New_York" />',
    },
    {
      id: "links",
      title: "As a link",
      text: "`render` makes the tile a link, which is named by its date. In a list where the title is the link already, leave the tile as it is: two links to one page only cost keyboard users a stop.",
      code: '<DateTile value="2026-12-24" render={<a href="/calendar/2026-12-24" />} />',
    },
    {
      id: "width",
      title: "How wide it is",
      text: "All tiles of a size are as wide, and a range over two months is half as wide again. Some languages have longer short months. There the tile grows with the word and cuts nothing off.",
    },
  ],
  props: [{ component: "DateTile", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["split", "soft", "solid"],
      tone: ["brand", "default", "info", "success", "warning", "error"],
      size: ["sm", "md", "lg"],
      state: ["default", "range", "muted", "empty"],
    },
    except: [
      {
        when: { state: ["muted", "empty"], tone: ["brand", "info", "success", "warning", "error"] },
        why: "What is over and what isn't known yet are grey in every tone.",
      },
      {
        when: { state: ["empty"], variant: ["soft", "solid"] },
        why: "An empty tile has one look.",
      },
    ],
  },
  accessibility:
    "Read as one whole date in the reader's language, “Thursday 24 December 2026”, from hidden text with a `time` element. The month and the number on screen are hidden from screen readers. If the date is written beside the tile anyway, set `decorative` and nobody hears it twice.",
  motion:
    "A tile that is a link gets a deeper shadow under a pointer, at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-date-tile-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-date-tile-width",
      default: "3.5rem",
      description: "The least width of a tile for one day.",
    },
  ],
} as const satisfies Item;
