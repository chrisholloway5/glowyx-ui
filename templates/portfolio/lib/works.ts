import { type Kind, type Picture, type Project, projects } from "@/content/projects";
import { pageOf } from "@/content/site";

/** What the wall shows of a work. The rest stays on its own page, and off the phone of whoever looks at the wall. */
export interface WallWork {
  id: string;
  title: string;
  kinds: readonly Kind[];
  year: number;
  what: string;
  cover: Picture;
  href: string;
  /** "01" for the oldest, so that each keeps its number when new ones come. */
  number: string;
}

export const wallWorkOf = (project: Project): WallWork => {
  const { id, title, kinds, year, what, cover } = project;
  const number = String(projects.length - projects.indexOf(project)).padStart(2, "0");
  return { id, title, kinds, year, what, cover, number, href: pageOf(project).href };
};
