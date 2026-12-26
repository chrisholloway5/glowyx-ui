import type { ContentFile } from "./files";
import { kept, readFolder } from "./files";
import { type Person, personIn } from "./people";
import { allProjects, type Project } from "./projects";

export interface Service {
  id: string;
  name: string;
  what: string;
  description: string;
  order: number;
  includes: string[];
  /** A sum in the currency of content/words.ts, or words. */
  price: { amount: number; from: boolean } | string | undefined;
  /** Who does it, and whom one talks to. */
  ask: Person;
  /** Projects that show it. */
  shown: Project[];
  /** Whether its page has the drawing board for a stair of one's own. */
  hasBoard: boolean;
  file: ContentFile;
}

function readService(file: ContentFile): Service {
  const amount = file.maybeNumber("price");
  const from = file.maybe("from") === "yes";
  const words = file.maybe("priceText");
  const service: Service = {
    id: file.id,
    name: file.text("name"),
    what: file.text("what"),
    description: file.description(),
    order: file.maybeNumber("order") ?? Number.POSITIVE_INFINITY,
    includes: file.names("includes"),
    price: words ?? (amount === undefined ? undefined : { amount, from }),
    ask: personIn(file, "ask"),
    shown: file.names("shown").map((id) => {
      const project = allProjects().find((each) => each.id === id);
      if (!project) throw file.wrong("shown", `there is no content/projects/${id}.md`);
      return project;
    }),
    hasBoard: file.maybe("maker") === "yes",
    file,
  };
  file.end();
  return service;
}

/** All services, by their `order`. */
export const allServices = kept(() =>
  readFolder("services")
    .map(readService)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
);
