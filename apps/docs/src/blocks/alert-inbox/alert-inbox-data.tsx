import type { Alert, Person } from "./alert-inbox-rules";

export const locale = "en-US";

export const text = {
  title: "Alarms",
};

export const me: Person = { id: "sam", name: "Sam Okafor" };

export const people: readonly Person[] = [
  me,
  { id: "dana", name: "Dana Ruiz" },
  { id: "lee", name: "Lee Chen" },
];

export const causes: readonly { id: string; label: string }[] = [
  { id: "fixed", label: "Fixed" },
  { id: "change", label: "Caused by a planned change" },
  { id: "false", label: "False alarm" },
];

export const sleeps: readonly { minutes: number; label: string }[] = [
  { minutes: 15, label: "15 minutes" },
  { minutes: 60, label: "1 hour" },
  { minutes: 240, label: "4 hours" },
  { minutes: 1440, label: "1 day" },
];

export const alerts: readonly Alert[] = [
  {
    id: "pay-1",
    key: "payment-errors",
    title: "Payment errors",
    severity: "critical",
    status: "open",
    count: 42,
    firstAt: "2026-12-27T08:12:00Z",
    lastAt: "2026-12-27T08:58:00Z",
    source: "Checkout",
    runbook: "https://example.com/runbooks/payments",
    events: [
      { at: "2026-12-27T08:12:00Z", text: "More than 2 of 100 payments failed." },
      { at: "2026-12-27T08:40:00Z", text: "The bank's service answers slowly." },
    ],
  },
  {
    id: "disk-1",
    key: "disk-nearly-full",
    title: "Disk nearly full",
    severity: "warning",
    status: "open",
    count: 3,
    firstAt: "2026-12-27T06:30:00Z",
    lastAt: "2026-12-27T08:30:00Z",
    owner: { id: "dana", name: "Dana Ruiz" },
    source: "Database",
    events: [{ at: "2026-12-27T06:30:00Z", text: "85 of 100 parts of the disk are used." }],
  },
  {
    id: "cert-1",
    key: "certificate-ends",
    title: "Certificate ends soon",
    severity: "info",
    status: "open",
    count: 1,
    firstAt: "2026-12-26T12:00:00Z",
    lastAt: "2026-12-26T12:00:00Z",
    sleepUntil: "2026-12-28T08:00:00Z",
    source: "Web shop",
    events: [{ at: "2026-12-26T12:00:00Z", text: "It ends in twelve days." }],
  },
  {
    id: "mail-1",
    key: "mail-queue",
    title: "Receipts wait to be sent",
    severity: "warning",
    status: "closed",
    count: 7,
    firstAt: "2026-12-25T17:00:00Z",
    lastAt: "2026-12-25T17:40:00Z",
    owner: me,
    source: "Mail",
    events: [{ at: "2026-12-25T17:40:00Z", text: "The queue is empty again." }],
  },
];

export const labels = {
  tabs: { open: "Open", mine: "Mine", asleep: "Asleep", closed: "Closed" },
  severities: { critical: "Critical", warning: "Warning", info: "Notice" },
  list: (tab: string) => `${tab} alarms`,
  views: "Which alarms",
  choose: (title: string) => `Choose ${title}`,
  times: (count: string) => `${count} times`,
  takenBy: (name: string) => `Taken by ${name}`,
  asleepUntil: "Asleep until",
  woke: "Back from sleep",
  quiet: "Nothing is on fire",
  empty: { mine: "You have taken none", asleep: "None is asleep", closed: "None is closed" },
  more: (count: string) => `Show ${count} more`,
  waiting: (count: number, written: string) =>
    count === 1 ? "Show 1 new alarm" : `Show ${written} new alarms`,
  grave: (title: string) => `Critical: ${title}`,
  arrived: (count: number, written: string) =>
    count === 1 ? "1 new alarm" : `${written} new alarms`,
  tookOver: (name: string, title: string) => `${name} has taken over: ${title}`,
  cameBack: (title: string) => `Back from sleep: ${title}`,
  detail: "The alarm",
  back: "All alarms",
  none: "Choose an alarm to see its course.",
  source: "From",
  first: "First",
  last: "Last",
  came: "Came in",
  owner: "Taken by",
  nobody: "Nobody yet",
  help: "What helps",
  course: "Course",
  take: "Take",
  takeFrom: (name: string) => `Take over from ${name}`,
  give: "Give to",
  sleep: "Sleep",
  close: "Close",
  reopen: "Reopen",
  wake: "Wake",
  person: "Person",
  duration: "For how long",
  cause: "Cause",
  pick: "Choose one",
  note: "Note (if it helps)",
  cancel: "Cancel",
  give2: "Give",
  sleep2: "Put to sleep",
  close2: "Close alarm",
  letters: "Single-key shortcuts",
  lettersHelp: "T takes, S puts to sleep, C closes.",
  done: {
    take: (what: string) => `Taken over: ${what}`,
    give: (what: string) => `Given on: ${what}`,
    sleep: (what: string) => `Asleep: ${what}`,
    wake: (what: string) => `Awake: ${what}`,
    close: (what: string) => `Closed: ${what}`,
    reopen: (what: string) => `Open again: ${what}`,
  },
  many: (written: string) => `${written} alarms`,
  notDone: (why: string) => `Not done. ${why}`,
  failed: "Try again.",
  undo: "Reopen them",
};
