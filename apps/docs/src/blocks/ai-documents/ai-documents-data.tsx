import type { FileProblem } from "glowyx-ui";
import type { Sample } from "./ai-documents-sample";

/** The words on the page. */
export const text = {
  title: "Ask your files",
  greeting: "Ask, and see where it says so",
  description: "Every answer points to the words in your files that it stands on.",
  /** Always below the box. Keep it: a model can be wrong and sound sure of it. */
  notice:
    "A model writes the answers and can misread a file. Look at the passage before you rely on it.",
};

/** Questions to begin with. A press puts one into the box. */
export const starters = [
  "Which decisions need two thirds?",
  "When can the work on the roof begin?",
  "Where do the houses lose most heat?",
];

/** What may be added. */
export const uploads = { accept: ".pdf,.txt,.md", maxSize: 20_000_000, maxFiles: 50 };

export const locale = "en-GB";
export const timeZone = "Europe/London";
/** The clock of the sample. Leave it out with answers of your own. */
export const now = "2026-06-18T10:30:00Z";

/** The words of controls and states. */
export const labels = {
  skip: "Skip to your question",
  files: "Files",
  add: "Add files",
  all: "Ask in all files",
  tick: (name: string) => `Ask in ${name}`,
  open: (name: string) => `Open ${name}`,
  options: (name: string) => `Options for ${name}`,
  read: "Read it",
  remove: "Take it out",
  removed: (name: string) => `${name} is taken out.`,
  undo: "Undo",
  close: "Close",
  pages: (count: number) => (count === 1 ? "1 page" : `${count} pages`),
  reading: (percent: string) => `Being read, ${percent}`,
  readingBar: (name: string) => `Reading ${name}`,
  failed: "Can't be read.",
  again: "Try again",
  noFiles: "There are no files yet.",
  noFilesHere: "Only who looks after this app can add files.",
  /** The conversation. */
  talk: "Questions and answers",
  asksIn: (ticked: number, all: number) =>
    ticked === all
      ? all === 1
        ? "in 1 file"
        : `in all ${all} files`
      : `in ${ticked} of ${all} files`,
  jump: "Go to the latest answer",
  you: "You",
  assistant: "Assistant",
  said: (who: string) => `${who} said`,
  written: "Written by a model",
  lookedIn: (count: number) => (count === 1 ? "from 1 file" : `from ${count} files`),
  thinking: "Looking through the files",
  news: {
    started: "The answer has begun",
    finished: "The answer is complete",
    stopped: "The answer was stopped",
    failed: "The answer failed",
  },
  status: { pending: "Waiting", running: "Being written", stopped: "Stopped", error: "Failed" },
  stopped: "You stopped this answer",
  broken: "The answer broke off",
  details: "What the server said",
  notice: {
    copy: "Copy it",
    copied: "Copied",
    notCopied: "Not copied",
  },
  /** Under an answer. */
  passages: "The passages it stands on",
  noPassage: "It points to no passage, so take it for no answer from your files.",
  at: (name: string, page?: number) => (page ? `${name}, page ${page}` : name),
  gone: "This file was taken out",
  shut: "This file can't be opened now",
  unsure: "Not there in these words",
  noPage: (page: number) => `There is no page ${page} in this file`,
  citation: {
    source: (mark: string, title: string) => `Passage ${mark}: ${title}`,
    pending: (mark: string) => `Passage ${mark}, still to come`,
    untitled: "Untitled",
  },
  code: {
    copy: "Copy the code",
    copied: "Copied",
    notCopied: "Not copied",
    showAll: (lines: number) => `Show all ${lines} lines`,
    showLess: "Show less",
  },
  actions: "What to do with this answer",
  copy: "Copy the answer",
  copied: "Copied",
  notCopied: "Not copied",
  once: "Answer once more",
  /** The page beside the conversation. */
  reader: "The file",
  back: "Back to the conversation",
  page: (page: number, all: number) => `Page ${page} of ${all}`,
  before: "The page before",
  after: "The next page",
  passage: "The passage:",
  notThere:
    "These words don't stand on this page as the answer gives them. The model may have changed them, so read for yourself.",
  elsewhere: (named: number, page: number) =>
    `The answer names page ${named}. These words stand on page ${page}.`,
  notAPage: (named: number) =>
    `The answer names page ${named}, which this file doesn't have. Here is its first one.`,
  pageOnly: "The answer names only the page, and no words on it.",
  changed: (date: string) =>
    `This file was changed on ${date}, after the answer. What it says now may be something else.`,
  noText: "There is no text of this page to show.",
  /** The box. */
  box: "Your question",
  placeholder: "Ask about your files",
  keys: "Enter sends, Shift and Enter begin a new line.",
  send: "Ask",
  stop: "Stop the answer",
  noneTicked: "Tick at least one file to ask in.",
  /** Said when a question comes back into the box. */
  notSent: "That wasn't sent. Your words are still here.",
  noneReady: "There is no file yet that can be asked.",
  noUploads: "Files can't be added here. Your company has switched that off.",
  /** Why a file wasn't taken. `most` is a size such as "20 MB", or how many. */
  refused: (name: string, problem: FileProblem, most: string) =>
    ({
      type: `${name} is of a kind that can't be read here.`,
      "too-large": `${name} is too large. A file may have ${most} at most.`,
      "too-small": `${name} is empty, or a folder.`,
      "too-many": `${name} is one too many. There can be ${most} files at most.`,
      duplicate: `${name} is there already.`,
    })[problem],
};

