/** One value, several tags, or nothing. */
export type Value = string | readonly string[] | null;
export type Values = Readonly<Record<string, Value>>;

export interface BulkRecord {
  id: string;
  name: string;
  /** By the ids of the fields. */
  values: Values;
  /** Why it can't be changed now. It is listed with this and left as it is. */
  locked?: string;
}

export interface BulkField {
  id: string;
  label: string;
  /** One of the options, or tags, of which a record can have several. */
  kind: "choice" | "tags";
  options: readonly string[];
  /** Whether a record may have nothing here. */
  clearable?: boolean;
}

export type Verb = "set" | "add" | "remove" | "clear";

/** One thing to do. Without a field or without a value it does nothing yet. */
export interface Change {
  /** The field's id, or "" while none is picked. */
  field: string;
  verb: Verb;
  value: Value;
}

/** The language of the page, for its numbers. */
export const locale = "en-US";

export const text = {
  title: "Change 80 articles",
  summary: "80 articles picked",
};

export const fields: readonly BulkField[] = [
  {
    id: "group",
    label: "Group",
    kind: "choice",
    options: [
      "Baby",
      "Bath toys",
      "Craft",
      "Dolls",
      "Games",
      "Music",
      "Outdoor toys",
      "Puzzles",
      "Soft toys",
      "Vehicles",
      "Wooden toys",
    ],
  },
  {
    id: "tags",
    label: "Tags",
    kind: "tags",
    options: ["Bestseller", "Christmas", "Handmade", "Last pieces", "New", "Summer"],
    clearable: true,
  },
  {
    id: "tax",
    label: "Tax class",
    kind: "choice",
    options: ["Full rate", "Reduced rate", "Free of tax"],
  },
  {
    id: "maker",
    label: "Workshop",
    kind: "choice",
    options: ["Hall 1", "Hall 2", "Home workers"],
    clearable: true,
  },
];

/** Sixteen toys of an invented maker, each in five colours. */
// biome-ignore format: a line for each toy
const toys: readonly [name: string, group: string, tags: readonly string[], maker: string | null][] = [
  ["Stacking Tower", "Wooden toys", ["Bestseller"], "Hall 1"],
  ["Pull-along Duck", "Wooden toys", ["Handmade"], "Home workers"],
  ["Tipper Lorry", "Vehicles", [], "Hall 2"],
  ["Skipping Rope", "Wooden toys", ["Summer"], null],
  ["Harbour Puzzle", "Puzzles", ["New"], "Hall 1"],
  ["Sand Mill", "Wooden toys", ["Summer", "New"], "Hall 2"],
  ["Rocking Sheep", "Soft toys", ["Handmade", "Bestseller"], "Home workers"],
  ["Hoop and Stick", "Outdoor toys", ["Summer"], "Hall 1"],
  ["Tin Drum", "Music", [], "Hall 2"],
  ["Finger Puppets", "Dolls", ["Handmade"], "Home workers"],
  ["Rowing Boat", "Bath toys", ["Summer"], "Hall 2"],
  ["Marble Run", "Games", ["Bestseller"], "Hall 1"],
  ["Kite", "Wooden toys", ["Summer", "Last pieces"], null],
  ["Memory Cards", "Games", ["Christmas"], "Hall 1"],
  ["Rattle", "Baby", ["Handmade"], "Home workers"],
  ["Garden Skittles", "Wooden toys", [], "Hall 1"],
];
const colours = ["red", "blue", "green", "yellow", "plain"];
const inOrders: Readonly<Record<string, string>> = {
  "102": "It is in the open order 4471.",
  "127": "It is in the open order 4471.",
  "144": "It is in the open order 4480.",
  "171": "Its yearly count isn't finished.",
};

export const records: readonly BulkRecord[] = toys.flatMap(([name, group, tags, maker], toy) =>
  colours.map((colour, at) => {
    const id = String(101 + toy * colours.length + at);
    const locked = inOrders[id];
    return {
      id,
      name: `${name}, ${colour}`,
      values: { group, tags, tax: "Full rate", maker },
      ...(locked && { locked }),
    };
  }),
);

const articles = (count: number, written: string) =>
  `${written} ${count === 1 ? "article" : "articles"}`;

