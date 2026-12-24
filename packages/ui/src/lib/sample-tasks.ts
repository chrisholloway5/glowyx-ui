import type { PlainDate } from "./date-utils.js";

/**
 * Forty-eight invented tasks of three projects, for the lists, boards and plans of app templates. All
 * of them read the same tasks, so their counts agree. Data only, and no "use client": a server can
 * read it. The days fit `sampleNow` of Sample Series, 18 June 2026.
 */

/** Where a task is. A `dropped` one won't be done, and counts neither as open nor as done. */
export type TaskState = "todo" | "doing" | "review" | "done" | "dropped";
export type TaskPriority = "urgent" | "high" | "normal" | "low";

/** In the order in which work goes through them. */
export const taskStates = [
  "todo",
  "doing",
  "review",
  "done",
  "dropped",
] as const satisfies readonly TaskState[];

/** The most pressing first. */
export const taskPriorities = [
  "urgent",
  "high",
  "normal",
  "low",
] as const satisfies readonly TaskPriority[];

export interface Task {
  id: string;
  /** What people call it: "KIT-12". */
  key: string;
  title: string;
  state: TaskState;
  priority: TaskPriority;
  /** The ids of people. One of them may have left, and no longer be among them. */
  assigneeIds: readonly string[];
  /** The last day on which it is in time. */
  due?: PlainDate | undefined;
  /** In points. Left out where nobody has guessed yet, which isn't 0. */
  estimate?: number | undefined;
  tags: readonly string[];
  projectId: string;
  /** The task it is a step of. */
  parentId?: string | undefined;
  /** The ids of the tasks it waits for. It is free once they are done or dropped. */
  blockedBy?: readonly string[] | undefined;
  commentCount: number;
}

export interface SampleProject {
  id: string;
  /** What the keys of its tasks begin with. */
  key: string;
  name: string;
  description: string;
  leadId: string;
  startsOn: PlainDate;
  dueOn: PlainDate;
}

export const sampleProjects: readonly SampleProject[] = [
  {
    id: "kitchen",
    key: "KIT",
    name: "Kitchen fit-out",
    description: "A new kitchen on the third floor, for a family that goes on living there.",
    leadId: "wilhelmina-rautenbach-oosterhuizen",
    startsOn: "2026-05-11",
    dueOn: "2026-07-14",
  },
  {
    id: "fair",
    key: "FAIR",
    name: "Village fair",
    description: "One Saturday on the green with forty stalls, a band and a tombola.",
    leadId: "ada-berg",
    startsOn: "2026-04-20",
    dueOn: "2026-07-25",
  },
  {
    id: "website",
    key: "WEB",
    name: "Website move",
    description: "The old pages go to a new home, and nobody's bookmark breaks.",
    leadId: "priyanka-venkataraghavan",
    startsOn: "2026-05-04",
    dueOn: "2026-07-07",
  },
];

type Row = [
  title: string,
  state: TaskState,
  priority: TaskPriority,
  assigneeIds: string[],
  due: PlainDate | null,
  estimate: number | null,
  tags: string[],
  commentCount: number,
  /** By the numbers of tasks in the same project. */
  links?: { step?: number; after?: number[] },
];

const ada = "ada-berg";
const wilhelmina = "wilhelmina-rautenbach-oosterhuizen";
const tomasz = "tomasz-wierzbowski";
const kwabena = "kwabena-asiedu";
const elena = "elena-marchettini";
const yusuf = "yusuf-karabagli";
const bo = "bo-ek";
const rosalind = "rosalind-pickersgill";
const marisol = "marisol-ibarguren";
const hemi = "hemi-paraone";
const amelie = "amelie-duchesnay";
const grace = "grace-nabwire";
const linh = "linh-dang";
const priyanka = "priyanka-venkataraghavan";
const danylo = "danylo-verbytskyi";
const layla = "layla-haddadin";
const haruka = "haruka-minamide";
const mateus = "mateus-queirolo";
/** Nobody of the sample people: an account that has been deleted. */
const gone = "deleted-account";

