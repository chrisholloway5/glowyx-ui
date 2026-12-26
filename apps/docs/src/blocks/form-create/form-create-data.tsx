export interface TicketValues {
  name: string;
  /** As people type it, with a point: "18.00". `null` is not said yet, "0" is free. */
  price: string | null;
  places: number | null;
}

export interface EventValues {
  title: string;
  kind: string | null;
  about: string;
  /** "2027-03-20" */
  day: string | null;
  /** "19:30" */
  begins: string | null;
  ends: string | null;
  hall: string | null;
  tickets: TicketValues[];
  audience: string;
}

export interface Hall {
  value: string;
  label: string;
  /** How many people it holds. */
  places: number;
}

export interface Choice {
  value: string;
  label: string;
  description?: string;
}

/** The language of the numbers, prices and dates, and the currency of the tickets. */
export const locale = "en";
export const currency = "EUR";

export const text = {
  title: "New event",
  description: "It stands in the calendar of the village hall as soon as you create it.",
};

/** What the form begins with. For an empty one leave `values` out and empty this. */
export const values: EventValues = {
  title: "Strings by candlelight",
  kind: "concert",
  about: "Four players, two quartets and an hour of quiet. The doors open at seven.",
  day: "2027-03-20",
  begins: "19:30",
  ends: null,
  hall: "mirror",
  tickets: [
    { name: "Full price", price: "18.00", places: 40 },
    { name: "Reduced", price: "12.00", places: 15 },
    { name: "Children", price: "0", places: null },
  ],
  audience: "everyone",
};

export const kinds: readonly Choice[] = [
  { value: "concert", label: "Concert" },
  { value: "reading", label: "Reading" },
  { value: "market", label: "Market" },
  { value: "workshop", label: "Workshop" },
];

export const halls: readonly Hall[] = [
  { value: "great", label: "Great Hall", places: 180 },
  { value: "mirror", label: "Mirror Room", places: 60 },
  { value: "barn", label: "Old Barn", places: 90 },
];

export const audiences: readonly Choice[] = [
  { value: "everyone", label: "Everyone", description: "In the calendar and on the front page." },
  { value: "members", label: "Members", description: "Only who is signed in finds it." },
  {
    value: "link",
    label: "Who has the link",
    description: "In no list. Good for a private party.",
  },
];

/** The way back, over the title. Cancel leads there too. */
export const back = { label: "All events", href: "#events" };

/** The sections: what each is called, and what stands beside its fields. */
export const sections = {
  basics: { title: "Basics", text: "What people read first." },
  time: { title: "When and where", text: "The hall is kept for you from an hour before." },
  tickets: { title: "Places and prices", text: "Each kind of ticket with its price. 0 is free." },
  pictures: { title: "Pictures", text: "The first one stands at the top of the page." },
  audience: { title: "Who sees it", text: "You can change this at any time." },
};

export const labels = {
  // The fields
  eventTitle: "Title",
  kind: "Kind",
  chooseKind: "Choose a kind",
  about: "Description",
  aboutHint: "Two or three sentences are enough.",
  day: "Day",
  begins: "Begins",
  ends: "Ends",
  hall: "Hall",
  chooseHall: "Choose a hall",
  hallOption: (name: string, places: string) => `${name}, ${places} places`,
  ticket: "Ticket",
  addTicket: "Add a kind of ticket",
  ticketName: "Name",
  price: "Price",
  places: "Places",
  onSale: (count: number, onSale: string, places: string | null) =>
    places === null
      ? `${onSale} ${count === 1 ? "place" : "places"} on sale`
      : `${onSale} of ${places} places on sale`,
  pictures: "Pictures",
  audience: "Who can see the event?",
  optional: "(optional)",
  less: "Less",
  more: "More",
  /** The words of the day and of the times, and of their buttons. */
  date: {
    changeDate: (day: string) => `Change the day, ${day}`,
    chooseDate: "Choose a day",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    today: "Today",
    empty: "Empty",
    clear: "Clear",
    incomplete: () => "This isn't complete.",
  },
  /** The words of the rows. */
  rows: {
    remove: (row: string) => `Remove ${row}`,
    removed: (row: string) => `${row} removed`,
    undo: "Undo",
    returned: (row: string) => `${row} is back`,
    added: (row: string) => `${row} added`,
    atMost: (max: number) => `${max} at most`,
    atLeast: (min: number) => `At least ${min}`,
  },
  /** The words of the pictures. */
  files: {
    choose: () => "Choose pictures",
    drop: () => "Drop pictures here",
    release: () => "Let go to add them",
    rules: ({ maxSize, maxFiles }: { maxSize: string | null; maxFiles: number | null }) =>
      `Up to ${maxFiles} pictures of ${maxSize} at most`,
    waiting: "Waiting",
    cancel: (name: string) => `Stop sending ${name}`,
    clear: "Remove all",
    list: "Pictures",
    unfinished: "Wait until all pictures are sent.",
    incomplete: "Some pictures were not sent. Try again or remove them.",
  },
  // What is missing or wrong
  check: (count: number) =>
    count === 1 ? "One answer needs a look" : `${count} answers need a look`,
  needsTitle: "Give the event a title.",
  needsKind: "Choose a kind.",
  needsDay: "Choose a day.",
  needsBegin: "Say when it begins.",
  needsHall: "Choose a hall.",
  needsName: "What is this ticket called?",
  needsPrice: "Say what it costs, or 0.",
  needsPlaces: "How many of them?",
  isPast: "This day is over.",
  endsBefore: "It has to end after it begins.",
  tooMany: (hall: string, places: string, onSale: string) =>
    `${hall} has ${places} places, and ${onSale} are on sale.`,
  // The buttons
  create: "Create event",
  saveDraft: "Save as draft",
  cancel: "Cancel",
  preview: "Preview",
  close: "Close",
  noPublish: "You can write drafts. Somebody who may publish creates the event.",
  /** Where nobody has said why. Without an answer nobody knows what your server has done. */
  notSaved: "That didn't work. Everything you filled in is still here.",
  draftSaved: "The draft is saved.",
  // The preview
  untitled: "No title yet",
  noDay: "No day yet",
  free: "Free",
  from: (price: string) => `From ${price}`,
  between: (begins: string, ends: string) => `${begins} to ${ends}`,
  // A draft that was found on the device
  found: "You have begun an event before",
  foundText: (title: string) =>
    title ? `“${title}” is still on this device.` : "It is still here.",
  goOn: "Go on with it",
  beginAnew: "Begin anew",
  // On leaving
  leave: "Leave before the event is created?",
  leaveText: "What you filled in will be lost.",
  leaveDraft: (hasPictures: boolean) =>
    `What you filled in stays on this device, and is offered when you come back.${
      hasPictures ? " The pictures don't: choose them again then." : ""
    }`,
  leaveAction: "Leave",
  stay: "Go on filling in",
  // Afterwards
  /** Not that it is in the calendar: who sees it was one of the questions. */
  created: (title: string) => `“${title}” is created`,
  createdText: "People who can see it can get their tickets from now on.",
  open: "See its page",
  another: "Create another",
};
