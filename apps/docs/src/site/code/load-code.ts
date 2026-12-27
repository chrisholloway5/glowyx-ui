import { type RegistryItem, targetPath, withDefaultAliases } from "../../content/copied-file.ts";
import { withBasePath } from "../base-path";
import { type CodeFile, type CopiedInks, type OurCode, partsOf } from "./code-file";
import { isWhole, type PackedRuns, type Runs, unpack } from "./runs";

const kept = new Map<string, Promise<unknown>>();

/** A file of ours. It is fetched once in a visit, and again only after it failed. */
function fetched<Held>(address: string): Promise<Held> {
  let held = kept.get(address);
  if (!held) {
    held = fetch(withBasePath(address)).then((answer) => {
      if (!answer.ok) throw new Error(`${address} answers ${answer.status}`);
      return answer.json();
    });
    kept.set(address, held);
    held.catch(() => kept.delete(address));
  }
  return held as Promise<Held>;
}

/** A copied file: its text is the registry's, with the paths that the CLI writes, and its colours are ours. */
async function loadCopied(address: string, path: string): Promise<Runs> {
  const [inks, item] = await Promise.all([
    fetched<CopiedInks>(address),
    fetched<RegistryItem>(address.replace("/code/copied/", "/r/")),
  ]);
  const file = item.files.find((each) => targetPath(each.path) === path);
  if (!file) throw new Error(`${item.name} has no ${path}`);
  const text = withDefaultAliases(file.content).trimEnd();
  const packed: PackedRuns = [inks[path] ?? "", text];
  // While a new version goes online one of the two can be older. The text is what somebody copies.
  return isWhole(packed) ? unpack(packed) : [["f", text]];
}

/** The coloured text of a file. */
export async function loadCode(file: CodeFile): Promise<Runs> {
  const [address, part] = partsOf(file);
  if (address.startsWith("/code/copied/")) return loadCopied(address, part);
  const packed = (await fetched<OurCode>(address))[part];
  if (!packed) throw new Error(`${address} has no ${part}`);
  return unpack(packed);
}
