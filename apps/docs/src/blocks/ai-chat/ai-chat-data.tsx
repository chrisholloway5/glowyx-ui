import type { FileProblem } from "glowyx-ui";
import type { Sample } from "./ai-chat-sample";
import type { Part, Source } from "./ai-chat-types";

/** The words on the page. */
export const text = {
  title: "Assistant",
  greeting: "What do you want to work out?",
  /** Always beside the box. Keep it: a model can be wrong and sound sure of it. */
  notice:
    "A model writes the answers. It can be wrong and still sound sure, so check what matters.",
};

/** Questions to begin with. A press puts one into the box, to be changed before it is sent. */
export const starters = [
  "What has to stand on the label of a rye loaf?",
  "Scale my brioche to 60 buns",
  "Write a sign: closed on Monday for the oven",
];

/** What may go along with a question. `null` for a company that allows no files. */
export const files = {
  accept: ".pdf,.txt,.md,.csv,image/*",
  maxSize: 10_000_000,
  maxFiles: 5,
};

/** Between which one can choose. An empty list shows no choice. */
export const models = [
  { id: "quick", name: "Quick", description: "Answers in a few seconds" },
  { id: "thorough", name: "Thorough", description: "Takes its time, for sums and long texts" },
];

export const locale = "en-GB";
export const timeZone = "Europe/London";
/** The clock of the sample, so that "Yesterday" stays yesterday. Leave it out with chats of your own. */
export const now = "2026-06-18T10:30:00Z";

