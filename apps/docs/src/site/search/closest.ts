import { rank } from "./rank";
import { folders, loadRows } from "./rows";

export interface ClosestPage {
  title: string;
  href: string;
}

/** Parts of an address that name no page. */
const FRAME = /^(?:docs|components|hooks|blocks|themes|fonts|categories|examples|index\.\w+)$/;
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
  const names = readable(address)
    .split("/")
    .filter((name) => name && !FRAME.test(name))
    .map((name) => name.replace(/\.\w+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2"))
    .reverse();
  for (const name of names) {
    const best = rank(library, name)[0]?.hits[0];
    if (best && best.score >= NEAR) return { title: best.row[1], href: best.href };
  }
}

/** The page that a wrong address most likely meant. Rejects when the lists can't be fetched. */
export async function closestPage(address: string): Promise<ClosestPage | undefined> {
  const rows = await Promise.all(folders.map(loadRows));
  return closestIn(
    { rows: Object.fromEntries(folders.map((name, at) => [name, rows[at]])) },
    address,
  );
}
