import { type Kind, kinds } from "@/content/kinds";
import { type ContentFile, kept, readFolder } from "./files";
import type { Stair } from "./stair";

/** A picture and what it shows, for whoever doesn't see it. */
export interface Shown {
  file: string;
  alt: string;
}

export interface Project {
  id: string;
  /** The title of its page: what came of it. */
  title: string;
  /** Its name in lists. */
  name: string;
  /** One line below its name. */
  what: string;
  description: string;
  finished: string;
  year: number;
  kind: Kind;
  place: string;
  /** It stands on the first page. */
  onHome: boolean;
  /** Left out for somebody who doesn't want to be named. */
  customer: string | undefined;
  about: string;
  stair: Stair;
  price: number | undefined;
  picture: Shown;
  /** The wide picture at the top of its page. */
  top: Shown;
  results: { value: string; label: string; basis: string }[];
  facts: { term: string; value: string }[];
  pictures: (Shown & { caption: string | undefined })[];
  file: ContentFile;
}

function shown(file: ContentFile, key: string): Shown | undefined {
  const text = file.maybe(key);
  if (!text) return undefined;
  const [name, alt] = text.split("|").map((part) => part.trim());
  if (!name || !alt) throw file.wrong(key, "a file of public/pictures/, a | and what it shows");
  return { file: name, alt };
}

function readProject(file: ContentFile): Project {
  const finished = file.day("finished");
  const picture = shown(file, "picture");
  if (!picture) throw file.wrong("picture", "it is missing");
  const need = (key: string) => {
    const number = file.maybeNumber(key);
    if (!number) throw file.wrong(key, "a number above 0");
    return number;
  };
  const project: Project = {
    id: file.id,
    title: file.text("title"),
    name: file.text("name"),
    what: file.text("what"),
    description: file.description(),
    finished,
    year: Number(finished.slice(0, 4)),
    kind: file.oneOf("kind", kinds),
    place: file.text("place"),
    onHome: file.maybe("home") === "yes",
    customer: file.maybe("customer"),
    about: file.text("about"),
    stair: {
      steps: need("steps"),
      rise: need("rise"),
      going: need("going"),
      landing: file.maybeNumber("landing"),
    },
    price: file.maybeNumber("price"),
    picture,
    top: shown(file, "top") ?? picture,
    results: file.rows("results", 3).map(([value = "", label = "", basis = ""]) => {
      return { value, label, basis };
    }),
    facts: file.rows("facts", 2).map(([term = "", value = ""]) => ({ term, value })),
    pictures: file.rows("pictures", 2, 3).map(([name = "", alt = "", caption]) => {
      return { file: name, alt, caption };
    }),
    file,
  };
  file.end();
  return project;
}

/** All projects, the last one first. */
export const allProjects = kept(() =>
  readFolder("projects")
    .map(readProject)
    .sort((a, b) => b.finished.localeCompare(a.finished)),
);

/** Those that say `home: yes`, or the last six if none does. */
export function projectsOnHome(): Project[] {
  const all = allProjects();
  const chosen = all.filter(({ onHome }) => onHome);
  return chosen.length > 0 ? chosen : all.slice(0, 6);
}

/** Two more to go on to: the next ones in the list, and after the last the first. */
export function projectsAfter({ id }: Project, count = 2): Project[] {
  const all = allProjects();
  const at = all.findIndex((project) => project.id === id);
  return [...all.slice(at + 1), ...all.slice(0, at)].slice(0, count);
}
