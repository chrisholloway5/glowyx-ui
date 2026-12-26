import { BookOpenIcon, CalendarDaysIcon, PenLineIcon, ScaleIcon } from "lucide-react";
import type { ReactNode } from "react";

/** The words on the page. */
export const text = {
  title: "What shall we work on?",
  description: "Ask in your own words, or finish one of the sentences below.",
  /** Always below the box. Keep it: a model can be wrong and sound sure of it. */
  notice:
    "A model writes the answers. It can be wrong and still sound sure, so check what matters.",
};

export interface Kind {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Beginnings to finish. What stands in `[square brackets]` is a blank. */
  sentences: readonly string[];
}

/** What people come for, each with a few sentences to finish. */
export const kinds: readonly Kind[] = [
  {
    id: "write",
    label: "Write",
    icon: <PenLineIcon />,
    sentences: [
      "Write a notice for the door: [what happens] on [day].",
      "Turn these notes into a letter to [whom]: [notes]",
      "Shorten this text to [number] sentences: [text]",
    ],
  },
  {
    id: "plan",
    label: "Plan",
    icon: <CalendarDaysIcon />,
    sentences: [
      "Plan a reading hour for [number] children aged [age].",
      "Make a rota for [number] people, open from [hour] to [hour].",
      "List what has to be ready before [event].",
    ],
  },
  {
    id: "explain",
    label: "Explain",
    icon: <BookOpenIcon />,
    sentences: [
      "Explain [word] so that a ten-year-old understands it.",
      "Say in plain words what this sentence means: [sentence]",
      "Which steps does it take to [task]?",
    ],
  },
  {
    id: "compare",
    label: "Compare",
    icon: <ScaleIcon />,
    sentences: [
      "Compare [book] with [other book] for a reading group.",
      "What speaks for [idea], and what against it?",
      "Which of these fits best for [purpose]: [list]",
    ],
  },
];

export interface Recent {
  title: string;
  href: string;
  /** When something last happened in it: an ISO text with its zone, or milliseconds. */
  date: string | number;
}

/** The conversations to go on with, the newest first. Without any, nothing stands there. */
export const recents: readonly Recent[] = [
  { title: "Rota for the summer holidays", href: "/chat/rota", date: "2026-06-18T07:40:00Z" },
  { title: "Letter to the parents' council", href: "/chat/letter", date: "2026-06-17T13:05:00Z" },
  { title: "Three books about the sea", href: "/chat/sea", date: "2026-06-15T09:20:00Z" },
];

/** Where all conversations are. `null` for none. */
export const all: { label: string; href: string } | null = {
  label: "All conversations",
  href: "/chat",
};

/** What the sample answers to every question. */
export const sample =
  "This is a sample, written beforehand. No model has read your question, and it stayed on this page. Once this app has an assistant, its answer comes here.";

export const locale = "en-GB";
export const timeZone = "Europe/London";
/** The clock of the sample. Leave it out with conversations of your own. */
export const now = "2026-06-18T10:30:00Z";

/** The words of controls and states. */
export const labels = {
  box: "Your question",
  placeholder: "Ask something",
  /** Said when a question comes back into the box. */
  notSent: "That wasn't sent. Your words are still here.",
  keys: "Enter sends, Shift and Enter begin a new line.",
  send: "Ask",
  stop: "Stop the answer",
  kinds: "Kinds of work",
  loading: "The sentences are on their way",
  /** Said before the name of a blank, for people who don't see that it is one. */
  blank: "to fill in:",
  /** Said when a question is sent that still has a blank. */
  stillOpen: (blank: string) =>
    `“${blank}” is still to fill in. Write it, or press Enter once more to ask as it stands.`,
  recents: "Carry on",
  notNow: "Your words stay in the box until then.",
  retryIn: (seconds: number) =>
    seconds < 60 ? `${seconds} s left` : `${Math.ceil(seconds / 60)} min left`,
  ready: "You can ask now",
  /** The conversation of the sample. */
  conversation: "Conversation",
  you: "You",
  assistant: "Assistant",
  said: (who: string) => `${who} said`,
  written: "Written by a model",
  news: {
    started: "The answer has begun",
    finished: "The answer is complete",
    stopped: "The answer was stopped",
    failed: "The answer failed",
  },
  status: { stopped: "You stopped this answer", running: "Being written", pending: "Waiting" },
  jump: "Go to the latest answer",
};

export type Labels = typeof labels;
