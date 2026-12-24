/** The steps of `npm run item`, in the order in which they are printed. */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { pagesOf } from "../../packages/ui/e2e/pieces/list.ts";
import { familyNote } from "../items/families.ts";
import type { Library } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { type CommandOptions, freePort, node, npmRun, tools } from "./command.ts";
import { fileProblems, ownFiles } from "./pieces.ts";
import {
  biomeProblems,
  fromRoot,
  gist,
  ownProblems,
  type PlaywrightReport,
  playwrightProblems,
  tscProblems,
  type VitestReport,
  vitestProblems,
} from "./problems.ts";

export interface Job {
  library: Library;
  items: readonly Item[];
  isNew: (item: Item) => boolean;
  /** Where the logs, traces and pictures go. */
  folder: string;
  /** Asked for with --port. */
  port?: number | undefined;
}

export interface Found {
  problems: readonly string[];
  notes?: readonly string[];
}

export interface Step {
  name: string;
  /** The steps it waits for. */
  after: readonly string[];
  /** Why there is nothing to run, if so. */
  skip?: (job: Job) => string | undefined;
  run: (job: Job) => Promise<Found>;
}

const log = ({ folder }: Job, step: string): CommandOptions => ({
  log: join(folder, `${step}.log`),
});

/** A tool that failed without a line we can read has still failed. */
const orElse = (problems: readonly string[], failed: boolean, said: string, step: string) =>
  problems.length > 0 || !failed
    ? problems
    : [`${step}: ended badly: ${gist(said.split("\n").slice(-12).join("\n"), 12)}`];

const isDrawn = (item: Item) => pagesOf(item).length > 0;
const ids = (items: readonly Item[]) => items.map(({ id }) => id);
const oneOf = (names: readonly string[]) => `(${names.join("|")})`;

/** A script that another part of the repository brings, with what it has to know. */
const missing = (script: string, option = ""): string | undefined => {
  if (!existsSync(join(repo, script))) return `${script} isn't here yet`;
  const knows = option === "" || readFileSync(join(repo, script), "utf8").includes(option);
  return knows ? undefined : `${script} doesn't know ${option} yet`;
};

const port = ({ port }: Job, offset: number) =>
  port === undefined ? freePort() : Promise.resolve(port + offset);

const unitTests = ({ library, items }: Job) =>
  items.flatMap((item) => ownFiles(library, item).filter((path) => /\.test\.tsx?$/.test(path)));
const withVariants = ({ items }: Job) =>
  items.filter((item) => "variants" in item && item.variants);

/** Runs these test files, and those that never started once more: on a full machine a worker may not come up. */
async function vitest(
  job: Job,
  name: string,
  files: readonly string[],
  options: readonly string[] = [],
  again = true,
): Promise<Found> {
  const report = join(job.folder, `${name}.json`);
  rmSync(report, { force: true });
  const { code, all } = await node(
    tools.vitest,
    [
      "run",
      "--reporter=json",
      "--reporter=default",
      `--outputFile=${report}`,
      "--maxWorkers=4",
      "--testTimeout=30000",
      ...options,
      ...files,
    ],
    log(job, "unit"),
  );
  if (!existsSync(report)) return { problems: orElse([], true, all, "unit") };
  const said = JSON.parse(readFileSync(report, "utf8")) as VitestReport;
  const problems = vitestProblems(repo, said);
  const ran = new Set(said.testResults.map((file) => fromRoot(repo, file.name)));
  const left = files.filter((path) => !ran.has(path));
  if (left.length === 0) return { problems: orElse(problems, code !== 0, all, "unit") };
  const rest = again
    ? (await vitest(job, name, left, options, false)).problems
    : left.map((path) => `${path}: didn't start: ${gist(all)}`);
  return { problems: [...problems, ...rest] };
}

