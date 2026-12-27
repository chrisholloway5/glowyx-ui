import type { FileProblem } from "glowyx-ui";
import type { Sample } from "./ai-projects-sample";

/** The words on the page. */
export const text = {
  title: "Projects",
  /** While there is no project. */
  emptyTitle: "Keep what belongs together",
  empty:
    "A project holds the chats about one piece of work, with the files and the instructions that go along with each question.",
  /** Always below the box. Keep it: a model can be wrong and sound sure of it. */
  notice: "A model writes the answers and can be wrong. Check what people will rely on.",
};

/** What may be added: endings and types, the most bytes of one, and the bytes that all may have together. */
export const uploads = {
  accept: ".pdf,.txt,.md,.csv,.docx,.xlsx",
  maxSize: 20_000_000,
  room: 50_000_000,
};

/** The most letters that the instructions of a project may have. */
export const instructionsMax = 4000;

export const locale = "en-GB";
export const timeZone = "Europe/London";
/** The clock of the sample. Leave it out with projects of your own. */
export const now = "2026-06-18T10:30:00Z";

/** The words of controls and states. */
export const labels = {
  /** All projects. */
  newProject: "New project",
  searchProjects: "Search projects",
  clear: "Clear the search",
  noProject: (query: string) => `No project has “${query}”.`,
  chatCount: (count: number) => (count === 1 ? "1 chat" : `${count} chats`),
  fileCount: (count: number) => (count === 1 ? "1 file" : `${count} files`),
  people: "People in it",
  morePeople: (count: number) => (count === 1 ? "1 more person" : `${count} more people`),
  away: (count: number) => `Put away (${count})`,
  loading: "The projects are being loaded",
  /** One project. */
  back: "All projects",
  options: "Options for this project",
  change: "Change name and description",
  putAway: "Put away",
  bringBack: "Bring back",
  delete: "Delete",
  isAway: "This project is put away. Everything in it can be read, and nobody can ask in it.",
  lost: "This project isn't there",
  lostHint: "It was deleted, or you can't see it any more.",
  /** The box. */
  box: "Your question",
  placeholder: "Ask in this project",
  /** Said when a question comes back into the box. */
  notSent: "That wasn't sent. Your words are still here.",
  keys: "Enter sends, Shift and Enter begin a new line.",
  send: "Ask",
  /** What goes along with a question. */
  along: "Goes along:",
  alongInstructions: "Instructions",
  alongNothing: "Nothing goes along yet. Write instructions or add files, and they do.",
  alongNot: (count: number) =>
    count === 1
      ? "1 file can't be read yet and stays here."
      : `${count} files can't be read yet and stay here.`,
  /** Its chats. */
  chats: "Chats",
  noChats: "There are no chats yet. Ask something above, and the first one begins.",
  noChatsAway: "There are no chats in it.",
  searchChats: "Search in these chats",
  noChat: (query: string) => `No chat has “${query}”.`,
  found: (count: number) => (count === 1 ? "1 chat found" : `${count} chats found`),
  allChats: (count: number) => `Show all ${count} chats`,
  before: "began with earlier instructions",
  running: "Being answered",
  failed: "The last answer failed",
  chatOptions: (title: string) => `Options for ${title}`,
  moveTo: "Move to",
  takeOut: "Take it out of the project",
  /** The instructions. */
  instructions: "Instructions",
  noInstructions:
    "None yet. Say what this is about, who reads it, how it should sound and what to leave out.",
  write: "Write instructions",
  changeInstructions: "Change the instructions",
  changedOn: (date: string) => `Changed on ${date}`,
  instructionsHint:
    "New chats take them along. Chats that are there already began with the earlier ones.",
  left: ({ left }: { left: number }) =>
    left >= 0 ? `${left} characters left` : `${-left} characters too many`,
  limit: (max: number) => `Up to ${max} characters`,
  tooLong: "They are too long.",
  /** In place of instructions or files that aren't there. */
  none: "None yet.",
  more: "Show all",
  less: "Show less",
  /** The files. */
  files: "Files",
  add: "Add files",
  used: (used: string, room: string) => `${used} of ${room} are used`,
  room: "Room for files",
  allFiles: (count: number) => `Show all ${count} files`,
  reading: "Being read",
  unreadable: "Can't be read.",
  again: "Try again",
  removeFile: (name: string) => `Take ${name} out`,
  noUploads: "Files can't be added here. Your company has switched that off.",
  /** Why a file wasn't taken. `most` is a size such as "20 MB". */
  refused: (name: string, problem: FileProblem, most: string) =>
    ({
      type: `${name} is of a kind that can't be read here.`,
      "too-large": `${name} is too large. A file may have ${most} at most.`,
      "too-small": `${name} is empty, or a folder.`,
      "too-many": `${name} is one too many.`,
      duplicate: `${name} is there already.`,
    })[problem],
  noRoom: (name: string, size: string, left: string) =>
    `${name} has ${size}, and ${left} are left. Take something out first.`,
  /** The people. */
  seenBy: "Who sees it",
  onlyYou: "Only you.",
  seeAll: "Each of them sees every chat and file in here.",
  allPeople: (count: number) => `Show all ${count} people`,
  invite: "Let somebody in",
  /** What has just been done. */
  undo: "Undo",
  close: "Close",
  isOut: (name: string) => `${name} is taken out.`,
  isIn: (name: string, project: string) => `${name} is in ${project} now.`,
  isPutAway: (name: string) => `${name} is put away.`,
  isBack: (name: string) => `${name} is back among your projects.`,
  isDeleted: (name: string) => `${name} is deleted.`,
  /** Said when the page has gone on to something else by then, or where it has no other place for it. */
  notKept: (name: string) => `That didn't work. ${name} is as it was before.`,
  notUndone: "That couldn't be taken back.",
  notMade: (name: string) => `That didn't work. ${name} wasn't made.`,
  /** The windows. */
  detailsTitle: "Name and description",
  name: "Name",
  nameMissing: "Give it a name.",
  description: "What it is about",
  optional: "optional",
  create: "Make the project",
  save: "Save",
  cancel: "Cancel",
  notSaved: "It wasn't saved. Your words are still here: try once more.",
  deleteTitle: (name: string) => `Delete ${name}?`,
  deleteText: (chats: string, files: string, people: number) =>
    `Its ${chats} and ${files} are deleted${people > 1 ? ` for all ${people} people` : ""}, and nobody can bring them back.`,
  putAwayInstead: "Putting it away keeps everything.",
  notDeleted: "It wasn't deleted. Try once more.",
};

