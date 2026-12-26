import { withBasePath } from "../base-path.ts";
import type { NameRow } from "../find-pieces.ts";
import { loadNames, loadTags } from "../icons/load.ts";
import { iconRows } from "../icons/rows.ts";

/** The lists of names: one for each folder of /docs/ with pieces, one for the drawings, one for all other pages. */
export const folders = [
  "components",
  "hooks",
  "templates",
  "blocks",
  "icons",
  "themes",
  "fonts",
  "pages",
] as const;

export type Folder = (typeof folders)[number];

/** What a component's or a hook's page has besides its names. scripts/docs/assets/search.ts writes it. */
export type PartsRow = readonly [
  /** The letters of content/sections.ts. */
  sections: string,
  /** "Slider:max min step;SliderThumb:index" */
  props: string,
  /** The names of parts that have no table of props, with a space between them. */
  parts: string,
  headings: readonly (readonly [id: string, title: string])[],
];

/** By a piece's id. */
export type Parts = Readonly<Record<string, PartsRow>>;
/** By a piece's id, or the address of any other page. */
export type Texts = Readonly<Record<string, string>>;

const asked = new Map<string, Promise<unknown>>();

/** Asks for a file once a visit. One that couldn't be fetched is asked for again the next time. */
function load(name: string): Promise<unknown> {
  let answer = asked.get(name);
  if (!answer) {
    answer = fetch(withBasePath(`/search/${name}.json`)).then((response) => {
      if (!response.ok) throw new Error(`/search/${name}.json: ${response.status}`);
      return response.json();
    });
    asked.set(name, answer);
    answer.catch(() => asked.delete(name));
  }
  return answer;
}

/**
 * The names of all pieces in a folder, for `findPieces`. Those of the drawings are the files of their
 * own pages, and larger than all others together.
 */
export function loadRows(folder: Folder): Promise<readonly NameRow[]> {
  if (folder !== "icons") return load(folder) as Promise<readonly NameRow[]>;
  return Promise.all([loadNames(), loadTags()]).then(([list, tags]) => iconRows(list, tags));
}
export const loadTexts = () => load("texts") as Promise<Texts>;
export const loadParts = () => load("parts") as Promise<Parts>;

/** The address of what a row stands for. */
export function hrefOf(folder: Folder, id: string): string {
  if (folder === "pages") return id;
  return folder === "icons" ? `/docs/icons/?icon=${id}` : `/docs/${folder}/${id}/`;
}
