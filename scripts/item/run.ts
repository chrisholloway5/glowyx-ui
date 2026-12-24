/**
 * `npm run item -- <id>…` runs everything that is checked about these pieces, and nothing about the
 * others. `-- --changed [<base>]` finds the pieces that differ from the base, origin/main by default.
 *
 *   --only <step>,…   only these steps, and the build they need
 *   --pictures        also takes pictures: light, dark, wireframe, on a phone and from right to left
 *   --port <n>        this port and the one after it, instead of any that are free
 *
 * It ends with PASS or FAIL for each piece. Logs, traces and pictures are in
 * node_modules/.cache/glowyx/item/<id>/. docs/adding-a-piece.md says what each step proves.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import { panelLines } from "../docs/panels.ts";
import { type Library, loadLibrary } from "../items/library.ts";
import { ENTRIES, repo } from "../items/load.ts";
import { changedPieces, ownerIn, sourcePath } from "./pieces.ts";
import { type Outcome, problemsOf, stepLines, verdict } from "./report.ts";
import { type Found, type Job, type Step, steps } from "./steps.ts";

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

/** Where this branch left the base, or `undefined` when the clone doesn't have the base. */
function mergeBase(base: string): string | undefined {
  try {
    return git("merge-base", base, "HEAD").trim();
  } catch {
    return undefined;
  }
}

/** Every file that differs from a commit, also those git doesn't know yet. */
function changedSince(commit: string): string[] {
  return `${git("diff", "--name-only", commit)}${git("ls-files", "--others", "--exclude-standard")}`
    .split("\n")
    .filter(Boolean);
}

/** Tells a piece that the base has neither the source nor the entry of. */
function newerThan(library: Library, commit: string | undefined): (item: Item) => boolean {
  if (commit === undefined) return () => false;
  const there = new Set(git("ls-tree", "-r", "--name-only", commit).split("\n"));
  return (item) =>
    ![`${ENTRIES}/${item.id}.ts`, sourcePath(library, item) ?? ""].some((path) => there.has(path));
}

/** Runs the steps, each as soon as those it waits for are done, and tells of each in their order. */
async function runSteps(
  chosen: readonly Step[],
  job: Job,
  tell: (outcome: Outcome) => void,
): Promise<Outcome[]> {
  const running = new Map<string, Promise<Outcome>>();
  for (const step of chosen) {
    const before = step.after.map((name) => running.get(name));
    running.set(
      step.name,
      (async () => {
        const earlier = await Promise.all(before);
        const { name } = step;
        const none = { step: name, seconds: 0, problems: [] };
        const skipped = step.skip?.(job);
        if (skipped) return { ...none, skipped };
        const broken = earlier.find(
          (outcome) => outcome?.step === "build" && outcome.problems.length > 0,
        );
        if (broken) return { ...none, skipped: "the build failed" };
        const started = performance.now();
        const found: Found = await step.run(job).catch((error: unknown) => ({
          problems: [`${name}: ${error instanceof Error ? error.message : String(error)}`],
        }));
        return { step: name, seconds: (performance.now() - started) / 1000, ...found };
      })(),
    );
  }
  const outcomes: Outcome[] = [];
  for (const step of running.values()) {
    const outcome = await step;
    outcomes.push(outcome);
    tell(outcome);
  }
  return outcomes;
}

const title = (item: Item) =>
  `${item.id} (${item.kind === "lib" ? "shared code" : `${item.kind}, ${item.category}`})`;

function chooseSteps(only: string | undefined, pictures: boolean): Step[] | string {
  const names = only?.split(",");
  const unknown = names?.find((name) => !steps.some((step) => step.name === name));
  if (unknown !== undefined) {
    return `There is no step ${unknown}: choose from ${steps.map(({ name }) => name).join(", ")}`;
  }
  const wanted = new Set(
    names ?? steps.map(({ name }) => name).filter((name) => name !== "pictures"),
  );
  if (pictures) wanted.add("pictures");
  const needsBuild = steps.some(
    ({ name, after }) => wanted.has(name) && after.some((step) => /build|shared/.test(step)),
  );
  if (needsBuild) wanted.add("build");
  // What waits for a step that nobody asked for waits for what that one waits for.
  return steps
    .filter(({ name }) => wanted.has(name))
    .map((step) => ({
      ...step,
      after: step.after.flatMap((name) =>
        wanted.has(name) || name !== "shared" ? [name] : ["build"],
      ),
    }));
}