// Uneven on purpose. Five of the kitchen's tasks are being done and none waits for a review, one task
// has steps, one a very long title, one no day and no estimate, and one is with somebody who left.
const kitchen: Row[] = [
  ["Measure the old kitchen", "done", "high", [tomasz], "2026-05-18", 2, ["survey"], 2],
  ["Agree the layout with the family", "done", "high", [ada, elena], "2026-05-22", 3, ["plan"], 9],
  ["Order the cabinets", "done", "urgent", [ada, elena], "2026-05-26", 1, ["orders"], 4],
  ["Take out the old kitchen", "done", "normal", [tomasz, kwabena], "2026-06-05", 5, ["site"], 3],
  ["Have the rubble taken away", "done", "low", [kwabena], "2026-06-08", 2, ["site"], 0],
  ["Move the water pipes", "done", "high", [yusuf], "2026-06-12", 5, ["plumbing"], 6],
  ["Pull the new cables", "doing", "high", [bo], "2026-06-17", 5, ["electrics"], 3],
  ["Book the electrical inspection", "doing", "urgent", [ada], "2026-06-15", 1, ["electrics"], 1],
  [
    "Plaster the walls",
    "todo",
    "normal",
    [kwabena],
    "2026-06-22",
    5,
    ["site"],
    0,
    { after: [7, 8] },
  ],
  [
    "Choose the colour of the doors",
    "doing",
    "normal",
    [ada, wilhelmina],
    "2026-06-18",
    1,
    ["plan"],
    12,
  ],
  ["Level the floor", "doing", "normal", [tomasz], "2026-06-19", 3, ["site"], 1],
  [
    "Fit the wall units",
    "doing",
    "high",
    [tomasz, elena],
    "2026-06-24",
    8,
    ["cabinets"],
    7,
    { after: [9] },
  ],
  [
    "Check what each wall can carry",
    "done",
    "normal",
    [tomasz],
    "2026-06-10",
    1,
    [],
    0,
    { step: 12 },
  ],
  ["Buy the right fixings", "done", "normal", [tomasz], "2026-06-12", 1, [], 0, { step: 12 }],
  ["Sort the units by wall", "done", "low", [elena], "2026-06-16", 1, [], 0, { step: 12 }],
  ["Put up the rail", "todo", "normal", [tomasz], "2026-06-23", 1, [], 0, { step: 12, after: [9] }],
  [
    "Hang the units and level them",
    "todo",
    "normal",
    [tomasz],
    "2026-06-24",
    3,
    [],
    0,
    { step: 12, after: [16] },
  ],
  [
    "Screw the units to each other",
    "todo",
    "low",
    [elena],
    "2026-06-24",
    1,
    [],
    0,
    { step: 12, after: [17] },
  ],
  [
    "Fit the base units",
    "todo",
    "high",
    [elena],
    "2026-06-30",
    8,
    ["cabinets"],
    2,
    { after: [11] },
  ],
  [
    "Have the worktop measured, cut and carried up three floors through a staircase that is 4 cm too narrow for it",
    "todo",
    "normal",
    [wilhelmina],
    "2026-07-03",
    3,
    ["orders", "stone"],
    5,
    { after: [19] },
  ],
  [
    "Connect the oven and the hob",
    "todo",
    "high",
    [bo],
    "2026-07-07",
    2,
    ["electrics"],
    0,
    { after: [7, 20] },
  ],
  [
    "Tile the splashback",
    "todo",
    "normal",
    [kwabena],
    "2026-07-09",
    3,
    ["site"],
    0,
    { after: [20] },
  ],
  ["Build in a wine fridge", "dropped", "low", [], null, null, ["orders"], 8],
  [
    "Walk through it with the family",
    "todo",
    "normal",
    [ada, elena],
    "2026-07-14",
    1,
    ["plan"],
    0,
    { after: [21, 22] },
  ],
];

