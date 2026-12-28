import type { AddToCalendarOwnProps, CalendarLink, CalendarLinkEvent } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const button: PropDocs<AddToCalendarOwnProps> = {
  event: {
    type: "CalendarLinkEvent",
    required: true,
    description: "What to add.",
  },
  links: {
    type: "readonly (CalendarLinkName | CalendarLink)[]",
    description:
      "Calendars on the web, which turn the button into a menu: “google”, “outlook”, “microsoft365”, or a name and an address of your own. One that can't take the event isn't offered.",
  },
  fileName: {
    type: "string",
    default: '"event"',
    description: "The name of the file, without its ending.",
  },
  domain: {
    type: "string",
    description:
      "Your own, such as “studio.example”. It belongs to the event's id in the file, so that a file that is opened again changes the event and doesn't double it. Default: the host of the page.",
  },
  href: {
    type: "string",
    description:
      "The same file on your server, used in place of one made here. It works before any script has run.",
  },
  feedHref: {
    type: "string",
    description:
      "The address of a calendar that goes on, “webcal://studio.example/courses.ics”. It adds “Subscribe” to the menu.",
  },
  allowPast: {
    type: "boolean",
    default: "false",
    description: "Lets people add an event that is over. Otherwise the button is off then.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, so that its HTML knows already which events are over: see useNow.",
  },
  onAdd: {
    type: '(kind: "file" | "feed" | "link", label: string) => void',
    description: "Runs when something was chosen, with the calendar's name for one on the web.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px.",
  },
  labels: {
    type: "Partial<AddToCalendarLabels>",
    description: "The words, for another language: add, over, file, subscribe, newTab and saved.",
  },
};

/** What an Event Calendar draws or an invitation by email needs says nothing here. */
type Unused =
  "resourceId" | "calendarId" | "tone" | "readOnly" | "data" | "organizer" | "attendees";
const event: PropDocs<Omit<CalendarLinkEvent, Unused>> = {
  id: {
    type: "string",
    required: true,
    description: "Always the same for the same event, also when its time or its title changes.",
  },
  title: { type: "string", required: true, description: "What it is called." },
  start: {
    type: "string",
    required: true,
    description:
      "A moment such as “2026-12-24T18:00:00Z”, a day such as “2026-12-24”, or the time on the clocks of timeZone, “2026-12-24T19:00”.",
  },
  end: {
    type: "string",
    description:
      "When it is over, written as the start is, or its last day. Default: an hour later, or the same day.",
  },
  timeZone: {
    type: "string",
    description:
      "Where it takes place, such as “Europe/London”. Times without a zone and dates that repeat go by its clocks. Default: the DateSettingsProvider's, or the visitor's.",
  },
  location: { type: "string", description: "An address that a map finds, or the name of a room." },
  description: { type: "string", description: "Plain text. Its line breaks stay." },
  url: { type: "string", description: "The page of the event, whole, with https://." },
  recurrence: {
    type: "RecurrenceRule | string",
    description: "How it repeats. Give the first date only.",
  },
  except: {
    type: "readonly string[]",
    description: "The days on which one that repeats is left out.",
  },
  busy: {
    type: "boolean",
    default: "true",
    description: "Whether it takes its reader's time. Only the file says so.",
  },
  alarmMinutes: {
    type: "number",
    description: "Reminds so many minutes before the start. Only the file says so.",
  },
  sequence: {
    type: "number",
    description:
      "1 after the first change of the event, 2 after the next, so that a calendar takes the new file for the newer one. Only the file says so.",
  },
};

const link: PropDocs<CalendarLink> = {
  label: { type: "string", required: true, description: "The name of the calendar." },
  getHref: {
    type: "(event: CalendarLinkEvent) => string | null",
    required: true,
    description:
      "The address that opens the event there, or null when that calendar can't take it.",
  },
};

export default {
  kind: "component",
  id: "add-to-calendar",
  title: "Add to Calendar",
  description: "Puts an event into the reader's own calendar, as a file or by a link.",
  category: "dates",
  keywords: ["calendar", "ics", "ical", "event", "invite", "save the date", "webcal", "subscribe"],
  imports: ["AddToCalendar"],
  usage:
    '<AddToCalendar\n  event={{\n    id: "readings/7",\n    title: "An evening of readings",\n    start: "2030-05-16T19:00",\n    end: "2030-05-16T21:30",\n    timeZone: "Europe/London",\n  }}\n/>',
  examples: [
    "add-to-calendar-basic",
    "add-to-calendar-menu",
    "add-to-calendar-after-booking",
    "add-to-calendar-course",
  ],
  picture: { example: "add-to-calendar-menu" },
  exampleTitles: {
    "add-to-calendar-basic": "One press, one file",
    "add-to-calendar-menu": "A file, and calendars on the web",
    "add-to-calendar-after-booking": "With the place and the page of a booking",
    "add-to-calendar-course": "A course that repeats, and all of them to follow",
  },
  notes: [
    {
      id: "file",
      title: "The file comes first",
      text: "Calendar apps on phones and computers open an .ics file, and nobody has to sign in for it. It is made in the browser when the button is pressed. Some browsers inside other apps save nothing: name the same file on your server as `href`, made there with `toIcs`, and it is used at once, also before any script has run.",
    },
    {
      id: "times",
      title: "The right time everywhere",
      text: 'An evening in London at 19:00 is at 4:00 in Tokyo, on the next day. Pass moments, or times with the `timeZone` of the place, and each reader\'s calendar shows its own. An event of whole days, `start: "2030-05-16"`, stays on its days in every zone.',
    },
    {
      id: "web",
      title: "Calendars on the web",
      text: "An address opens the event there, filled in, and the reader saves it. Nothing is loaded from these companies and nothing is sent to them before somebody chooses one. An address stays under 1,800 characters: a long description is cut, and the page of the event stays below it. Only Google's takes an event that repeats, and none of them days that are left out, so then the others aren't offered. The companies don't document these addresses and may change them. For emails, `calendarLinks.google.getHref(event)` gives the address alone.",
    },
    {
      id: "change",
      title: "When the event changes",
      text: "A file is a copy. Opened again it changes the event with the same `id`, but nobody does that unasked. For a course whose times still move, offer `feedHref`: calendars look there again by themselves, some of them only once a day.",
    },
  ],
  props: [
    {
      component: "AddToCalendar",
      rows: button,
      inherits: {
        text: "The look is outline unless you pass a variant. Also takes every prop but children and render of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "CalendarLinkEvent", rows: event },
    { component: "CalendarLink", rows: link },
  ],
  variants: {
    axes: {
      anatomy: ["button", "menu"],
      variant: ["default", "outline", "ghost"],
      size: ["sm", "md", "lg"],
      state: ["default", "over", "disabled"],
    },
    except: [
      {
        when: { size: ["sm", "lg"], state: ["over", "disabled"] },
        why: "A button that is off looks the same in each size.",
      },
    ],
  },
  accessibility:
    "A button named “Add to calendar”, or a menu button with the same name. The calendars on the web are links that say “opens in a new tab”. Once the browser has the file, screen readers hear “Calendar file saved”. An event that is over turns the button off, and its name says why.",
  motion: "The menu fades in as every menu does, and not with reduced motion.",
} as const satisfies Item;
