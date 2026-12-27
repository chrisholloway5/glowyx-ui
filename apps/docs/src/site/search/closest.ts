import type { Width } from "../picture-src";
import { rank } from "./rank";
import { folders, loadRows } from "./rows";

export interface ClosestPage {
  title: string;
  href: string;
  /** Its picture, for `pictureSrc`, when one has been taken. */
  picture?: { id: string; width?: Width };
}

/** Parts of an address that name no page. */
const FRAME =
  /^(?:docs|components|hooks|blocks|templates|themes|fonts|categories|examples|index\.\w+)$/;
/** What a name has to be worth to be meant by an address. */
const NEAR = 45;

/** An address as people read it. One that nobody can read stays as it is. */
function readable(address: string): string {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
}

/** The page whose name is nearest to an address, among those that search knows. */
export function closestIn(
  library: Parameters<typeof rank>[0],
  address: string,
): ClosestPage | undefined {
  const parts = readable(address).split("/");
  // A drawing has no address of its own: "/blocks/sing-in/" doesn't mean a bird.
  const { icons, ...others } = library.rows;
  const rows = parts.includes("icons") ? { icons } : others;
  const names = parts
    .filter((name) => name && !FRAME.test(name))
    .map((name) => name.replace(/\.\w+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2"))
    .reverse();
  for (const name of names) {
    const best = rank({ ...library, rows }, name)[0]?.hits[0];
    if (!best || best.score < NEAR) continue;
    const { row, folder, href } = best;
    const [id, title, , , flags] = row;
    const picture =
      folder === "blocks" || folder === "templates" ? { id, width: 1280 as const } : { id };
    return { title, href, ...(flags.includes("p") && { picture }) };
  }
}

/** The page that a wrong address most likely meant. Rejects when the lists can't be fetched. */
export async function closestPage(address: string): Promise<ClosestPage | undefined> {
  const drawings = readable(address).split("/").includes("icons");
  const wanted = folders.filter((name) => (name === "icons") === drawings);
  const rows = await Promise.all(wanted.map(loadRows));
  return closestIn(
    { rows: Object.fromEntries(wanted.map((name, at) => [name, rows[at]])) },
    address,
  );
}