/** The words of controls and states. */
export const labels = {
  list: "Conversations",
  conversation: "Conversation",
  newChat: "New conversation",
  search: "Search conversations",
  clear: "Clear the search",
  /** Over the days in the list. */
  days: {
    pinned: "Pinned",
    today: "Today",
    yesterday: "Yesterday",
    week: "Previous 7 days",
    month: "Previous 30 days",
    undated: "Older",
  },
  /** What the list writes itself. */
  chats: {
    untitled: "New conversation",
    unread: "Unread",
    pinned: "Pinned",
    status: { running: "An answer is being written" },
    actions: (title: string) => `Options for ${title}`,
    rename: "Rename",
    renameField: (title: string) => `New title for ${title}`,
    renamed: (title: string) => `Renamed to ${title}`,
    renameFailed: (title: string) => `${title} couldn't be renamed`,
    deleted: (title: string) => `${title} deleted`,
    empty: "No conversations yet",
    noResults: (query: string) => `Nothing found for “${query}”`,
    results: (count: number) => (count === 1 ? "1 conversation" : `${count} conversations`),
    loading: "Loading the conversations",
    loadMore: {
      load: "Show older ones",
      loading: "Loading",
      retry: "Try again",
      error: "The older ones didn't load.",
      end: null,
      added: (added: number) => `${added} more`,
    },
  },
  delete: "Delete",
  deleted: (title: string) => `“${title}” is deleted.`,
  undo: "Undo",
  close: "Close",
  skip: "Skip to your question",
  loading: "Loading the conversation",
  /** The menu with all questions of a long conversation. */
  questions: "Questions in this conversation",
  jump: "Go to the latest answer",
  /** Who is speaking. */
  you: "You",
  assistant: "Assistant",
  app: "This page",
  said: (who: string) => `${who} said`,
  /** Said when an answer begins and ends. Not every word of it. */
  news: {
    started: "The answer has begun",
    finished: "The answer is complete",
    stopped: "The answer was stopped",
    failed: "The answer failed",
  },
  status: { pending: "Waiting", running: "Being written", stopped: "Stopped", error: "Failed" },
  thinking: "Reading your question",
  reasoning: {
    thinking: "Thinking it over",
    done: (time: string | null) => (time ? `Thought about it for ${time}` : "Thought about it"),
    stopped: "Stopped thinking",
  },
  tool: {
    status: {
      pending: "Waiting",
      running: "At work",
      waiting: "Waits for you",
      done: "Done",
      error: "Failed",
      stopped: "Stopped",
    },
    input: "What went in",
    output: "What came out",
    noOutput: "Nothing came back",
    showAll: "Show all",
  },
  /** Beside an answer. */
  about: "About this answer",
  written: "Written by a model",
  standsOn: (count: number) => (count === 1 ? "Stands on 1 source" : `Stands on ${count} sources`),
  noSource: "No source: this comes from what the model has learned.",
  gone: "Not there any more",
  sources: {
    newTab: "opens in a new tab",
    more: "Show more",
    less: "Show less",
    quoteOf: (title: string) => `of ${title}`,
  },
  citation: {
    source: (mark: string, title: string) => `Source ${mark}: ${title}`,
    pending: (mark: string) => `Source ${mark}, still to come`,
    untitled: "Untitled",
    newTab: "opens in a new tab",
  },
  code: {
    copy: "Copy the code",
    copied: "Copied",
    notCopied: "Not copied",
    showAll: (lines: number) => `Show all ${lines} lines`,
    showLess: "Show less",
  },
  attached: "Files with this question",
  /** Below an answer. */
  actions: "What to do with this answer",
  copy: "Copy the answer",
  copied: "Copied",
  notCopied: "Not copied",
  again: "Answer once more",
  rate: "Was this answer right?",
  right: "This is right",
  wrong: "Something is wrong",
  markedWrong: "You marked this answer as wrong.",
  reasons: [
    "The facts are wrong",
    "Not what I asked",
    "Out of date",
    "The source says something else",
  ],
  feedback: {
    down: "What is wrong with it?",
    up: "What was good?",
    note: "Anything else? (optional)",
    send: "Send",
    retry: "Try again",
    thanks: "Thank you, it has arrived.",
    failed: "That didn't arrive. What you wrote is still here.",
    close: "Close",
  },
  answers: "Answers to this question",
  answerBefore: "The answer before",
  answerAfter: "The next answer",
  answerOf: (index: number, count: number) => `Answer ${index + 1} of ${count}`,
  /** Your own questions. */
  yours: "What to do with your question",
  edit: "Change the question",
  editHint: "What followed it stays beside it, one press away.",
  save: "Ask again",
  cancel: "Cancel",
  discard: "Press Escape once more to leave it as it was.",
  notSaved: "Not sent. Your words are still here.",
  versions: "Ways you asked it",
  versionBefore: "The way you asked it before",
  versionAfter: "The way you asked it next",
  versionOf: (index: number, count: number) => `Asked in way ${index + 1} of ${count}`,
  /** When an answer isn't whole. */
  notices: {
    stopped: "You stopped this answer",
    error: "The answer broke off",
    limit: "Too many questions for now",
    declined: "The assistant doesn't answer this",
    "cut-off": "The answer reached its greatest length",
    info: "Good to know",
  },
  notice: {
    back: "The connection is back",
    attempt: (count: number) => `Try number ${count}`,
    retryIn: (seconds: number) =>
      seconds < 60 ? `Try again in ${seconds} s` : `Try again in ${Math.ceil(seconds / 60)} min`,
    ready: "You can try again now",
    details: "What the server said",
    copy: "Copy it",
    copied: "Copied",
    notCopied: "Not copied",
    close: "Close",
  },
  goOn: "Go on",
  otherWords: "Ask in other words",
  /** Sent as a question when an answer had reached its greatest length, or broke off. */
  goOnWords: "Go on from where you stopped.",
  tryAgain: "Try again",
  offline: "There is no connection",
  offlineHint: "What you write stays in the box.",
  /** The box. */
  box: "Your question",
  placeholder: "Ask something",
  keys: "Enter sends, Shift and Enter begin a new line.",
  send: "Ask",
  stop: "Stop the answer",
  attach: "Attach files",
  attachHint: "Attach files, or drop or paste them",
  going: "Files that go along",
  remove: (name: string) => `Take ${name} out`,
  retryFile: (name: string) => `Try ${name} again`,
  file: {
    kind: (kind: string) => kind.toUpperCase(),
    processing: "Being read",
    progress: (name: string) => `Reading ${name}`,
    ready: (name: string) => `${name} is ready`,
    failed: "Can't be read",
    failure: (name: string, error: string) => `${name}: ${error}`,
  },
  unreadable: "It can't be read. It may have been moved or changed.",
  /** Why a file wasn't taken. `most` is a size such as "10 MB", or how many. */
  refused: (name: string, problem: FileProblem, most: string) =>
    ({
      type: `${name} is of a kind that can't be read here.`,
      "too-large": `${name} is too large. A file may have ${most} at most.`,
      "too-small": `${name} is empty, or a folder.`,
      "too-many": `${name} is one too many. With a question go ${most} files at most.`,
      duplicate: `${name} is there already.`,
    })[problem],
  noFiles: "Files can't be sent here. Your company has switched that off.",
  /** Said when a question comes back into the box. */
  notSent: "That wasn't sent. Your words are still here.",
  waitForFiles: "A file is still being read. Ask as soon as it is ready.",
  brokenFile: (name: string) => `${name} can't go along. Take it out or try it again, then ask.`,
  model: {
    title: "Way of answering",
    trigger: (name: string) => `Way of answering: ${name}`,
    placeholder: "Choose a way",
    withdrawn: (id: string) => `${id} isn't there any more`,
    search: "Search",
    results: (count: number) => `${count} found`,
    noResults: "Nothing found",
    empty: "There is nothing to choose",
    loading: "Loading",
  },
};

