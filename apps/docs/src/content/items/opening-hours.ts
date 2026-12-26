import type {
  OpeningHoursOwnProps,
  OpeningHoursStatusOwnProps,
  OpeningHoursTableOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<OpeningHoursOwnProps> = {
  hours: {
    type: "WeeklyHours",
    description:
      "Needed. The time zone of the place, its hours by weekday from 0 (Sunday) to 6, and other hours for single dates.",
  },
  soon: {
    type: "number",
    default: "30",
    description: "From how many minutes before the end it says that it closes soon.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the text: 12 or 14px." },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the days and the times. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "A clock with AM and PM, or one to 23. Without it, the locale's.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day in the table, from 0 (Sunday). Without it, the locale's.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, so that its HTML says already whether it is open. The reader's clock goes on from there.",
  },
  at: {
    type: "string | number | Date",
    description: "Shows how it is at this moment, and stays there.",
  },
  labels: {
    type: "Partial<OpeningHoursLabels>",
    description:
      "Your own words: open, closesSoon, opens, closed, alwaysOpen, localTime, hours, closedDay, allDay, everyDay, range and to.",
  },
  children: {
    type: "ReactNode",
    description: "The parts, in your order. Without any, the status with the table below it.",
  },
};

const status: PropDocs<OpeningHoursStatusOwnProps> = {
  variant: {
    type: '"dot" | "icon" | "soft" | "outline"',
    default: '"dot"',
    description: "The look, as Status's.",
  },
  announce: {
    type: "boolean",
    default: "true",
    description:
      "Has a screen reader say so when it opens or closes while the page is open. Turn it off where there are many of them.",
  },
};

const table: PropDocs<OpeningHoursTableOwnProps> = {
  groupDays: {
    type: "boolean",
    default: "true",
    description: "Writes days in a row with the same hours as one: “Monday to Friday”.",
  },
};

export default {
  kind: "component",
  id: "opening-hours",
  title: "Opening Hours",
  description: "Whether a place is open now, when that changes, and its hours of the week.",
  category: "dates",
  keywords: [
    "business hours",
    "store hours",
    "open now",
    "closed",
    "closes soon",
    "holiday hours",
    "timetable",
    "contact page",
  ],
  imports: ["OpeningHours", "OpeningHoursStatus", "OpeningHoursTable"],
  usage:
    '<OpeningHours\n  hours={{\n    timeZone: "Europe/London",\n    week: {\n      1: [{ start: "09:00", end: "18:00" }],\n      6: [{ start: "10:00", end: "16:00" }],\n    },\n  }}\n>\n  <OpeningHoursStatus />\n  <OpeningHoursTable />\n</OpeningHours>',
  examples: ["opening-hours-basic", "opening-hours-badge", "opening-hours-holidays"],
  exampleTitles: {
    "opening-hours-badge": "In a list of branches",
    "opening-hours-holidays": "Holidays and late nights",
  },
  notes: [
    {
      id: "place",
      title: "The clocks of the place",
      text: "Whether it is open is judged in the `timeZone` of the hours, wherever the reader is. Somebody whose clocks show another time reads “(local time)” behind the sentence. An end that is earlier than the start is on the next day, so a bar with 18:00 to 02:00 on a Friday is still open at one on Saturday, and its Friday stays marked. 00:00 to 00:00 is all day long.",
    },
    {
      id: "server",
      title: "On the server",
      text: "A page made ahead can't know whether it is open when somebody reads it. So the server sends the hours and leaves the place for the sentence empty until the page is hydrated. If the page is made for each request, pass the time as `now`, and the HTML has the sentence too. Dates with other hours are in the table only once the time is known.",
      code: '<OpeningHours hours={hours} now={requestTime} locale="en-GB" />',
    },
    {
      id: "holidays",
      title: "Holidays",
      text: "`overrides` takes the place of the weekday's hours on one date, and an empty list closes it. The sentence looks up to two weeks ahead for the next day it opens. The table shows other hours from today to the same day next week, those alike in a row as one, with their `label`.",
      code: 'const hours = {\n  timeZone: "Europe/London",\n  week,\n  overrides: [\n    { date: "2026-12-25", spans: [], label: "Christmas Day" },\n    { date: "2026-12-31", spans: [{ start: "09:00", end: "13:00" }] },\n  ],\n};',
    },
    {
      id: "search",
      title: "For search engines",
      text: "Search engines read hours from structured data. It isn't part of the component, because it belongs to the whole business with its name and address. This writes the week for it.",
      code: 'const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];\n\nexport const openingHoursData = (hours: WeeklyHours) =>\n  groupEqualDays(hours.week).flatMap(({ days, spans }) =>\n    spans.map(({ start, end }) => ({\n      "@type": "OpeningHoursSpecification",\n      dayOfWeek: days.map((day) => dayNames[day]),\n      opens: start,\n      // Midnight to midnight is written as a day that ends at 23:59.\n      closes: start === "00:00" && end === "00:00" ? "23:59" : end,\n    })),\n  );',
    },
    {
      id: "translate",
      title: "In other languages",
      text: "Days, dates, times and “tomorrow” come from the browser. The sentences are English: pass yours in `labels`. They get the time and, when it isn't today, the day.",
      code: 'const labels = {\n  hours: "Öffnungszeiten",\n  open: (time: string) => "Geöffnet bis " + time,\n  opens: (time: string, day = "heute") => "Geschlossen, öffnet " + day + " um " + time,\n  closedDay: "Geschlossen",\n  range: (first: string, last: string) => first + " bis " + last,\n};\n\n<OpeningHours hours={hours} locale="de-DE" labels={labels} />;',
    },
  ],
  props: [
    {
      component: "OpeningHours",
      rows: root,
      inherits: {
        text: "It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "OpeningHoursStatus",
      rows: status,
      inherits: {
        text: "It takes the props of",
        label: "Status",
        href: "/docs/components/status/",
      },
    },
    {
      component: "OpeningHoursTable",
      rows: table,
      inherits: {
        text: "It takes the props of",
        label: "a table",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/table",
      },
    },
  ],
  variants: {
    axes: {
      part: ["both", "status", "table"],
      size: ["sm", "md"],
      state: ["open", "closing-soon", "closed", "always-open"],
    },
    except: [
      {
        when: { part: ["table"], state: ["closing-soon"] },
        why: "The table marks the day, and only the status says that it closes soon.",
      },
    ],
  },
  accessibility:
    "The sentence says everything that the colour of the dot does. When it opens or closes while the page is open, a screen reader hears the new sentence. The hours are a table named “Opening hours”, in which each day is the header of its row, and the current one is marked with `aria-current`. Between two times “to” is read in place of the dash.",
  motion:
    "The dot's colour fades over 150 ms when it opens or closes. With reduced motion it changes at once.",
  variables: [
    {
      name: "--glowyx-opening-hours-width",
      default: "--theme(--container-xs)",
      description: "The most width.",
    },
  ],
} as const satisfies Item;