async function run(): Promise<number> {
  const started = performance.now();
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      changed: { type: "boolean", default: false },
      only: { type: "string" },
      pictures: { type: "boolean", default: false },
      port: { type: "string" },
    },
  });
  const chosen = chooseSteps(values.only, values.pictures);
  if (typeof chosen === "string") {
    console.log(chosen);
    return 1;
  }
  if (values.changed ? positionals.length > 1 : positionals.length === 0) {
    console.log("npm run item -- <id>… | --changed [<base>] [--only <step>,…] [--pictures]");
    return 1;
  }

  const base = (values.changed && positionals[0]) || "origin/main";
  const commit = mergeBase(base) ?? (positionals[0] ? undefined : mergeBase("main"));
  const library = await loadLibrary();
  let ids = [...new Set(positionals)];
  if (values.changed) {
    if (commit === undefined) {
      console.log(`There is no ${base} here to compare with: name a branch or a commit`);
      return 1;
    }
    const changed = changedPieces(library, changedSince(commit));
    ids = changed.ids;
    if (changed.leftOut > 0) {
      console.log(`${changed.leftOut} more pieces use what changed: npm test and CI look at them`);
    }
    if (ids.length === 0) {
      console.log(`No piece differs from ${base}`);
      return 0;
    }
  }
  const items = ids.flatMap((id) => library.byId.get(id) ?? []);
  for (const id of ids.filter((id) => !library.byId.has(id))) {
    console.log(`${ENTRIES}/${id}.ts: isn't there, so no piece is called "${id}"`);
    console.log(`FAIL ${id}: files (1 problem) in 0s`);
  }
  if (items.length < ids.length) return 1;

  const folder = join(
    repo,
    "node_modules/.cache/glowyx/item",
    ids.length === 1 ? (ids[0] ?? "") : `${ids.length}-pieces`,
  );
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const port = values.port === undefined ? undefined : Number(values.port);
  const job: Job = { library, items, isNew: newerThan(library, commit), folder, port };

  // One piece is told of as it goes. Several are checked in one run, and told of one by one.
  const [first] = items;
  const alone = items.length === 1;
  if (alone && first) {
    console.log(title(first));
    if (isDrawn(first)) console.log(`  live panel: ${panelLines(first).join("\n  ")}`);
  }
  const outcomes = await runSteps(chosen, job, (outcome) => {
    if (alone) console.log(stepLines(outcome).join("\n"));
    else console.error(`${outcome.step}: ${outcome.skipped ?? `${outcome.seconds.toFixed(1)}s`}`);
  });
  const seconds = (performance.now() - started) / 1000;
  const ownerOf = ownerIn(library);
  const told = items.map((item) => ({
    item,
    own: outcomes.map((outcome): Outcome => {
      if (alone) return outcome;
      const { step } = outcome;
      const skipped = chosen.find(({ name }) => name === step)?.skip?.({ ...job, items: [item] });
      const problems = problemsOf(item.id, ids, outcome.problems, ownerOf);
      return { ...outcome, problems, notes: [], ...(skipped && { skipped }) };
    }),
  }));
  if (!alone) {
    for (const { item, own } of told) {
      console.log([title(item), ...own.flatMap(stepLines)].join("\n"));
    }
  }
  if (outcomes.some(({ problems }) => problems.length > 0)) console.log(`Logs: ${folder}`);
  for (const { item, own } of told) console.log(verdict(item.id, own, seconds));
  return outcomes.some(({ problems }) => problems.length > 0) ? 1 : 0;
}

try {
  process.exitCode = await run();
} catch (error) {
  // An entry that can't be read, or an option nobody knows: said in words, without a stack.
  console.log(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
