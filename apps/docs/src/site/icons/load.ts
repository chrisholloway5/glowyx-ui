import { withBasePath } from "../base-path";
import type { Art, CategoryShapes, IconStyle, Shapes } from "./art";
import type { Tags } from "./rows";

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

export const loadTags = () => load<Tags>("tags");

/** The shapes of a style: of one category, from its small file, or of the whole set. */
export async function loadShapes(style: IconStyle, category?: string): Promise<Shapes> {
  if (!category) return load<Shapes>(style);
  const all = await load<CategoryShapes>(`categories/${category}`);
  return Object.fromEntries(Object.entries(all).map(([id, arts]) => [id, arts[style]]));
}

/** One icon in all its styles, if its category is here already. */
export const iconHere = (id: string, category: string) =>
  (here.get(`categories/${category}`) as CategoryShapes | undefined)?.[id];

/** One icon in all its styles. */
export async function loadIcon(
  id: string,
  category: string,
): Promise<Readonly<Record<IconStyle, Art>>> {
  const icon = (await load<CategoryShapes>(`categories/${category}`))[id];
  if (!icon) throw new Error(`No icon "${id}" in ${category}`);
  return icon;
}