export type Labels = typeof labels;

const at = (time: string) => Date.parse(`2026-06-${time}:00Z`);
const you = (id: string, time: string, words: string) => ({
  id,
  from: "user" as const,
  status: "done" as const,
  createdAt: at(time),
  parts: [{ type: "text" as const, text: words }],
});

const keeping: Source = {
  type: "source",
  index: 1,
  title: "Keeping bread: a sheet for small bakeries",
  href: "https://bread.example/keeping",
  date: "2025-11-03",
  quote: "Rye bread made with sourdough can be eaten for five to seven days.",
};
const stale: Source = {
  type: "source",
  index: 2,
  title: "Why bread goes stale",
  href: "",
  quote: "Bread goes stale fastest just above freezing point, which is where a fridge stands.",
};

const flour = (rye: number, order: number) =>
  `At last week's pace you need about 140 kg of rye flour. There are ${rye} kg left, so order ${order} kg, in sacks of 25 kg.`;

/** What the sample says to the three questions above, and to all others. */
const answers: Sample["answers"] = [
  {
    when: ["label"],
    title: "The label of a rye loaf",
    parts: [
      {
        type: "tool",
        name: "look_up",
        status: "done",
        title: "Looked through the bakery's papers",
        summary: "1 of 14 fits",
        input: { words: ["label", "rye"] },
        output: { found: "Labels and signs, page 2" },
      },
      {
        type: "text",
        text: "Your own sheet names six things for a loaf that is sold packed[^1]:\n\n- the name of the bread\n- what is in it, the most first\n- **rye and wheat in bold**, since both have gluten\n- the weight\n- the day until which it is good\n- your name and address\n\nFor a loaf from the counter a sign with the name, the price and the allergens is enough, says the same page.",
      },
      {
        type: "source",
        index: 1,
        title: "Labels and signs",
        host: "Papers of the bakery, page 2",
        href: "https://bakery.example/papers/labels#page=2",
        quote: "Packed: name, ingredients, allergens in bold, weight, best before, address.",
      },
    ],
  },
  {
    when: ["brioche", "buns"],
    title: "Brioche for 60 buns",
    parts: [
      {
        type: "reasoning",
        status: "done",
        text: "Sixty buns of 80 g are 4.8 kg of dough. The recipe gives 1.6 kg, so three times.",
      },
      {
        type: "text",
        text: "Three times your recipe, for 60 buns of 80 g:\n\n| | Once | Three times |\n|---|---:|---:|\n| Flour | 750 g | 2.25 kg |\n| Butter | 375 g | 1.125 kg |\n| Eggs, without shell | 375 g | 1.125 kg |\n| Sugar | 75 g | 225 g |\n| Salt | 15 g | 45 g |\n| Yeast | 10 g | 30 g |\n\nThat is 4.8 kg. Knead it in two parts: more than 3 kg gets too warm in a small machine.",
      },
    ],
  },
  {
    when: ["sign", "closed"],
    title: "A sign for Monday",
    parts: [
      {
        type: "text",
        text: "Short enough to be read from across the street:\n\n**Closed on Monday.** Our oven gets a new door. From Tuesday at 7 there is bread again.",
      },
    ],
  },
];

