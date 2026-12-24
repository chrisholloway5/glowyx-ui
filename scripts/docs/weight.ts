/** What the built site weighs. GitHub Pages takes 1 GB, and every piece brings pages of its own. */
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

/** "Published GitHub Pages sites may be no larger than 1 GB." A tenth is left free. */
export const SITE_LIMIT = 900_000_000;

/** How many pieces with a page the library is planned to have. */
export const PLANNED = 2_000;

/**
 * What the folder of one docs page may weigh. With 300 pieces the average had 0.25 MB and the largest
 * 0.76. A page far above them has something in it that belongs in a file of its own.
 */
export const PAGE_LIMIT = 1_500_000;

export interface SiteWeight {
  total: number;
  /** What the site has once, however many pieces there are. */
  shared: number;
  /** Each piece's docs page: the HTML, and its data for a visit from another page. */
  pieces: Map<string, number>;
}

/** Adds up the files of a built site, in bytes. */
export async function siteWeight(out: string): Promise<SiteWeight> {
  const weight: SiteWeight = { total: 0, shared: 0, pieces: new Map() };
  const entries = await readdir(out, { recursive: true, withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile());
  const paths = files.map((entry) => join(entry.parentPath, entry.name)).sort();
  for (const file of paths) {
    const { size } = await stat(file);
    const path = file.slice(out.length + 1).replaceAll("\\", "/");
    weight.total += size;
    const page = /^docs\/[^/]+\/[^/]+(?=\/)/.exec(path)?.[0];
    if (page) weight.pieces.set(page, (weight.pieces.get(page) ?? 0) + size);
    // A template alone on its page, the code of the files, and what the CLI reads.
    else if (!/^(?:blocks|code)\/|^r\/(?!registry\.json$)/.test(path)) weight.shared += size;
  }
  return weight;
}

const megabytes = (bytes: number) => `${Math.round(bytes / 1e6).toLocaleString("en-US")} MB`;

/** One line for each thing that is too heavy. */
export function weightProblems({ total, shared, pieces }: SiteWeight): string[] {
  const problems = [...pieces]
    .filter(([, size]) => size > PAGE_LIMIT)
    .map(
      ([page, size]) =>
        `${page} weighs ${Math.round(size / 1000)} KB, and a page may weigh ${PAGE_LIMIT / 1000} KB: show code with CodeFile, which keeps it out of the page, and large examples in fewer rows`,
    );
  const count = Math.max(PLANNED, pieces.size);
  const planned = shared + ((total - shared) / Math.max(1, pieces.size)) * count;
  if (planned > SITE_LIMIT) {
    problems.push(
      `${count.toLocaleString("en-US")} pieces as heavy as today's ${pieces.size} would make a site of ${megabytes(planned)}, and GitHub Pages takes 1 GB: make the pages lighter`,
    );
  }
  return problems;
}
