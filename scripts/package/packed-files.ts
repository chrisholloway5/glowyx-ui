import { holds } from "./entry-points.ts";

/** The rules for what the npm package holds. Paths are relative to the package's root. */
export type PackageFiles = ReadonlyMap<string, string>;

export interface Manifest {
  bin?: Record<string, string>;
  types?: string;
  exports?: Record<string, string | Record<string, string>>;
}

const DOCUMENTS = ["package.json", "README.md", "LICENSE", "CHANGELOG.md"];
const BUILT = /^dist\/(.+(\.js|\.d\.ts|\.css)|tokens(\.resolver)?\.json)$/;
/** What the package's command runs, as it is. Nobody imports it, so it has no types. */
const COMMAND = /^bin\/[\w-]+\.js$/;
const TEST = /\.(test|spec)\./;

/** One line per problem with the packed files, which map each path to its text. */
export function packedProblems(files: PackageFiles, manifest: Manifest): string[] {
  const problems: string[] = [];

  for (const path of DOCUMENTS) {
    if (!files.has(path)) problems.push(`${path} is missing`);
  }

  const entries = Object.values(manifest.exports ?? {}).flatMap((entry) =>
    typeof entry === "string" ? [entry] : Object.values(entry),
  );
  const commands = Object.values(manifest.bin ?? {});
  for (const entry of new Set([manifest.types ?? "./dist/index.d.ts", ...commands, ...entries])) {
    const path = entry.replace(/^\.\//, "");
    if (!DOCUMENTS.includes(path) && !holds(files.keys(), path)) {
      problems.push(`${path} is missing, and package.json points to it`);
    }
  }

  for (const [path, text] of files) {
    if (COMMAND.test(path) && commands.length > 0) continue;
    if (!DOCUMENTS.includes(path) && (!BUILT.test(path) || TEST.test(path))) {
      problems.push(`${path} should not be there`);
      continue;
    }
    const types = path.replace(/\.js$/, ".d.ts");
    if (types !== path && !files.has(types)) {
      problems.push(`${path} has no ${types} beside it`);
    }
    if (/\.(js|css|d\.ts)$/.test(path) && /[#@]\s*sourceMappingURL=/.test(text)) {
      problems.push(`${path} points to a source map that isn't shipped`);
    }
  }
  return problems;
}