const otherwise: readonly Part[] = [
  {
    type: "text",
    text: "Your question stayed on this page. Once this app has an assistant, its answer comes here word by word, and what it stands on comes beside it.",
  },
];

/** Conversations that show each state there is. They go when yours come. */
export const sample: Sample = {
  intro: "*This is a sample, written beforehand. No model has read your question.*\n\n",
  answers,
  otherwise,
  open: "rye",
  chats: [
    {
      id: "rye",
      title: "Rye for Saturday's market",
      updatedAt: at("18T05:21"),
      messages: [
        you(
          "rye-1",
          "18T05:12",
          "40 rye loaves of 900 g for Saturday. How much of everything, and when do I begin?",
        ),
        {
          id: "rye-2",
          from: "assistant",
          createdAt: at("18T05:12"),
          status: "done",
          parts: [
            {
              type: "tool",
              name: "scale_recipe",
              status: "done",
              title: "Worked out the amounts",
              summary: "36 kg of dough",
              input: { loaves: 40, grams: 900, water: "78 %", salt: "2 %" },
              output: { flour: "20 kg", water: "15.6 kg", salt: "0.4 kg" },
            },
            {
              type: "text",
              text: "You need 36 kg of dough. Three tenths of the flour go into the sourdough the evening before.\n\n| | Sourdough | Dough | Together |\n|---|---:|---:|---:|\n| Rye flour | 6 kg | 14 kg | 20 kg |\n| Water | 6 kg | 9.6 kg | 15.6 kg |\n| Salt | none | 0.4 kg | 0.4 kg |\n\n1. **Friday, 17:00:** mix the sourdough and keep it at 26 °C.\n2. **Saturday, 05:00:** mix the dough, let it rest for 40 minutes, weigh 40 pieces.\n3. **Saturday, 06:30:** bake in two rounds of 20.\n\nA piece of 900 g weighs about 790 g once it is baked and cold. If your sign says 900 g, take more dough for each.",
            },
          ],
        },
        you(
          "rye-3",
          "18T05:21",
          "How long do they keep, and can what is left over go into the fridge?",
        ),
        {
          id: "rye-4",
          from: "assistant",
          createdAt: at("18T05:21"),
          status: "done",
          parts: [
            {
              type: "text",
              text: "Five to seven days, in paper or in a bread box.[^1] The fridge is the worst place: bread goes stale fastest just above freezing point.[^2] Slice what is left on Saturday evening and freeze it the same day.",
            },
            keeping,
            stale,
          ],
        },
      ],
    },
    {
      id: "flour-25",
      title: "Flour order",
      updatedAt: at("17T14:20"),
      messages: [
        you("flour-25-1", "17T14:20", "Week 25: 65 kg of rye flour left. What do I order?"),
        {
          id: "flour-25-2",
          from: "assistant",
          createdAt: at("17T14:20"),
          status: "done",
          parts: [{ type: "text", text: flour(65, 75) }],
        },
      ],
    },
    {
      id: "names",
      title: "Names for a loaf with seeds",
      updatedAt: at("17T09:05"),
      messages: [
        you("names-1", "17T09:05", "Ten names for a loaf with pumpkin seeds and linseed."),
        {
          id: "names-2",
          from: "assistant",
          createdAt: at("17T09:05"),
          status: "stopped",
          parts: [{ type: "text", text: "1. Field Loaf\n2. The Seven O'Clock\n3. Pumpkin and" }],
          rest: [{ type: "text", text: " Flax\n4. Dark Crumb\n5. The Long Keeper" }],
        },
      ],
    },
    {
      id: "oven",
      title: "What the oven log says",
      updatedAt: at("16T16:40"),
      messages: [
        you("oven-1", "16T16:40", "Why did the second round get so dark last week?"),
        {
          id: "oven-2",
          from: "assistant",
          createdAt: at("16T16:40"),
          status: "error",
          parts: [
            {
              type: "tool",
              name: "read_log",
              status: "error",
              title: "Read the oven log",
              error: "The file has no entries after 9 June.",
            },
            {
              type: "notice",
              kind: "error",
              text: "Your question is still there.",
              details: "503 Service Unavailable",
            },
          ],
        },
      ],
    },
    {
      id: "coeliac",
      title: "Rye for a guest with coeliac disease",
      updatedAt: at("12T11:10"),
      messages: [
        you(
          "coeliac-1",
          "12T11:10",
          "A guest has coeliac disease and asks whether a little of our rye is all right for her.",
        ),
        {
          id: "coeliac-2",
          from: "assistant",
          createdAt: at("12T11:10"),
          status: "done",
          parts: [
            {
              type: "notice",
              kind: "declined",
              text: "Rye has gluten, and what one person can eat is for her doctor to say.",
            },
          ],
        },
      ],
    },
    {
      id: "flour-24",
      title: "Flour order",
      updatedAt: at("10T14:05"),
      messages: [
        you("flour-24-1", "10T14:05", "Week 24: 40 kg of rye flour left. What do I order?"),
        {
          id: "flour-24-2",
          from: "assistant",
          createdAt: at("10T14:05"),
          status: "done",
          parts: [{ type: "text", text: flour(40, 100) }],
        },
      ],
    },
    {
      id: "allergens",
      title: "Allergens for the whole counter",
      updatedAt: at("04T13:30"),
      messages: [
        you("allergens-1", "04T13:30", "List the allergens of all 34 things on the counter."),
        {
          id: "allergens-2",
          from: "assistant",
          createdAt: at("04T13:30"),
          status: "done",
          parts: [
            {
              type: "text",
              text: "| | Gluten | Milk | Egg | Nuts |\n|---|---|---|---|---|\n| Rye loaf | rye | no | no | no |\n| Brioche | wheat | yes | yes | no |\n| Walnut roll | wheat | no | no | walnut |",
            },
            { type: "notice", kind: "cut-off", text: "31 things are missing." },
          ],
        },
      ],
    },
    {
      id: "flour-23",
      title: "Flour order",
      updatedAt: at("03T14:15"),
      messages: [
        you("flour-23-1", "03T14:15", "Week 23: 90 kg of rye flour left. What do I order?"),
        {
          id: "flour-23-2",
          from: "assistant",
          createdAt: at("03T14:15"),
          status: "done",
          parts: [{ type: "text", text: flour(90, 50) }],
        },
      ],
    },
  ],
};

/** What each conversation begins with, by its id: the second line in the list, which tells names alike apart. */
export const previews: Readonly<Record<string, string>> = Object.fromEntries(
  sample.chats.map(({ id, messages }) => {
    const [first] = messages[0]?.parts ?? [];
    return [id, first?.type === "text" ? first.text : ""];
  }),
);