/** Where a label gets a number twice, the second is written as the page's language does. */
export const labels = {
  open: "Change…",
  lost: "The choices could not be loaded. Try again.",
  close: "Close",
  cancel: "Cancel",
  // What should change
  what: "What should change?",
  field: "Field",
  chooseField: "Choose a field",
  how: "How",
  verbs: { set: "Set to", add: "Add", remove: "Remove", clear: "Empty it" } as Record<Verb, string>,
  value: "Value",
  chooseValue: "Choose",
  /** The name of a group of controls, such as "Tags, add, Summer". */
  change: (field: string, verb: string, value: string) =>
    [field, verb.toLowerCase(), value].filter(Boolean).join(", "),
  noChange: "A field to choose",
  /** What the records have at present, such as "Now: Games (10), Baby (5)". */
  now: (values: string) => `Now: ${values}`,
  nowOne: (value: string, count: string) => `${value} (${count})`,
  andMore: (count: string) => `${count} more`,
  another: "Change another field",
  removeChange: "Leave this field as it is",
  search: "Find",
  noneFound: "Nothing has this name.",
  options: "Show options",
  removeTag: (tag: string) => `Remove ${tag}`,
  tagsChosen: (tags: string[]) => `Chosen: ${tags.join(", ")}`,
  tagAdded: (tags: string[]) => `${tags.join(", ")} chosen`,
  tagRemoved: (tags: string[]) => `${tags.join(", ")} no longer chosen`,
  // Before and after
  look: "Before and after",
  noLook: "Choose a field and a value. What it does to each article is shown here.",
  record: "Article",
  before: "Before",
  after: "After",
  nothing: "Nothing",
  range: (from: string, to: string, all: string) => `${from} to ${to} of ${all}`,
  previous: "The ten before",
  next: "The next ten",
  same: (count: number, written: string) =>
    `${articles(count, written)} ${count === 1 ? "has" : "have"} this already.`,
  locked: (count: number, written: string) => `${articles(count, written)} can't be changed`,
  // What is missing
  needsField: "Choose what should change.",
  needsValue: "Choose a value.",
  nothingToDo: "Nothing would be another than it is.",
  /** Where all that match are changed, and only some of them can be looked at. */
  example: (shown: string, all: string) => `${shown} of the ${all} articles as an example.`,
  // On the way
  count: (count: string, all: string) => `Changes ${count} of ${all}`,
  counting: "Counting how many this changes",
  notCounted: "It could not be counted. Press Change to try again.",
  /** Your server has counted another number than the one that stood there, or the first one. */
  askAgain: (count: string, before: string | undefined) =>
    `${count} would change${before === undefined ? "" : ` by now, not ${before}`}. Press Change again if that is right.`,
  submit: "Change",
  running: "Changing",
  stop: "Stop",
  /** Where nobody has said why. Without an answer nobody knows how far it came. */
  failed: "It broke off, and some may be changed already. Try again.",
  // Afterwards
  done: (count: number, written: string) => `${articles(count, written)} changed`,
  partly: (count: string, all: string) => `${count} of ${all} articles changed`,
  noneDone: "No article was changed",
  stopped: (count: number, written: string) =>
    `You stopped it. ${articles(count, written)} ${count === 1 ? "is" : "are"} as before.`,
  /** Your server has said nothing of them, though nobody has pressed Stop. */
  notReached: (count: number, written: string) =>
    `Nothing was heard of ${articles(count, written)}.`,
  /** Your server names some that may be changed, and none that surely are. */
  unclear: "It isn't clear whether an article was changed",
  notDone: (count: number, written: string) => `${articles(count, written)} could not be changed`,
  retry: (count: string) => `Try the ${count} again`,
  goOn: (count: string) => `Go on with the ${count}`,
  undo: "Undo",
  undone: (count: number, written: string) =>
    count === 0 ? "No article was put back" : `${articles(count, written)} as before again`,
  later: (count: number, written: string) =>
    `${articles(count, written)} changed by somebody else since, and left alone.`,
  /** Beside what Undo has done, where one of several tries got no answer. */
  unsure: "One try got no answer. What it may have changed was not put back.",
  undoFailed: "The old values may not be back yet. Try again.",
};