export type Labels = typeof labels;

const at = (time: string) => Date.parse(`2026-${time}:00Z`);

/** The projects of some neighbours. They go when yours come. */
export const sample: Sample = {
  openId: "fair",
  unanswered: "Kept in this sample. No model has read it.",
  projects: [
    {
      id: "fair",
      name: "Village fair 2027",
      description: "Stalls, a stage and supper on the green, on Saturday, 5 June 2027.",
      instructions:
        "We are five volunteers who run a village fair for about 900 guests.\n\nWrite plain, friendly English that a ten-year-old can follow. Give prices in euros and times on the 24-hour clock.\n\nWhere a rule of the council decides something, name the rule, and tell us to ask Tom before we rely on it.",
      instructionsAt: at("06-12T17:20"),
      updatedAt: at("06-18T08:05"),
      people: [
        { name: "Mina Sato", initials: "MS", role: "Can change everything" },
        { name: "Tom Okafor", initials: "TO", role: "Can ask and add files" },
        { name: "Ada Berg", initials: "AB", role: "Can read" },
      ],
      chats: [
        {
          id: "stage",
          title: "Order on the stage",
          href: "/chat/stage",
          preview: "Which act should come before the raffle, so that people stay for it?",
          by: "Mina Sato",
          startedAt: at("06-17T18:00"),
          updatedAt: at("06-18T08:05"),
        },
        {
          id: "neighbours",
          title: "Letter to the neighbours",
          href: "/chat/neighbours",
          preview: "Say that the music ends at 23:00, and whom they can call that night.",
          by: "Tom Okafor",
          startedAt: at("06-15T09:10"),
          updatedAt: at("06-17T16:40"),
        },
        {
          id: "power",
          title: "Power for 14 stalls",
          href: "/chat/power",
          preview: "Two of them have a fryer. Is one line of 32 amperes enough?",
          by: "Tom Okafor",
          startedAt: at("06-14T11:30"),
          updatedAt: at("06-15T07:55"),
        },
        {
          id: "noticeboard",
          title: "Letter to the neighbours",
          href: "/chat/noticeboard",
          preview: "Now a short one for the noticeboard, 40 words at most.",
          by: "Mina Sato",
          startedAt: at("06-13T10:00"),
          updatedAt: at("06-13T10:25"),
        },
        {
          id: "rain",
          title: "If it rains",
          href: "/chat/rain",
          preview: "What fits into the barn, and what has to be called off?",
          by: "Mina Sato",
          startedAt: at("06-04T19:15"),
          updatedAt: at("06-10T20:30"),
        },
        {
          id: "fees",
          title: "Fees for the stalls",
          href: "/chat/fees",
          preview: "Compare what we took in 2025 with the towns around us.",
          by: "Ada Berg",
          startedAt: at("05-28T08:00"),
          updatedAt: at("05-29T13:45"),
        },
      ],
      files: [
        { id: "plan", name: "Plan of the green.pdf", size: 1_840_000, status: "ready" },
        {
          id: "council",
          name: "Letter from the council, 3 March.pdf",
          size: 238_000,
          status: "ready",
        },
        { id: "stalls", name: "Stalls and fees 2025.csv", size: 14_000, status: "ready" },
        { id: "budget", name: "Budget 2027.xlsx", size: 88_000, status: "ready" },
        { id: "report", name: "What went wrong in 2025.docx", size: 9_720_000, status: "ready" },
      ],
    },
    {
      id: "newsletter",
      name: "Parish newsletter",
      description: "Eight pages, four times a year. The next one is printed on 1 September.",
      instructions: "Short sentences. No text is longer than 200 words.",
      updatedAt: at("06-16T12:00"),
      people: [
        { name: "Mina Sato", initials: "MS" },
        { name: "Ada Berg", initials: "AB" },
      ],
      chats: [
        {
          id: "cover",
          title: "A headline for the cover",
          href: "/chat/cover",
          preview: "Ten more, and none with a question mark.",
          by: "Ada Berg",
          updatedAt: at("06-16T12:00"),
        },
        {
          id: "interview",
          title: "Questions for the new baker",
          href: "/chat/interview",
          preview: "Which one would she like to be asked?",
          by: "Mina Sato",
          updatedAt: at("06-09T15:10"),
        },
      ],
      files: [{ id: "spring", name: "Spring issue.pdf", size: 6_400_000, status: "ready" }],
    },
    {
      id: "roof",
      name: "New roof for the clubhouse",
      description: "Three quotes, the permit, and who may use the hall meanwhile.",
      instructions: "",
      updatedAt: at("06-02T09:30"),
      people: [{ name: "Mina Sato", initials: "MS" }],
      chats: [
        {
          id: "quotes",
          title: "Three quotes side by side",
          href: "/chat/quotes",
          preview: "Which of them has the scaffold in its price?",
          updatedAt: at("06-02T09:30"),
        },
      ],
      files: [
        { id: "quote-1", name: "Quote 1.pdf", size: 120_000, status: "ready" },
        { id: "quote-2", name: "Quote 2.pdf", size: 144_000, status: "ready" },
        { id: "quote-3", name: "Quote 3.pdf", size: 97_000, status: "ready" },
      ],
    },
    {
      id: "fair-2025",
      name: "Village fair 2025",
      description: "The last one, to look things up.",
      instructions: "",
      updatedAt: at("01-20T18:00"),
      isAway: true,
      people: [
        { name: "Mina Sato", initials: "MS" },
        { name: "Tom Okafor", initials: "TO" },
      ],
      chats: [
        {
          id: "thanks",
          title: "Thanks to all who helped",
          href: "/chat/thanks",
          preview: "A little warmer, and with the names of the bakers.",
          by: "Tom Okafor",
          updatedAt: at("01-20T18:00"),
        },
      ],
      files: [],
    },
  ],
};
