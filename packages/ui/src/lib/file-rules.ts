/**
 * What is wrong with a file, as a code, so that a component can say it in words that name the limit,
 * in any language.
 */
export type FileProblem = "type" | "too-large" | "too-small" | "too-many" | "duplicate";

export interface FileRules {
  /** What an input's `accept` holds: endings and types with commas between them. Default: anything. */
  accept?: string | undefined;
  /** The most bytes one file may have. */
  maxSize?: number | undefined;
  /**
   * The fewest bytes one file must have. The default, 1, refuses empty files, and with them a
   * dropped folder where the browser hands it over as a file of 0 bytes.
   */
  minSize?: number | undefined;
  /** The most files there may be, those in `current` included. */
  maxFiles?: number | undefined;
  /** The files chosen before. One of them is a duplicate only if it says when it was last changed. */
  current?:
    | ArrayLike<{ name: string; size: number; lastModified?: number | undefined }>
    | undefined;
}

export interface RefusedFile {
  file: File;
  problem: FileProblem;
}

/**
 * The types of files that Windows often gives no type, or, with Office installed, one of Office's.
 */
const typeOfEnding = new Map([
  ["avif", "image/avif"],
  ["csv", "text/csv"],
  ["heic", "image/heic"],
  ["heif", "image/heif"],
  ["json", "application/json"],
  ["m4a", "audio/mp4"],
  ["markdown", "text/markdown"],
  ["md", "text/markdown"],
  ["mkv", "video/x-matroska"],
  ["mov", "video/quicktime"],
  ["tsv", "text/tab-separated-values"],
  ["webp", "image/webp"],
  ["yaml", "application/yaml"],
  ["yml", "application/yaml"],
]);

/** A type without its parameters. `image/jpg` is no type, but people write it for `image/jpeg`. */
const plainType = (type: string) =>
  type
    .split(";", 1)[0]
    ?.trim()
    .toLowerCase()
    .replace(/^image\/jpg$/, "image/jpeg") ?? "";

/**
 * Whether a file fits an input's `accept`, such as `"image/*,.pdf"`. The browser itself only filters
 * its dialog by it: a drop ignores it, and people can choose "All files". As there, a part that is
 * neither an ending nor a type is ignored, and nothing at all accepts everything.
 */
export function acceptsFile(
  file: Pick<File, "name" | "type">,
  accept: string | undefined,
): boolean {
  const parts = (accept ?? "")
    .toLowerCase()
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part === "*" || /^\.|\//.test(part));
  if (parts.length === 0) return true;

  const name = file.name.toLowerCase();
  const types = [plainType(file.type), typeOfEnding.get(name.split(".").at(-1) ?? "") ?? ""];
  return parts.some((part) => {
    if (part === "*" || part === "*/*") return true;
    if (part.startsWith(".")) return name.endsWith(part);
    if (part.endsWith("/*")) return types.some((type) => type.startsWith(part.slice(0, -1)));
    return types.includes(plainType(part));
  });
}

/**
 * Sorts files that were chosen, dropped or pasted into those that keep the rules and those that
 * don't, each with the first thing that is wrong with it. Of too many files the first ones stay.
 *
 * It reads names, types and sizes, not what is in the files, and anybody can go around it: the server
 * has to check again.
 */
export function checkFiles(
  files: ArrayLike<File>,
  { accept, maxSize, minSize = 1, maxFiles, current }: FileRules = {},
): { accepted: File[]; refused: RefusedFile[] } {
  const accepted: File[] = [];
  const refused: RefusedFile[] = [];
  const known = Array.from(current ?? []);

  const problemOf = (file: File): FileProblem | undefined => {
    if (!acceptsFile(file, accept)) return "type";
    if (maxSize !== undefined && file.size > maxSize) return "too-large";
    if (file.size < minSize) return "too-small";
    const { name, size, lastModified } = file;
    if (
      known.some(
        (other) =>
          other.name === name && other.size === size && other.lastModified === lastModified,
      )
    ) {
      return "duplicate";
    }
    if (maxFiles !== undefined && known.length >= maxFiles) return "too-many";
    return undefined;
  };

  for (const file of Array.from(files)) {
    const problem = problemOf(file);
    if (problem) {
      refused.push({ file, problem });
    } else {
      accepted.push(file);
      known.push(file);
    }
  }
  return { accepted, refused };
}