async function playwright(
  job: Job,
  step: string,
  args: readonly string[],
): Promise<Found & { ran: number }> {
  const report = join(job.folder, `${step}.json`);
  const { code, all } = await node(
    tools.playwright,
    // The app is built already, by the step before.
    [
      "test",
      "--no-deps",
      "--reporter=json",
      "--workers=4",
      `--output=${join(job.folder, step)}`,
      ...args,
    ],
    { ...log(job, step), env: { PLAYWRIGHT_JSON_OUTPUT_NAME: report, PIECES_DIR: appOf(job) } },
  );
  if (!existsSync(report)) return { problems: orElse([], true, all, step), ran: 0 };
  const said = JSON.parse(readFileSync(report, "utf8")) as PlaywrightReport;
  const { problems, ran } = playwrightProblems(said);
  return { problems: orElse(problems, code !== 0, all, step), ran };
}

const appOf = ({ folder }: Job) => join(folder, "app");

async function script(job: Job, step: string, path: string, args: readonly string[]) {
  const { code, stdout, all } = await node(path, args, {
    ...log(job, step),
    env: { PIECES_DIR: appOf(job) },
  });
  return { problems: code === 0 ? [] : orElse(ownProblems(stdout), true, all, step) };
}

export const steps: readonly Step[] = [
  {
    name: "files",
    after: [],
    async run({ library, items, isNew }) {
      return {
        problems: items.flatMap((item) => fileProblems(library, item, isNew(item))),
        notes: items.flatMap((item) => (item.kind === "block" && familyNote(item)) || []),
      };
    },
  },
  {
    name: "sync",
    after: [],
    skip: () => missing("scripts/sync/run.ts"),
    run: (job) => script(job, "sync", "scripts/sync/run.ts", []),
  },
  {
    name: "lint",
    after: ["sync"],
    async run(job) {
      const files = job.items.flatMap((item) => ownFiles(job.library, item));
      const { code, all } = await node(
        tools.biome,
        [
          "check",
          "--reporter=github",
          "--no-errors-on-unmatched",
          "--max-diagnostics=200",
          ...files,
        ],
        log(job, "lint"),
      );
      return { problems: orElse(biomeProblems(repo, all), code !== 0, all, "lint") };
    },
  },
  {
    name: "types",
    after: ["sync"],
    async run(job) {
      const projects = [
        ["packages/ui", "tsconfig.json"],
        ["apps/docs", "tsconfig.typecheck.json"],
        ["scripts", "tsconfig.json"],
      ] as const;
      const found = await Promise.all(
        projects.map(async ([cwd, project]) => {
          const args = ["--noEmit", "--pretty", "false", "-p", project];
          const { code, all } = await node(tools.tsc, args, { ...log(job, "types"), cwd });
          return orElse(tscProblems(cwd, all), code !== 0, all, "types");
        }),
      );
      return { problems: [...new Set(found.flat())] };
    },
  },
  {
    name: "unit",
    after: ["sync"],
    skip: (job) =>
      unitTests(job).length + withVariants(job).length === 0 ? "it has no unit tests" : undefined,
    async run(job) {
      const tests = unitTests(job);
      const drawn = ids(withVariants(job));
      const found = await Promise.all([
        ...(tests.length > 0 ? [vitest(job, "unit", tests)] : []),
        ...(drawn.length > 0
          ? [
              vitest(
                job,
                "variants",
                ["apps/docs/src/variants/variants.test.tsx"],
                ["-t", `^${oneOf(drawn)} draws `],
              ),
            ]
          : []),
      ]);
      return { problems: found.flatMap(({ problems }) => problems) };
    },
  },
  {
    // Not a check: what the steps below look at.
    name: "build",
    after: ["sync"],
    async run(job) {
      const built = await npmRun("build", log(job, "build"));
      if (built.code !== 0) return { problems: orElse([], true, built.all, "build") };
      if (!job.items.some(isDrawn)) return { problems: [] };
      const app = await node("packages/ui/e2e/pieces/build.ts", [], {
        ...log(job, "build"),
        env: { PIECES_DIR: appOf(job) },
      });
      return { problems: orElse([], app.code !== 0, app.all, "build") };
    },
  },
  {
    name: "server",
    after: ["build"],
    skip: ({ items }) => (items.some(isDrawn) ? undefined : "it draws nothing"),
    run: (job) =>
      script(job, "server", "packages/ui/e2e/pieces/server.ts", ids(job.items.filter(isDrawn))),
  },
  {
    name: "shared",
    after: ["build"],
    skip: ({ items }) => (items.some(isDrawn) ? undefined : "it draws nothing"),
    async run(job) {
      const drawn = job.items.filter(isDrawn);
      const { problems, ran } = await playwright(job, "shared", [
        "--project=pieces",
        "pieces.spec.ts",
        "-g",
        `pieces\\.spec\\.ts ${oneOf(ids(drawn))} `,
      ]);
      const letOff = drawn.flatMap((item) =>
        ("exceptions" in item ? (item.exceptions ?? []) : []).map(
          ({ check, example, why }) => `let off ${check}${example ? ` in ${example}` : ""}: ${why}`,
        ),
      );
      return {
        problems,
        notes: [
          `${ran} checks, over ${drawn
            .flatMap(pagesOf)
            .map(({ show }) => show)
            .join(", ")}`,
          ...letOff,
        ],
      };
    },
  },
  {
    name: "browser",
    // Not beside the shared checks: together they would take twice the browsers.
    after: ["shared"],
    skip: (job) => (specs(job).length > 0 ? undefined : "it has no e2e/items spec"),
    async run(job) {
      const { problems, ran } = await playwright(job, "browser", [
        "--project=items",
        "--project=items-firefox",
        "--project=items-webkit",
        ...specs(job).map((path) => `items.${path.replace(/^.*\//, "").replaceAll(".", "\\.")}$`),
      ]);
      return { problems, notes: [`${ran} tests`] };
    },
  },
  {
    name: "registry",
    after: ["sync"],
    skip: ({ items }) =>
      items.every((item) => item.kind === "lib" && item.packageOnly)
        ? "it has no registry item"
        : missing("scripts/registry/check.ts", "--only"),
    async run(job) {
      const listed = job.items.filter((item) => item.kind !== "lib" || !item.packageOnly);
      return script(job, "registry", "scripts/registry/check.ts", [
        "--only",
        ids(listed).join(","),
        "--port",
        String(await port(job, 0)),
      ]);
    },
  },
  {
    name: "size",
    after: ["build"],
    skip: (job) =>
      weighed(job).length === 0
        ? "it has no code in the package"
        : missing("scripts/package/size.ts"),
    run: (job) => script(job, "size", "scripts/package/size.ts", ids(weighed(job))),
  },
  {
    name: "page",
    after: ["build"],
    skip: ({ items }) =>
      items.every(({ kind }) => kind === "lib")
        ? "shared code has no page"
        : missing("scripts/docs/page.ts"),
    async run(job) {
      const paged = job.items.filter(({ kind }) => kind !== "lib");
      return script(job, "page", "scripts/docs/page.ts", [
        ...ids(paged),
        "--port",
        String(await port(job, 1)),
      ]);
    },
  },
  {
    // Only with --pictures.
    name: "pictures",
    after: ["shared"],
    skip: ({ items }) => (items.some(isDrawn) ? undefined : "it draws nothing"),
    async run(job) {
      const folder = join(job.folder, "pictures");
      const { problems } = await script(job, "pictures", "packages/ui/e2e/pieces/pictures.ts", [
        folder,
        ...ids(job.items.filter(isDrawn)),
      ]);
      return { problems, notes: [`in ${folder}`] };
    },
  },
];

const specs = ({ library, items }: Job) =>
  items.flatMap((item) => ownFiles(library, item).filter((path) => path.endsWith(".spec.ts")));

const weighed = ({ items }: Job) =>
  items.filter(({ kind }) => kind !== "block" && kind !== "theme" && kind !== "font");
