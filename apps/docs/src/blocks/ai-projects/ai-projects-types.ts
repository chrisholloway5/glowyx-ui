export interface Person {
  name: string;
  /** What stands in place of a picture. Default: the first letters of the name. */
  initials?: string;
  /** The address of a picture. */
  src?: string;
  /** Such as "Can change everything". */
  role?: string;
}

/** A conversation of a project, as its list shows it. */
export interface ProjectChat {
  id: string;
  title: string;
  /** Where it opens. */
  href: string;
  /** The last thing that somebody asked. It tells two with the same title apart, and the search finds it. */
  preview?: string;
  /** Who began it. Shown where more than one person works. */
  by?: string;
  /** When it began, as a time stamp. One from before the instructions were changed says so. */
  startedAt?: number;
  /** When something was last said in it, as a time stamp. */
  updatedAt: number;
  status?: "running" | "failed";
}

export interface ProjectFile {
  id: string;
  name: string;
  /** In bytes. */
  size: number;
  /** Only one that is `ready` goes along with a question. */
  status: "ready" | "reading" | "failed";
  /** Why it can't be read, and what helps. */
  error?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  /** What the assistant is told before each question. */
  instructions: string;
  /** When they were last changed, as a time stamp. */
  instructionsAt?: number;
  /** The one with the newest words first. */
  chats: readonly ProjectChat[];
  files: readonly ProjectFile[];
  /** Everybody who can see it. */
  people?: readonly Person[];
  updatedAt: number;
  /** Put away: it can be read, and nobody asks in it. */
  isAway?: boolean;
}

export interface Details {
  name: string;
  description: string;
}

/**
 * All that the page has to know and to do. Your projects go in as one of these. Leave out what nobody may do,
 * and its button goes. Whatever gives `unknown` can give a promise: until it is kept the page waits, and
 * with `false` or an error it says that it wasn't.
 */
export interface Space {
  projects: readonly Project[];
  /** The id of the open project, `null` for the list of all. */
  openId: string | null;
  openProject: (id: string | null) => void;
  /** Begins a conversation in a project. Give `false`, or a promise of it, for what couldn't be sent. */
  ask: (project: string, question: string) => unknown;
  /** Makes a project and opens it. */
  createProject?: (details: Details) => unknown;
  changeProject?: (id: string, details: Details) => unknown;
  changeInstructions?: (id: string, instructions: string) => unknown;
  putAway?: (id: string, isAway: boolean) => unknown;
  deleteProject?: (id: string) => unknown;
  /** Opens your own way to let somebody in. */
  invite?: (id: string) => void;
  addFiles?: (project: string, files: readonly File[]) => void;
  removeFile?: (project: string, file: string) => unknown;
  /** Brings one back that was taken out. */
  restoreFile?: (project: string, file: string) => unknown;
  /** Reads one again that has failed. */
  retryFile?: (project: string, file: string) => void;
  /** Moves a conversation into another project, or with `null` out of all of them. */
  moveChat?: (chat: string, from: string | null, to: string | null) => unknown;
}
