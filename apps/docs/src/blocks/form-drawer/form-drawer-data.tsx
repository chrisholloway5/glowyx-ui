export interface Expense {
  id: string;
  what: string;
  /** With a point in every language: "18.40". */
  amount: string;
  /** "2026-11-18" */
  day: string;
  project: string;
  paidBy: string;
  /** The name of the file. */
  receipt?: string | undefined;
  note?: string | undefined;
}

/** What the form holds: nothing is chosen yet where it is `null`. */
export interface ExpenseValues {
  what: string;
  amount: string | null;
  day: string | null;
  project: string | null;
  paidBy: string | null;
  note: string;
}

/** The language of the numbers and dates, and the currency of the amounts. */
export const locale = "en";
export const currency = "EUR";

export const text = {
  title: "Expenses",
  description: "What the crew has paid for, the latest first.",
};

export const projects: readonly string[] = ["The Ferry", "Night Shift", "Office"];
export const people: readonly string[] = ["Ada Berg", "Jonas Keller", "Mira Santos"];

/** From this amount on a receipt is needed. `null` asks for none. */
export const receiptFrom: number | null = 100;

export const expenses: readonly Expense[] = [
  {
    id: "e9",
    what: "Hotel in the harbour, two nights",
    amount: "214.00",
    day: "2026-11-18",
    project: "The Ferry",
    paidBy: "Mira Santos",
    receipt: "hotel.pdf",
  },
  {
    id: "e8",
    what: "Taxi to the pier",
    amount: "18.40",
    day: "2026-11-18",
    project: "The Ferry",
    paidBy: "Jonas Keller",
  },
  {
    id: "e7",
    what: "Batteries",
    amount: "36.90",
    day: "2026-11-17",
    project: "The Ferry",
    paidBy: "Jonas Keller",
  },
  {
    id: "e6",
    what: "Lunch for seven",
    amount: "92.50",
    day: "2026-11-17",
    project: "The Ferry",
    paidBy: "Ada Berg",
  },
  {
    id: "e5",
    what: "Two lamps, for a week",
    amount: "160.00",
    day: "2026-11-14",
    project: "Night Shift",
    paidBy: "Ada Berg",
    receipt: "lamps.pdf",
  },
  {
    id: "e4",
    what: "Gaffer tape",
    amount: "12.80",
    day: "2026-11-13",
    project: "Night Shift",
    paidBy: "Jonas Keller",
  },
  {
    id: "e3",
    what: "Parking",
    amount: "9.00",
    day: "2026-11-13",
    project: "Night Shift",
    paidBy: "Mira Santos",
  },
  {
    id: "e2",
    what: "Printer paper",
    amount: "24.60",
    day: "2026-11-10",
    project: "Office",
    paidBy: "Mira Santos",
  },
  {
    id: "e1",
    what: "Coffee",
    amount: "31.20",
    day: "2026-11-09",
    project: "Office",
    paidBy: "Ada Berg",
  },
];

export const labels = {
  add: "Add expense",
  // The list
  what: "What",
  amount: "Amount",
  day: "Day",
  project: "Project",
  paidBy: "Paid by",
  allProjects: "All projects",
  total: (sum: string, count: number) =>
    `${sum} in ${count === 1 ? "1 expense" : `${count} expenses`}`,
  empty: "No expenses yet",
  emptyText: "Add the first one. The receipt can follow later.",
  noMatches: (project: string) => `Nothing for ${project} yet`,
  showAll: "Show all projects",
  loading: "Loading the expenses",
  notLoaded: "The expenses could not be loaded",
  retry: "Try again",
  // The form
  formLost: "The form could not be loaded. Try again.",
  formTitle: "New expense",
  whatHint: "As you would tell a colleague.",
  choose: "Choose",
  more: "More details",
  receipt: "Receipt",
  receiptHint: (from: string) => `Needed from ${from} on.`,
  note: "Note",
  optional: "(optional)",
  another: "Add another",
  cancel: "Cancel",
  close: "Close",
  submit: "Add",
  // What is missing or wrong
  needsWhat: "Say what it was for.",
  needsAmount: "Say what it cost.",
  needsDay: "Choose the day.",
  needsProject: "Choose a project.",
  needsPerson: "Choose who paid.",
  needsReceipt: (from: string) => `From ${from} on a receipt is needed.`,
  isLater: "This day is still to come.",
  notAdded: "That didn't work. What you typed is still here.",
  // Afterwards
  added: (what: string, amount: string) => `${what}, ${amount} added.`,
  hidden: "The project you look at hides it.",
  show: "Show it",
  undo: "Undo",
  undone: (what: string) => `${what} was taken out again.`,
  notUndone: (what: string) => `${what} could not be taken out. Try again.`,
  // On closing with something in the form
  leave: "Close without adding it?",
  leaveText: "What you typed is lost.",
  leaveAction: "Close",
  stay: "Go on",
  /** The words of the day, and of its buttons. */
  date: {
    changeDate: (day: string) => `Change the day, ${day}`,
    chooseDate: "Choose a day",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    today: "Today",
    empty: "Empty",
    clear: "Clear",
    incomplete: () => "This day isn't complete.",
  },
  /** The words of the file. */
  file: {
    choose: () => "Choose a file",
    replace: "Replace",
    drop: () => "Drop the receipt here",
    release: () => "Let go to add it",
    rules: ({ maxSize }: { maxSize: string | null }) => `A picture or a PDF, up to ${maxSize}`,
  },
};
