import { withBasePath } from "../base-path.ts";
import { type Art, type IconStyle, iconStyles, type Shapes } from "./art.ts";
import type { IconList, Tags } from "./rows.ts";

const kept = new Map<string, Promise<unknown>>();
/** What has come, for those who can't wait for a promise. */
const here = new Map<string, unknown>();

/** Fetches a file of public/icons/ once a visit. After a failure the next call tries again. */
function load<T>(file: string): Promise<T> {
  const known = kept.get(file);
  if (known) return known as Promise<T>;
  const answer = fetch(withBasePath(`/icons/${file}.json`)).then((response) => {
    if (!response.ok) throw new Error(`${file} answered ${response.status}`);
    return response.json() as Promise<T>;
  });
  answer.then(
    (content) => here.set(file, content),
    () => kept.delete(file),
  );
  kept.set(file, answer);
  return answer;
}

/** The names of all icons, and what else people call them. Two files, since a list needs the names alone. */
export const loadNames = () => load<IconList>("names");
export const loadTags = () => load<Tags>("tags");
export const namesHere = () => here.get("names") as IconList | undefined;
export const tagsHere = () => here.get("tags") as Tags | undefined;

/** The shapes of one category in one style. */
export const loadShapes = (style: IconStyle, category: string) =>
  load<Shapes>(`${style}/${category}`);
export const shapesHere = (style: IconStyle, category: string) =>
  here.get(`${style}/${category}`) as Shapes | undefined;

type Arts = Readonly<Record<IconStyle, Art>>;

/** One icon in all its styles, if they are here already. */
export function iconHere(id: string, category: string): Arts | undefined {
  const arts = iconStyles.flatMap((style) => {
    const art = shapesHere(style, category)?.[id];
    return art ? [[style, art] as const] : [];
  });
  return arts.length === iconStyles.length ? (Object.fromEntries(arts) as Arts) : undefined;
}

/** One icon in all its styles. */
export async function loadIcon(id: string, category: string): Promise<Arts> {
  await Promise.all(iconStyles.map((style) => loadShapes(style, category)));
  const icon = iconHere(id, category);
  if (!icon) throw new Error(`No icon "${id}" in ${category}`);
  return icon;
}
