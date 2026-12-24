/**
 * Packs packages/ui as npm would and checks the packed file: what it holds, then publint and
 * @arethetypeswrong/cli. Run it after a build: `npm run package:check`.
 *
 * `-- --out <folder>` keeps the checked file there, beside npm's description of it (pack.json).
 * The release workflow stages that same file.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Manifest, packedProblems } from "./packed-files.ts";

const root = join(import.meta.dirname, "..", "..");
const ui = join(root, "packages", "ui");
const { values } = parseArgs({ options: { out: { type: "string" } } });

// npm runs this script from the root folder; INIT_CWD is where the person typed the command.
const keep = values.out && resolve(process.env.INIT_CWD ?? ".", values.out);
const folder = keep || mkdtempSync(join(tmpdir(), "glowyx-package-"));

function run(tool: string, args: string[]): boolean {
  console.log(`\n${tool}`);
  const cli = join(root, "node_modules", tool);
  return spawnSync(process.execPath, [cli, ...args], { stdio: "inherit" }).status === 0;
}

function check(): string[] {
  mkdirSync(folder, { recursive: true });
  // --ignore-scripts: `prepack` would build a second time.
  const pack = spawnSync("npm", ["pack", "--json", "--ignore-scripts"], {
    cwd: ui,
    encoding: "utf8",
    env: { ...process.env, npm_config_pack_destination: folder },
    shell: process.platform === "win32",
  });
  if (pack.status !== 0) return [`npm pack failed: ${pack.stderr.trim()}`];

  const [packed] = Object.values(JSON.parse(pack.stdout)) as {
    filename: string;
    size: number;
    unpackedSize: number;
    files: { path: string }[];
  }[];
  if (!packed) return ["npm pack described no package"];
  writeFileSync(join(folder, "pack.json"), `${JSON.stringify(packed, null, 2)}\n`);
  console.log(
    `${packed.filename}: ${packed.files.length} files, ${packed.size} bytes packed, ${packed.unpackedSize} unpacked`,
  );

  const files = new Map(
    packed.files.map(({ path }) => [path, readFileSync(join(ui, path), "utf8")]),
  );
  const manifest: Manifest = JSON.parse(readFileSync(join(ui, "package.json"), "utf8"));
  const problems = packedProblems(files, manifest);

  const tarball = join(folder, packed.filename);
  if (!run("publint/src/cli.js", ["run", tarball, "--strict"])) problems.push("publint failed");
  // The package is ES modules only, and its stylesheets have no types to find.
  const stylesheets = Object.keys(manifest.exports ?? {}).filter((path) => path.endsWith(".css"));
  const attw = ["--profile", "esm-only", "--exclude-entrypoints", ...stylesheets];
  if (!run("@arethetypeswrong/cli/dist/index.js", [tarball, ...attw])) {
    problems.push("@arethetypeswrong/cli failed");
  }
  return problems;
}

const problems = check();
if (!keep) rmSync(folder, { recursive: true, force: true });
if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  console.error("\nIf files are missing, build first: npm run build");
  process.exit(1);
}
console.log("package ok");
