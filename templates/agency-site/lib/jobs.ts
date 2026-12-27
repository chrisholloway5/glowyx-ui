import type { ContentFile } from "./files";
import { kept, readFolder } from "./files";
import { type Person, personIn } from "./people";

const kinds = ["full-time", "part-time", "contractor", "temporary", "intern"] as const;
const spans = ["hour", "month", "year"] as const;

export interface Job {
  id: string;
  title: string;
  description: string;
  /** One line for the list. */
  line: string;
  /** What one does all day: the text of the file. */
  about: string;
  where: string;
  hours: string;
  kind: (typeof kinds)[number];
  starts: string;
  pay: { min: number; max?: number; per: (typeof spans)[number] } | null;
  contract: string | undefined;
  posted: string;
  /** The last day to apply. The day after, the page says that the place is taken. */
  closes: string | undefined;
  /** It is taken, whatever `closes` says. */
  closed: boolean;
  /** Beside whom it stands among the people. */
  beside: string | undefined;
  /** Who reads what comes, as a sentence begins with it: "Ruairi and Hanneke". */
  readers: string;
  ask: Person;
  colleagues: Person[];
  work: { when: string; what: string }[];
  needs: string[];
  wishes: string[];
  file: ContentFile;
}

function readJob(file: ContentFile): Job {
  const [first, ...others] = file.blocks;
  const [words, ...more] = first?.kind === "paragraph" ? first.inside : [];
  if (words?.kind !== "text" || more.length > 0 || others.length > 0) {
    const what = "below its facts stands one paragraph in plain words: what one does all day";
    throw first ? file.wrongIn(others[0] ?? first, what) : file.error(1, what);
  }
  const about = words.text;
  const [low = "", ...rest] = (file.maybe("pay") ?? "").split("|").map((part) => part.trim());
  const per = spans.find((span) => span === rest.at(-1));
  const [min, max] = [Number(low), rest.length > 1 ? Number(rest[0]) : undefined];
  if (low && !(min > 0 && per && (max === undefined || max >= min)))
    throw file.wrong("pay", "from | to | hour, month or year, such as 3350 | 3900 | month");
  const job: Job = {
    id: file.id,
    title: file.text("title"),
    description: file.description(),
    line: file.text("line"),
    about,
    where: file.text("where"),
    hours: file.text("hours"),
    kind: file.oneOf("kind", kinds),
    starts: file.text("starts"),
    pay: low && per ? { min, ...(max !== undefined && { max }), per } : null,
    contract: file.maybe("contract"),
    posted: file.day("posted"),
    closes: file.maybeDay("closes"),
    closed: file.is("closed"),
    beside: file.maybe("beside") && personIn(file, "beside").id,
    readers: file.text("readers"),
    ask: personIn(file, "ask"),
    colleagues: file.names("with").map((id) => personIn(file, "with", id)),
    work: file.rows("work", 2).map(([when = "", what = ""]) => ({ when, what })),
    needs: file.lines("needs"),
    wishes: file.lines("wishes"),
    file,
  };
  file.end();
  return job;
}

/** All jobs, the newest first, also those that are taken: links to them are still around. */
export const allJobs = kept(() =>
  readFolder("jobs")
    .map(readJob)
    .sort((a, b) => b.posted.localeCompare(a.posted) || a.title.localeCompare(b.title)),
);
