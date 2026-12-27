import type { ModelPickerModel } from "glowyx-ui";
import {
  CalendarDaysIcon,
  FilesIcon,
  FileX2Icon,
  type LucideIcon,
  MailIcon,
  SearchIcon,
} from "lucide-react";

export type Permission = "always" | "ask" | "never";

/** What one person has set. */
export interface AssistantSettings {
  /** Whether it is there for them at all. */
  isOn: boolean;
  /** What it should know about them, in their own words. */
  about: string;
  /** How it should answer. */
  manner: string;
  /** The id of the model that answers. */
  model: string;
  /** Whether it may keep something new out of the chats. */
  remembers: boolean;
  /** By the id of the tool. One that is missing asks each time. */
  tools: Readonly<Record<string, Permission>>;
}

/** One thing that it remembers. */
export interface Memory {
  id: string;
  /** All of it: what isn't shown here must not be remembered either. */
  text: string;
  /** The moment at which it was learned. */
  at: string;
  /** The chat it came from. `null` once that is deleted. */
  chat: { title: string; href: string } | null;
}

export interface AssistantModel extends ModelPickerModel {
  /** What it costs, in a sentence. */
  cost: string;
}

export interface AssistantTool {
  id: string;
  name: string;
  /** What it does, and with what. */
  text: string;
  icon: LucideIcon;
  /** It deletes, sends or pays. Then "Always" isn't offered, whatever was saved. */
  isRisky?: boolean;
}

export const settings: AssistantSettings = {
  isOn: true,
  about: "I run a studio of nine people. We plan quays, boathouses and footbridges.",
  manner: "Answer briefly, in British English.",
  model: "quick-3",
  remembers: true,
  tools: { calendar: "ask", search: "always", files: "always", delete: "ask", mail: "never" },
};

export const memories: readonly Memory[] = [
  {
    id: "fridays",
    text: "You don’t work on Fridays, and want no meetings before ten.",
    at: "2026-06-09T09:12:00Z",
    chat: { title: "A week in June", href: "#a-week-in-june" },
  },
  {
    id: "clients",
    text: "What you ask it to write is mostly for clients, and not for engineers.",
    at: "2026-06-02T14:40:00Z",
    chat: { title: "Letter about the quay wall", href: "#letter-about-the-quay-wall" },
  },
  {
    id: "metres",
    text: "You want lengths in metres, never in feet.",
    at: "2026-05-21T08:05:00Z",
    chat: { title: "Boathouse roof, first sums", href: "#boathouse-roof" },
  },
  {
    id: "wilhelmina",
    text: "Wilhelmina reads every plan before it goes to a client.",
    at: "2026-05-07T15:31:00Z",
    chat: { title: "Who signs what", href: "#who-signs-what" },
  },
];

/** In the order in which you want people to choose. */
export const models: readonly AssistantModel[] = [
  {
    id: "quick-3",
    name: "Quick 3",
    description: "Answers at once. For questions and short texts.",
    cost: "Part of your plan, as often as you like.",
  },
  {
    id: "thorough-3",
    name: "Thorough 3",
    description: "Takes its time. For long plans and sums.",
    cost: "Part of your plan, 50 answers a day. After that Quick 3 answers.",
  },
  {
    id: "thorough-3-long",
    name: "Thorough 3 with long memory",
    description: "Reads a whole folder at once.",
    cost: "Only in the Company plan.",
    disabled: true,
    disabledReason: "Needs the Company plan",
  },
];

export const tools: readonly AssistantTool[] = [
  {
    id: "calendar",
    name: "Your calendar",
    text: "Looks for a free hour. It changes nothing.",
    icon: CalendarDaysIcon,
  },
  {
    id: "search",
    name: "Search on the web",
    text: "What it searches for leaves Tolmere.",
    icon: SearchIcon,
  },
  {
    id: "files",
    name: "Files in your plans",
    text: "Reads what you can open yourself, and nothing else.",
    icon: FilesIcon,
  },
  {
    id: "delete",
    name: "Change and delete files",
    text: "Only files that you may change yourself.",
    icon: FileX2Icon,
    isRisky: true,
  },
  {
    id: "mail",
    name: "Send mail in your name",
    text: "Goes to whoever you name in the chat.",
    icon: MailIcon,
    isRisky: true,
  },
];

/** Sentences to take, each with a short name for its button. */
export const examples: readonly { name: string; text: string }[] = [
  { name: "Ask before guessing", text: "Ask me before you guess." },
  { name: "Show the steps", text: "Show how you got to a number." },
  { name: "Lists for steps", text: "Write steps as a list." },
  { name: "Say when unsure", text: "Say so when you aren’t sure." },
];

/** What "Try it" asks. */
export const question = "What is left to do on the footbridge?";

/** How long each of the two texts may be. */
export const maxLength = 600;

/** The language of the dates, and whose clock they go by. */
export const locale = "en-US";
export const timeZone = "Europe/London";

