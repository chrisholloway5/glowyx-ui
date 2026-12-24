import type { DateSettings, UseDateSettingsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const settings: PropDocs<DateSettings> = {
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language dates are written in. Without it, en-US until the page is hydrated and the reader's own after that.",
  },
  timeZone: {
    type: "string",
    description:
      "What today is, and how moments are shown, such as Europe/London. Days such as 2026-12-24 don't change with it. Without it, UTC until the page is hydrated and the reader's own after that.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day of a week, from 0 for Sunday to 6. Without it, the locale's.",
  },
  weekend: {
    type: "readonly Weekday[]",
    description: "The days off, as numbers from 0 for Sunday to 6. Without it, the locale's.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for a clock with AM and PM, or 24. Without it, the locale's.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for what depends on today in its HTML.",
  },
  system: {
    type: "DateCalendarSystem",
    description: "Months of another kind of calendar. Without it, the Gregorian ones.",
  },
  labels: {
    type: "Partial<DateLabels>",
    description:
      "The words that Intl doesn't know, such as Next month. Those you leave out come from the provider around it, and are English at last.",
  },
};

const rows: PropDocs<UseDateSettingsReturn> = {
  locale: {
    type: "Intl.LocalesArgument",
    description: "What to hand to Intl. Undefined is the reader's own language.",
  },
  timeZone: { type: "string", description: "The time zone, always with a name." },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day of a week, from 0 for Sunday.",
  },
  weekend: { type: "readonly Weekday[]", description: "The days off." },
  hourCycle: { type: "12 | 24", description: "The clock." },
  now: {
    type: "string | number | Date | undefined",
    description: "The server's time, when one was given. Hand it to useNow or useToday.",
  },
  system: {
    type: "DateCalendarSystem | undefined",
    description: "The kind of calendar, or undefined for the Gregorian one.",
  },
  labels: { type: "DateLabels", description: "Every word, each in English when nobody gave it." },
};

export default {
  kind: "hook",
  id: "use-date-settings",
  title: "useDateSettings",
  description: "One place to set language, time zone, first weekday and clock for all date pieces.",
  category: "hooks",
  keywords: [
    "DateSettingsProvider",
    "locale",
    "time zone",
    "first day of week",
    "12-hour clock",
    "translate",
    "labels",
    "i18n",
  ],
  imports: ["DateSettingsProvider", "formatTimeOfDay", "useDateSettings"],
  usage:
    'function Opens({ at }: { at: string }) {\n  const { locale, hourCycle } = useDateSettings();\n  return <p>We open at {formatTimeOfDay(at, { locale, hourCycle })}</p>;\n}\n\nexport function App() {\n  return (\n    <DateSettingsProvider locale="en-GB" timeZone="Europe/London" hourCycle={12}>\n      <Opens at="09:30" />\n    </DateSettingsProvider>\n  );\n}',
  clientUsage: true,
  examples: ["use-date-settings-app"],
  exampleTitles: { "use-date-settings-app": "British dates, and Monday first" },
  notes: [
    {
      id: "provider",
      title: "The provider",
      text: "Put `DateSettingsProvider` around your app or a part of it. It takes the settings below as props and draws no element. No piece needs it: each one works alone, by its own props and its locale.",
    },
    {
      id: "order",
      title: "Who wins",
      text: "A component's own prop comes first, then the nearest provider, then what the locale says. A provider inside another changes only what it names, and each label counts for itself.",
      code: '<DateSettingsProvider locale="de-DE" labels={{ today: "Heute" }}>\n  <DateSettingsProvider timeZone="Asia/Tokyo">\n    {/* German, with "Heute", and Tokyo\'s today */}\n  </DateSettingsProvider>\n</DateSettingsProvider>',
    },
    {
      id: "locale",
      title: "Pass the locale",
      text: "A server doesn't know the reader's language. Without `locale` it writes American English, with weeks that start on Sunday, and the reader's own way follows when the page is hydrated. So a page from a server should pass the language it is written in.",
    },
    {
      id: "own-words",
      title: "Your own words",
      text: "`labels` holds the few words that browsers can't translate, those for screen readers too. A label with a date or a number in it is a function. Write your labels outside the component: a function made anew in each render makes the pieces below render again.",
      code: 'const labels = {\n  today: "Heute",\n  nextMonth: "Nächster Monat",\n  week: (week: number) => "Woche " + week,\n};',
    },
    {
      id: "own-pieces",
      title: "In your own components",
      text: "Hand the props of your component to the hook, and it settles the rest.",
      code: "function Agenda({ locale, timeZone }: DateSettings) {\n  const settings = useDateSettings({ locale, timeZone });\n  const today = useToday(settings);\n  // …\n}",
    },
  ],
  signature: "useDateSettings(own?: DateSettings): UseDateSettingsReturn",
  parameters: {
    "own.locale": settings.locale,
    "own.timeZone": settings.timeZone,
    "own.weekStartsOn": settings.weekStartsOn,
    "own.weekend": settings.weekend,
    "own.hourCycle": settings.hourCycle,
    "own.now": settings.now,
    "own.system": settings.system,
    "own.labels": settings.labels,
  },
  returns: {
    type: "UseDateSettingsReturn",
    description: "The settings that hold here. The same object until one of them changes.",
    rows,
  },
  accessibility:
    "The words that only a screen reader hears are among the labels, so a translated app has no English left in the names of its buttons.",
} as const satisfies Item;
