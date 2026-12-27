import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "events-page",
  category: "website-templates",
  family: "events",
  title: "What’s On",
  description: "All that is on in a place, day by day, with a calendar to jump and filters.",
  keywords: [
    "events page",
    "event listing",
    "event calendar",
    "agenda",
    "programme",
    "what's on",
    "venue",
    "upcoming events",
  ],
  makeItYours: [
    {
      text: "The events stand in `events-page-data.tsx`, in any order, or come as `events` from your own source. One that repeats stands there once, with its rule and the days it leaves out. `dates` says what is otherwise on a single one: cancelled, full, moved, or at another hour.",
      code: 'dates: { "2027-03-17": { cancelled: true, note: "The speaker is ill." } }',
    },
    {
      text: "What begins or ends before five in the morning belongs to the evening before and stands under it. After midnight the list begins with what is left of the night. Without an end three hours are assumed.",
    },
    {
      text: "Our sample stands still at a Friday afternoon. Put `at = null` in the data file, and it goes by the clock of `timeZone`. Hand over the time and the query of the address on your server, and its page has the list already, also for somebody without scripts.",
      code: "<EventsPage at={null} now={Date.now()} search={await searchParams} />",
    },
    {
      text: "Each choice goes into the address, so a town can link to what is free at the weekend.",
      code: '<a href="/events?free=1&when=weekend">Free at the weekend</a>',
    },
    {
      text: "`feed` is the address of all events as a calendar. `toIcs` writes one from the same records, and with `webcal:` in front a phone subscribes to it. `feed={null}` takes the button away.",
    },
    {
      text: "Search engines want each event on a page of its own, with its Structured Data there. This list writes none.",
    },
    {
      text: "`featured`, in `events-page-featured.tsx`, names the one that stands large on top. It goes away by itself once it is over.",
    },
    {
      text: '`state="loading"` and `state="failed"` are for a source that takes its time. With `onRetry` there is a button to ask it again.',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the choices, the calendar and the events." },
    { keys: "Arrow keys", action: "Go through the days of the calendar and the two orders." },
    { keys: "Enter", action: "On a day, lists what is on from then on." },
    { keys: "Escape", action: "Closes the filters on a phone." },
  ],
  accessibility:
    "Each day is a region with its date as a heading, and its events are a list. A link to an event says the title, the day and the time, and so does each button to book. The calendar says how many events a day has. How many are left after a choice is read out, and a day without events names the next one. What is cancelled or full says so in words. The coloured marks have their word beside them.",
} as const satisfies Item;