export type Labels = typeof labels;

const at = (time: string) => Date.parse(`2026-06-${time}:00Z`);

/** The papers of a housing association, and questions about them. They go when yours come. */
export const sample: Sample = {
  intro: "*This is a sample, written beforehand. No model has read your question.*\n\n",
  missing:
    "None of the ticked files says anything about that. Tick another one, or ask in other words.",
  nearest: (question) =>
    `No model has read “${question}”. This sample only looks for its words, and most of them stand here.[^1]`,
  unreadable: "This sample reads files of plain text only. Your own app can read others.",
  files: [
    {
      id: "statutes",
      name: "Statutes 2024.pdf",
      size: 412_000,
      status: "ready",
      pages: [
        "Statutes of the housing association at Mill Lane\n\nSection 1. The association owns the houses Mill Lane 2 to 16, with the yard and the garden.\n\nSection 2. Whoever rents a flat is a member. Each flat has one vote.",
        "Section 7. Repairs. The association keeps roofs, walls, pipes, doors and windows in good repair. It pays for windows that break by age or in a storm.\n\nSection 8. Damage. Members tell the office of any damage within three days.",
        "Section 12. Meetings. The members meet twice a year. Spending above 20,000 euros needs two thirds of the votes that are cast.\n\nSection 13. Changes to these statutes need two thirds of all votes.",
      ],
    },
    {
      id: "rules",
      name: "House rules.pdf",
      size: 96_000,
      status: "ready",
      changedAt: at("17T15:10"),
      pages: [
        "House rules\n\nIt is quiet from 22:00 to 6:00.\n\nWhoever breaks something in the house pays for it, windows and doors included.\n\nThe bins go out on Monday evening. The laundry is open to all from 7:00 to 20:00.",
      ],
    },
    {
      id: "minutes",
      name: "Minutes of 14 April.pdf",
      size: 208_000,
      status: "ready",
      pages: [
        "Minutes of the meeting of members on 14 April 2026, 19:00, in the laundry\n\nThere are 35 of 48 flats.\n\nItem 2. The accounts of 2025 are agreed without a vote against.",
        "Item 4. New roof for the houses 2 to 8. The roof is from 1961 and lets in water at three places. The meeting agrees to a new roof for 86,000 euros at most, with 31 votes to 4.\n\nItem 5. The next meeting is on 20 October.",
      ],
    },
    {
      id: "quote",
      name: "Quote for the roof.pdf",
      size: 154_000,
      status: "ready",
      pages: [
        "Quote 2026-118: new roof, Mill Lane 2 to 8\n\nTaking off the old tiles: 11,900 euros\n\nNew boards and felt: 27,400 euros\n\nTiles and their laying: 45,020 euros\n\nTogether, with tax: 84,320 euros\n\nThe work takes five weeks and can begin on 3 August. We keep to this price until 31 July 2026.",
      ],
    },
    {
      id: "energy",
      name: "Energy report 2025.pdf",
      size: 1_730_000,
      status: "ready",
      pages: [
        "Energy report 2025\n\nThe houses used 412,000 kWh for heating, 6 percent less than in 2024.",
        "The houses 10 to 16 lose most of their heat through the ceiling of the cellar. To insulate it costs about 18,000 euros and saves about 31,000 kWh a year.",
      ],
    },
    {
      id: "letter",
      name: "Letter from the council (scan).pdf",
      size: 3_900_000,
      status: "failed",
      error: "It is a picture of a page and has no text. Scan it again with text recognition.",
    },
    {
      id: "june",
      name: "Minutes of 9 June.pdf",
      size: 187_000,
      status: "reading",
      progress: 40,
      pages: [
        "Minutes of the board on 9 June 2026\n\nItem 1. The roofers are asked to begin on 3 August.\n\nItem 2. The board asks for two more quotes for the ceiling of the cellar.",
      ],
    },
  ],
  turns: [
    {
      id: "window-1",
      from: "user",
      status: "done",
      createdAt: at("16T09:12"),
      text: "Who pays when a window breaks?",
    },
    {
      id: "window-2",
      from: "assistant",
      status: "done",
      createdAt: at("16T09:12"),
      files: 6,
      text: "That depends on why it breaks. The association pays when a window breaks by age or in a storm.[^1] Whoever breaks one pays for it.[^2] The insurance takes on what is above 500 euros.[^3]",
      passages: [
        {
          index: 1,
          file: "statutes",
          name: "Statutes 2024.pdf",
          page: 2,
          quote: "It pays for windows that break by age or in a storm.",
        },
        {
          index: 2,
          file: "rules",
          name: "House rules.pdf",
          page: 1,
          quote: "Whoever breaks something in the house pays for it, windows and doors included.",
        },
        { index: 3, file: "insurance", name: "Insurance 2023.pdf", page: 4 },
      ],
    },
    {
      id: "roof-1",
      from: "user",
      status: "done",
      createdAt: at("18T06:40"),
      text: "Is the new roof agreed, and what does it cost?",
    },
    {
      id: "roof-2",
      from: "assistant",
      status: "done",
      createdAt: at("18T06:40"),
      files: 5,
      text: "Yes. The meeting on 14 April agreed to it with 31 votes to 4, for 86,000 euros at most.[^1] The quote is below that, at 84,320 euros.[^2] It holds until 31 July.[^3]",
      passages: [
        {
          index: 1,
          file: "minutes",
          name: "Minutes of 14 April.pdf",
          page: 2,
          quote: "The meeting agrees to a new roof for 86,000 euros at most, with 31 votes to 4.",
        },
        {
          index: 2,
          file: "quote",
          name: "Quote for the roof.pdf",
          page: 1,
          quote: "Together, with tax: 84,320 euros",
        },
        {
          index: 3,
          file: "quote",
          name: "Quote for the roof.pdf",
          page: 1,
          quote: "This quote is valid until 31 July 2026.",
        },
      ],
    },
  ],
  answers: [
    {
      when: ["two thirds", "decision"],
      text: "Two of them. Spending above 20,000 euros needs two thirds of the votes that are cast.[^1] A change to the statutes needs two thirds of all votes, whether they are cast or not.[^2]",
      passages: [
        {
          index: 1,
          file: "statutes",
          name: "Statutes 2024.pdf",
          page: 3,
          quote: "Spending above 20,000 euros needs two thirds of the votes that are cast.",
        },
        {
          index: 2,
          file: "statutes",
          name: "Statutes 2024.pdf",
          page: 3,
          quote: "Changes to these statutes need two thirds of all votes.",
        },
      ],
    },
    {
      when: ["roof", "begin"],
      text: "On 3 August. It takes five weeks.[^1]",
      passages: [
        {
          index: 1,
          file: "quote",
          name: "Quote for the roof.pdf",
          page: 1,
          quote: "The work takes five weeks and can begin on 3 August.",
        },
      ],
    },
    {
      when: ["heat", "energy"],
      text: "The houses 10 to 16 lose it through the ceiling of the cellar.[^1] To insulate it costs about 18,000 euros. That is below 20,000, so it doesn't need two thirds of the votes.[^2]",
      passages: [
        {
          index: 1,
          file: "energy",
          name: "Energy report 2025.pdf",
          page: 2,
          quote: "The houses 10 to 16 lose most of their heat through the ceiling of the cellar.",
        },
        {
          index: 2,
          file: "statutes",
          name: "Statutes 2024.pdf",
          page: 3,
          quote: "Spending above 20,000 euros needs two thirds of the votes that are cast.",
        },
      ],
    },
  ],
};