const fair: Row[] = [
  ["Reserve the village green", "done", "high", [ada, rosalind], "2026-04-30", 1, ["permits"], 2],
  ["Ask the council to close the road", "review", "urgent", [ada], "2026-06-18", 2, ["permits"], 6],
  [
    "Find a band that can play without electricity",
    "done",
    "normal",
    [marisol],
    "2026-05-29",
    3,
    ["music"],
    11,
  ],
  ["Hire two tents and forty tables", "done", "high", [hemi], "2026-06-10", 2, ["equipment"], 1],
  ["Write to the stallholders", "doing", "high", [ada, grace], "2026-06-18", 2, ["stalls"], 4],
  ["Draw a plan of the stalls", "doing", "normal", [amelie, ada], "2026-06-16", 3, ["stalls"], 5],
  ["Print the posters", "todo", "normal", [amelie, ada], "2026-06-26", 1, ["posters"], 0],
  ["Find twelve helpers for the tombola", "todo", "normal", [gone], "2026-07-03", 3, ["people"], 2],
  ["Arrange first aid", "todo", "urgent", [grace, ada], "2026-06-29", 2, ["permits", "people"], 1],
  ["Borrow a generator", "done", "low", [hemi], "2026-06-12", 1, ["equipment"], 0],
  ["Decide what happens if it rains", "todo", "high", [ada], "2026-06-25", 2, ["plan"], 3],
  ["Let balloons fly from the church tower", "dropped", "low", [marisol], null, 2, ["plan"], 14],
];

const website: Row[] = [
  ["List every page of the old site", "done", "high", [linh], "2026-05-15", 3, ["content"], 1],
  ["Decide which pages stay", "done", "high", [priyanka, ada], "2026-05-29", 2, ["content"], 16],
  ["Set up the new server", "done", "normal", [danylo], "2026-06-05", 5, ["server"], 2],
  ["Move the texts", "doing", "high", [linh, layla], "2026-06-26", 13, ["content"], 7],
  [
    "Check that we may use every picture",
    "review",
    "normal",
    [haruka, ada],
    "2026-06-18",
    2,
    ["pictures"],
    3,
  ],
  [
    "Send the old addresses to the new pages",
    "todo",
    "high",
    [danylo],
    "2026-06-30",
    3,
    ["server"],
    4,
    { after: [4] },
  ],
  ["Write the contact page again", "todo", "normal", [ada], "2026-06-18", 1, ["content"], 0],
  ["Try the forms on a phone", "todo", "normal", [mateus], "2026-07-01", 2, ["tests"], 0],
  [
    "Go through it with a screen reader",
    "todo",
    "high",
    [layla, ada],
    "2026-07-02",
    5,
    ["tests"],
    1,
    { after: [4] },
  ],
  ["Ask who still reads the newsletter", "todo", "low", [ada], null, null, ["content"], 0],
  ["Open it over a slow connection", "todo", "low", [mateus], "2026-07-02", 1, ["tests"], 0],
  [
    "Switch over on a quiet morning",
    "todo",
    "urgent",
    [danylo, priyanka],
    "2026-07-07",
    2,
    ["server"],
    2,
    { after: [6, 8, 9] },
  ],
];

const rows: Readonly<Record<string, readonly Row[]>> = { kitchen, fair, website };

/** Project by project, by their numbers. A task with a `parentId` is a step of another one. */
export const sampleTasks: readonly Task[] = sampleProjects.flatMap((project) => {
  const idOf = (number: number) => `${project.key}-${number}`.toLowerCase();
  return (rows[project.id] ?? []).map(
    ([title, state, priority, assigneeIds, due, estimate, tags, commentCount, links], at) => ({
      id: idOf(at + 1),
      key: `${project.key}-${at + 1}`,
      title,
      state,
      priority,
      assigneeIds,
      ...(due !== null && { due }),
      ...(estimate !== null && { estimate }),
      tags,
      projectId: project.id,
      ...(links?.step !== undefined && { parentId: idOf(links.step) }),
      ...(links?.after && { blockedBy: links.after.map(idOf) }),
      commentCount,
    }),
  );
});