export const labels = {
  onOff: "The assistant",
  onOffText: "It answers questions about your plans, and helps you write.",
  isOn: "Use the assistant",
  whenOn: "It works only when you write to it.",
  whenOff:
    "It answers nothing and reads nothing. Turn it on again whenever you like: your settings stay.",
  whenLocked: "It answers nothing and reads nothing.",

  instructions: "Instructions",
  instructionsText: "They stand above every new chat of yours. Nobody else sees them.",
  about: "What it should know about you",
  manner: "How it should answer",
  examples: "Sentences to take",
  tooLong: (max: number) => `At most ${max} characters.`,
  limit: (max: number) => `Up to ${max} characters`,
  /** How much room a text has left, below nothing once it is too long. */
  left: (count: number) =>
    count < 0 ? `${-count} characters too many` : `${count} characters left`,
  tryIt: "Try it",
  tryItText: "One answer with these words. Nothing is saved by it.",
  /** Over the answer. */
  asked: "You ask",
  answered: "It answers",
  isOlder: "You have changed the words since.",
  notTried: "No answer came. Try again.",

  model: "Model",
  modelText: "Which one answers you.",
  modelName: "Answers come from",
  /** The words of the list of models. */
  picker: {
    title: "Model",
    trigger: (model: string) => `Answers come from ${model}`,
    placeholder: "Choose a model",
    withdrawn: (id: string) => `${id} is switched off`,
    search: "Search models",
    results: (count: number) => (count === 1 ? "1 model" : `${count} models`),
    noResults: "No model is called that.",
    empty: "There are no models.",
    loading: "Loading models",
  },
  /** Without your list of models it can't say what one costs. */
  noCost: "What it costs isn’t known.",
  replaced: (old: string, by: string, day: string) =>
    `${old} was switched off on ${day}. ${by} answers in its place, until you choose another one.`,

  memory: "Memory",
  memoryText: "Everything it remembers about you stands here, in full, with the chat it came from.",
  remembers: "Remember things from my chats",
  remembersOn: "When it keeps something, it says so in the chat.",
  remembersOff: "It keeps nothing new. What stands below stays until you make it forget.",
  remembersLocked: "It keeps nothing while it is off.",
  list: "What it remembers",
  nothing: "It remembers nothing about you.",
  from: "From",
  /** Before the day, after the chat. */
  on: (day: string) => `, ${day}`,
  chatGone: "From a chat that is deleted",
  search: "Search what it remembers",
  clear: "Clear the search",
  found: (count: number) =>
    count === 0 ? "It remembers nothing like that." : count === 1 ? "1 found" : `${count} found`,
  showAll: (count: number) => `Show all ${count}`,
  /** One of them as it is named for a screen reader. */
  thing: (text: string) => `“${text}”`,
  change: (thing: string) => `Change ${thing}`,
  saveIt: "Save",
  forget: "Forget",
  forgetIt: (thing: string) => `Forget ${thing}`,
  forgotten: "Forgotten. It counts from your next message. The chat it came from stays.",
  changedIt: "Changed. It counts from your next message.",
  empty: "Write something, or make it forget this.",
  forgetAll: (count: number) => (count === 1 ? "Forget it" : `Forget all ${count}`),
  askAll: (count: number) =>
    count === 1 ? "Forget the one thing it knows?" : `Forget all ${count} things?`,
  askAllText: "Nobody can bring them back. Your chats stay as they are.",
  cancel: "Cancel",
  forgotAll: "All of it is forgotten. It counts from your next message.",

  tools: "What it may touch",
  toolsText: "“Ask” means that it asks you in the chat, each time, and says what it wants to do.",
  permissions: { always: "Always", ask: "Ask", never: "Never" },
  /** Beside a tool without "Always". */
  risky: "That can’t be taken back, so “Always” isn’t offered.",

  chats: "Use of your chats",
  /** One paragraph each. Write here what is true for you. */
  chatsText: [
    "Your chats train no model, ours or anybody else’s.",
    "Nobody in your workspace can read them. We delete them 90 days after the last message.",
  ],

  /** The words of the form with the instructions. */
  form: {
    save: "Save instructions",
    saved: "Saved. They count from your next message.",
    nothing: "Nothing has changed",
    failed: "No answer came, so they may not be saved. Try again.",
    leaveTitle: "Leave without saving?",
    leaveText: "Your new instructions are lost if you do.",
    stay: "Stay here",
    leave: "Leave",
  },
  /** After a switch, a tool or a model has changed. */
  counts: "Saved. It counts from your next message.",
  isOff: "It is off now.",
  isOnAgain: "It is on again.",

  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  offline: "No answer came, so it may not have changed. Try again.",
  /** When your server asks to be left alone for a while. */
  wait: "That was too often. Wait a while, and try again.",
  retry: "Try again",
  /** What stands there until `actions` are yours. */
  sample: "This is a sample: nothing was changed.",
};
