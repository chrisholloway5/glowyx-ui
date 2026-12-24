/** Which of our files a piece needs. For the scripts; the docs site reads the same from its lists. */
import { loadLibrary, neededFiles } from "./library.ts";

const needed = neededFiles(await loadLibrary());

/**
 * Every file that a piece needs, itself first, then by path: from packages/ui/src, without an ending,
 * such as "components/ui/button". Throws when no piece has the id.
 */
export function filesOf(id: string): string[] {
  return needed(id);
}
