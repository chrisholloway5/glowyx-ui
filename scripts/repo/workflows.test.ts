import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { recipes } from "../../apps/docs/src/content/recipes.ts";
import { browsers, secondsForPage, shardsFor } from "../../packages/ui/e2e/pieces/shards.ts";
import { everyJob } from "./jobs.ts";

const repo = join(import.meta.dirname, "..", "..");
const folder = join(repo, ".github", "workflows");
const workflow = (name: string) => readFileSync(join(folder, name), "utf8");

/** The text of each job, by its id. */
function jobsOf(name: string): Map<string, string> {
  const [, text = ""] = workflow(name).split(/^jobs:$/m);
  const jobs = text.split(/^ {2}(?=[\w-]+:$)/m).slice(1);
  return new Map(jobs.map((job) => [job.slice(0, job.indexOf(":")), job]));
}

/** An expression as a workflow writes it. */
const expression = (words: string) => `\${{ ${words} }}`;
const stepsOf = (job: string) => job.split(/^ {6}- /m).slice(1);
const minutesOf = (text: string) => Number(/timeout-minutes: (\d+)/.exec(text)?.[1]);

// Without one a job that hangs stops a merge, a deploy or a release for six hours.
it.each(["ci.yml", "docs.yml", "fuzz.yml", "github-packages.yml", "guides.yml"])(
  "%s gives every job a time to be done by",
  (name) => {
    const jobs = jobsOf(name);
    expect(jobs.size).toBeGreaterThan(0);
    for (const [id, job] of jobs) expect(job, id).toMatch(/^ {4}timeout-minutes: \d\d$/m);
  },
);

// What npm install finds may be another version tomorrow, which nobody has looked at.
it.each(readdirSync(folder))("%s takes packages only as the lock file has them", (name) => {
  const commands = workflow(name).replace(/^ *#.*$/gm, "");
  expect(commands).not.toMatch(/\bnpm (?:install|i|add|update)\b/);
});

// A cache is found only under the very paths that it was kept with.
it("every cache is found again: one key, one list of folders", () => {
  const kept = new Map<string, Set<string>>();
  for (const step of ["docs.yml", "ci.yml"].flatMap((name) => stepsOf(workflow(name)))) {
    const [, key] = /^ +key: (glowyx-\w+)-/m.exec(step) ?? [];
    const [, paths] = /^ +path: ((?:\|\n(?: {12}.+\n)+)|.+\n)/m.exec(step) ?? [];
    if (key) kept.set(key, new Set([...(kept.get(key) ?? []), paths ?? ""]));
  }
  expect([...kept.keys()].sort()).toEqual([
    "glowyx-code",
    "glowyx-fonts",
    "glowyx-pictures",
    "glowyx-templates",
  ]);
  for (const [key, paths] of kept) expect([...paths], key).toHaveLength(1);
});

// Whoever is first to keep a key keeps it for good, so it has to be the job that needs all that is in it.
it("ci.yml lets nobody keep the fonts but the docs site, which shows them all", () => {
  const isKeeping = (step: string) =>
    /uses: actions\/cache(?:\/save)?@/.test(step) && step.includes("key: glowyx-fonts-");
  const jobs = [...jobsOf("ci.yml")].filter(([, job]) => stepsOf(job).some(isKeeping));
  expect(jobs.map(([id]) => id)).toEqual(["docs"]);
});

describe("the docs site's address", () => {
  // docs.yml runs after a merge, so ci.yml has to try the same build before one.
  it.each(["docs.yml", "ci.yml"])("is the package's homepage in %s", (name) => {
    const { homepage } = JSON.parse(readFileSync(join(repo, "packages/ui/package.json"), "utf8"));
    const { origin, pathname } = new URL(homepage);
    const basePath = pathname.replace(/\/$/, "");
    // Only a site below the root of its address has a base path.
    const basePathLine = basePath && ` +DOCS_BASE_PATH: ${basePath}\\n`;
    expect(workflow(name)).toMatch(
      new RegExp(
        `- run: npm run docs:build\\n +env:\\n${basePathLine} +REGISTRY_BASE_URL: ${origin}${basePath}\\n`,
      ),
    );
  });
});

describe("ci.yml", () => {
  const jobs = jobsOf("ci.yml");
  const last = jobs.get("passed") ?? "";

  it("ends with one job that needs all others, under a name that stays", () => {
    expect(jobs.size).toBeGreaterThan(5);
    expect(last).toContain("name: CI passed\n");
    expect(last).toContain("if: always()\n");
    const [, needs = ""] = /needs:\s*\[([^\]]*)\]/.exec(last) ?? [];
    expect((needs.match(/[\w-]+/g) ?? []).sort()).toEqual(
      [...jobs.keys()].filter((id) => id !== "passed").sort(),
    );
  });

  // What a pull request left out is checked on main, so a push to it may never be without.
  it("runs for every pull request, on each push to main, by hand and for a release", () => {
    const [, starts] = /^on:\n((?: {2}.+\n)+)/m.exec(workflow("ci.yml")) ?? [];
    expect(starts?.replace(/ *#.*$/gm, "")).toBe(
      "  push:\n    branches: [main]\n  pull_request:\n  workflow_dispatch:\n  workflow_call:\n",
    );
  });

  it("lets no step fail without failing its job", () => {
    expect(workflow("ci.yml")).not.toMatch(/continue-on-error|\|\| true/);
  });

  // jobs.test.ts says which jobs run for what, and passed.test.ts what comes of one that didn't.
  it("asks for each job whether it has to run, and never leaves one out by another word", () => {
    expect([...jobs.keys()].sort()).toEqual([...everyJob, "passed"].sort());
    for (const [id, job] of jobs) {
      const conditions = Array.from(job.matchAll(/^ {4}if: (.*)$/gm), ([, text]) => text);
      const asks = `contains(fromJSON(needs.detect.outputs.jobs), '${id}')`;
      // docs-browser needs the site that docs builds, so it goes with it.
      const always = ["detect", "lint", "test", "docs-browser"].includes(id);
      expect(conditions, id).toEqual(always ? [] : [id === "passed" ? "always()" : asks]);
      if (conditions[0] === asks) expect(job, id).toContain("    needs: detect\n");
    }
    expect(jobs.get("docs-browser")).toContain("    needs: docs\n");
  });

  it("leaves nothing out but in a pull request, which it knows from the merge that is checked out", () => {
    const choosing = jobs.get("detect") ?? "";
    expect(choosing).toMatch(/^ +fetch-depth: 2$/m);
    expect(choosing).toContain(
      `BEFORE: ${expression("github.event_name == 'pull_request' && 'HEAD^1' || ''")}\n`,
    );
    expect(choosing).toContain('run: node scripts/repo/jobs.ts "$BEFORE" >> "$GITHUB_OUTPUT"\n');
    const [, outputs = ""] = /^ {4}outputs:\n((?: {6}.+\n)+)/m.exec(choosing) ?? [];
    const names = ["shards", "parts"].flatMap((name) => [name, `browser_${name}`, `test_${name}`]);
    expect(outputs.trim().split(/\n */).sort()).toEqual(
      ["jobs", "only", "templates", ...names]
        .map((name) => `${name}: ${expression(`steps.check.outputs.${name}`)}`)
        .sort(),
    );
  });

  // GitHub counts a job that was left out as a success, so nothing else would say that one is missing.
  it("lets its last job hold the run to what had to run", () => {
    const steps = stepsOf(last);
    expect(steps).toHaveLength(3);
    expect(steps[2]).toBe(
      [
        "env:",
        `          NEEDS: ${expression("toJSON(needs)")}`,
        `          EVENT: ${expression("github.event_name")}`,
        "        run: node scripts/repo/passed.ts",
        "",
      ].join("\n"),
    );
  });

  it("takes the pieces to check from the first job, in every job that checks them one by one", () => {
    // A whole template has a job of its own.
    const having = [...jobs].filter(
      ([id, job]) => id !== "templates" && job.includes("ONLY_PIECES: "),
    );
    expect(having.map(([id]) => id).sort()).toEqual(["browser", "pieces", "react18", "test"]);
    for (const [id, job] of having) {
      expect(job, id).toContain(
        `    env:\n      ONLY_PIECES: ${expression("needs.detect.outputs.only")}\n`,
      );
    }
  });

  // vitest.config.ts leaves the pieces' own tests out, by ONLY_PIECES. The site's, the scripts' and the
  // fuzz tests always run.
  it("runs all unit tests that there are, whatever a pull request touches", async () => {
    expect(jobs.get("test")).toContain(
      `- run: npm test -- --shard=${expression("matrix.part")}/${expression("needs.detect.outputs.test_shards")}\n`,
    );
    const { default: config } = await import("../../vitest.config.ts");
    const projects = config.test?.projects as { test: { name: string } }[];
    expect(projects.map(({ test }) => test.name)).toEqual(["ui", "scripts", "docs", "fuzz"]);
    expect(jobs.get("react18")).toContain("- run: npx vitest run --project ui\n");
    const { scripts } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
    expect(scripts.test).toBe("vitest run");
  });

  it("builds and checks each whole template that the first job names, in a job of its own", () => {
    const job = jobs.get("templates") ?? "";
    expect(job).toContain(
      `        id: ${expression("fromJSON(needs.detect.outputs.templates)")}\n`,
    );
    expect(job).toContain(`      ONLY_PIECES: ${expression("matrix.id")}\n`);
    expect(job).toContain('- run: node scripts/templates/build.ts "$ONLY_PIECES"\n');
  });

  // Next looks at the types of what it builds, unless it is told not to. Nothing else does for a template.
  it("lets no template through that has a type error", () => {
    const build = readFileSync(join(repo, "scripts/templates/build.ts"), "utf8");
    expect(build).not.toContain("ignoreBuildErrors");
  });

  it("runs the ui tests on the React 18 that the lock file holds, with its types", () => {
    const { devDependencies } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
    const moved = [...(jobs.get("react18") ?? "").matchAll(/^ +mv (\S+) (\S+)$/gm)];
    const places = moved.map(([, , to]) => to);
    expect(places).toEqual(["react", "react-dom", "@types/react", "@types/react-dom"]);
    for (const [, from = "", to] of moved)
      expect(devDependencies[from].replace(/@\^?18\.[\d.]+$/, "")).toBe(`npm:${to}`);
  });

  it("splits each kind of test into the parts that the first job counted", () => {
    for (const [id, kind] of [
      ["test", "test_"],
      ["pieces", ""],
      ["browser", "browser_"],
    ] as const) {
      const job = jobs.get(id) ?? "";
      expect(job, id).toContain(
        `        part: ${expression(`fromJSON(needs.detect.outputs.${kind}parts)`)}\n`,
      );
      expect(job, id).toContain(
        ` --shard=${expression("matrix.part")}/${expression(`needs.detect.outputs.${kind}shards`)}\n`,
      );
    }
  });

  it.each(["ci.yml", "docs.yml"])("%s gets its browsers with a second try", (name) => {
    expect(workflow(name)).toContain("- run: bash scripts/repo/browsers.sh chromium");
    expect(workflow(name)).not.toContain("playwright install");
  });

  // A pull request with a piece's own files and no lists has to be green.
  it("writes the lists in every job, before it does anything else", () => {
    const installing = [...jobs].filter(([, job]) => job.includes("- run: npm ci\n"));
    expect(installing.length).toBeGreaterThan(5);
    for (const [id, job] of installing) {
      const [, after = ""] = job.split("- run: npm ci\n");
      const runs = Array.from(after.matchAll(/run: (.*)/g), ([, run]) => run);
      expect(
        runs.find((run) => run !== "npm run sync -- --check"),
        id,
      ).toBe("npm run sync");
    }
  });

  // 500 pieces have about 1,300 pages. Installing and building come on top, and CI is to take 15 minutes.
  it("splits the pieces so that no job checks them for longer than seven minutes", () => {
    expect(jobs.get("pieces")).toContain(`--project=pieces --workers=${browsers} --shard=`);
    for (const pages of [1, 106, 400, 1300, 2440]) {
      const minutes = ((pages / shardsFor(pages)) * secondsForPage) / browsers / 60;
      expect(minutes, `${pages} pages`).toBeLessThan(7);
    }
  });

  it("runs every project of playwright.config.ts", async () => {
    const { default: config } = await import("../../playwright.config.ts");
    const runs = workflow("ci.yml").match(/npx playwright test .*/g) ?? [];
    const asked = Array.from(runs.join("\n").matchAll(/--project=([\w-]+)/g), ([, name]) => name);
    const projects = config.projects
      ?.map(({ name }) => name)
      // They get ready what the tests of the same name need.
      .filter((name) => !name?.endsWith("-app"));
    expect(asked.sort()).toEqual(projects?.sort());
  });
});

describe("docs.yml", () => {
  const text = workflow("docs.yml");
  const jobs = jobsOf("docs.yml");
  const build = jobs.get("build") ?? "";

  it("runs once a day, because the site says what npm has", () => {
    expect(text).toContain('schedule:\n    - cron: "17 5 * * *"\n');
  });

  it("asks npm before it builds, and stops when npm doesn't answer", () => {
    const ask =
      '- shell: bash\n        run: npm view glowyx-ui version exports --json | node scripts/docs/ask-npm.ts >> "$GITHUB_ENV"\n';
    expect(build).toContain(ask);
    expect(build.indexOf(ask)).toBeLessThan(build.indexOf("npm run docs:build"));
  });

  it("takes the pictures that are missing before it builds, and goes online without them if it must", () => {
    const [counting = -1, taking = -1, building = -1] = [
      "pictures.ts --count",
      "pictures.ts --minutes",
      "npm run docs:build",
    ].map((words) => stepsOf(build).findIndex((step) => step.includes(words)));
    expect(counting).toBeGreaterThan(0);
    expect(taking).toBe(counting + 1);
    expect(building).toBeGreaterThan(taking);
    const step = stepsOf(build)[taking] ?? "";
    expect(step).toContain("if: steps.pictures.outputs.missing != '0'\n");
    expect(step).toContain("continue-on-error: true\n");
    // It stops by itself first. If it hangs it is stopped, and there is still time for the site.
    const [, itself] = /--minutes (\d+)/.exec(step) ?? [];
    expect(Number(itself)).toBeLessThan(minutesOf(step));
    expect(minutesOf(step)).toBeLessThan(minutesOf(build) - 20);
  });

  // The live site says what main has. Its check needs the deploy, so it is left out with it.
  it("puts nothing online but main, and keeps the pictures of a rehearsal to look at", () => {
    expect(jobs.get("deploy")).toContain("!cancelled() && github.ref == 'refs/heads/main' &&");
    expect(jobs.get("live-address")).toContain("    if: github.ref == 'refs/heads/main' &&");
    expect(jobs.get("live")).toContain("    needs: [build, deploy]\n");
    expect(jobs.get("live")).toContain("needs.deploy.result == 'success'");
    expect(text).toContain(`  group: pages-${expression("github.ref")}\n`);
    const kept = stepsOf(build).find((step) => step.includes("name: pictures\n")) ?? "";
    expect(kept).toContain(
      `if: ${expression("!cancelled() && github.ref != 'refs/heads/main'")}\n`,
    );
  });

  // Until the owner has set the variable, there is one address, and its job is left out.
  it("puts the second address online before the docs that lead to it, and only with it set", () => {
    const [first, docs] = [jobs.get("live-address") ?? "", jobs.get("deploy") ?? ""];
    expect(first).toContain("&& vars.LIVE_URL != ''\n");
    expect(docs).toContain("    needs: [build, live-address]\n");
    expect(docs).toContain("needs.build.result == 'success'");
    expect(docs).toContain("needs.live-address.result == 'success'");
    expect(docs).toContain("needs.live-address.result == 'skipped'");
    // The key is kept where only runs of main get it.
    expect(first).toContain("    environment: github-pages\n");
    expect(text.split("secrets.")).toHaveLength(2);
    const steps = stepsOf(first).map((step) => step.trim());
    expect(steps.at(-2)).toBe("run: node scripts/docs/put-online.ts built clone");
    expect(steps.at(-1)).toContain("run: node scripts/docs/put-online.ts --wait built");
    // GitHub leaves out files that begin with a dot unless told otherwise.
    expect(stepsOf(build).at(-1)).toContain("include-hidden-files: true\n");
  });

  // Otherwise a pull request would try a site that nobody gets, and be too heavy one day.
  it("ci.yml builds the site in as many parts, and its browsers open both on their machine", () => {
    const line = `NEXT_PUBLIC_LIVE_URL: ${expression("vars.LIVE_URL && 'http://127.0.0.1:4330'")}\n`;
    for (const name of ["docs", "docs-browser"]) expect(jobsOf("ci.yml").get(name)).toContain(line);
    expect(build).toContain(`NEXT_PUBLIC_LIVE_URL: ${expression("vars.LIVE_URL")}\n`);
  });

  // The page of a piece that npm doesn't have yet is longer. On 27 December 2026 a site passed its limits in the
  // pull request and was over them after the merge.
  it("ci.yml builds the site for what npm has, as the deploy does, and looks at it with the same in mind", () => {
    const [docs = "", browsers = ""] = ["docs", "docs-browser"].map((id) =>
      jobsOf("ci.yml").get(id),
    );
    const ask =
      'npm view glowyx-ui version exports --json | node scripts/docs/ask-npm.ts | tee -a "$GITHUB_ENV" >> "$GITHUB_OUTPUT"\n';
    expect(docs).toContain(`- id: npm\n        shell: bash\n        run: ${ask}`);
    expect(docs.indexOf(ask)).toBeLessThan(docs.indexOf("npm run docs:build"));
    // The archive of a template is made of the version that npm has.
    for (const job of [build, docs]) expect(job).toContain("fetch-depth: 0\n");
    for (const name of ["NPM_VERSION", "NPM_EXPORTS"]) {
      const output = name.toLowerCase();
      expect(docs).toContain(`${output}: ${expression(`steps.npm.outputs.${name}`)}\n`);
      expect(browsers).toContain(`${name}: ${expression(`needs.docs.outputs.${output}`)}\n`);
    }
  });

  it("deploys nothing that is over its limits", () => {
    const [weighed, sent] = ["scripts/docs/limits.ts", "actions/upload-pages-artifact"];
    expect(build).toContain(weighed);
    expect(build.indexOf(weighed)).toBeLessThan(build.indexOf(sent));
  });

  // Inside an echo, a script that fails counts as a success.
  it("assigns the fingerprints on a line of their own before they are written", () => {
    expect(build).toMatch(/^ +expected=\$\(node scripts\/docs\/check-live\.ts --note\)$/m);
    expect(text).not.toMatch(/echo .*\$\(node/);
    expect(jobs.get("live")).toMatch(
      /- run: node scripts\/docs\/check-live\.ts\n +env:\n +EXPECTED:/,
    );
  });

  // An address that isn't there yet would be taken for a page that is gone.
  it("tells search engines of new pages once they are online, and stays green when they don't answer", () => {
    const steps = stepsOf(jobs.get("live") ?? "");
    const telling = steps.findIndex((step) => step.includes("scripts/docs/index-now.ts"));
    expect(telling).toBeGreaterThan(
      steps.findIndex((step) => step.includes("run: node scripts/docs/check-live.ts")),
    );
    expect(steps[telling]).toContain("continue-on-error: true\n");
  });

  it("restores what is kept in node_modules after npm ci, which empties it", () => {
    for (const name of ["docs.yml", "ci.yml"]) {
      for (const job of workflow(name).split(/^ {2}(?=[\w-]+:$)/m)) {
        const kept = job.indexOf("path: node_modules/.cache");
        if (kept >= 0) expect(kept, name).toBeGreaterThan(job.indexOf("- run: npm ci\n"));
      }
    }
  });
});

describe("guides.yml", () => {
  const text = workflow("guides.yml");

  it("follows every recipe, in a job of its own", () => {
    const [, asked = ""] = /recipe: \[([^\]]*)\]/.exec(text) ?? [];
    expect(asked.split(", ").sort()).toEqual(Object.keys(recipes).sort());
  });

  it("fills in the forms of their guide, in a browser", () => {
    const job = jobsOf("guides.yml").get("forms") ?? "";
    expect(job.indexOf("browsers.sh chromium\n")).toBeGreaterThan(0);
    expect(job).toMatch(/- run: node scripts\/docs\/check-forms\.ts\n$/);
  });

  it("runs when a file changes that its scripts are made of", () => {
    const made = new Set(["scripts/docs/check-guides.ts", "scripts/docs/check-forms.ts"]);
    for (const file of made) {
      const source = readFileSync(join(repo, file), "utf8");
      for (const [, from = ""] of source.matchAll(/^import (?!type )[^;]+ from "(\.[^"]+)";$/gm))
        made.add(posix.join(dirname(file), from));
    }
    expect(made.size).toBeGreaterThan(4);
    const lists = Array.from(text.matchAll(/^ +paths:\n((?: +- ".+"\n)+)/gm), ([, list = ""]) =>
      Array.from(list.matchAll(/"(.+)"/g), ([, path = ""]) => path.replace(/\*\*$/, "")),
    );
    expect(lists).toHaveLength(2);
    for (const list of lists)
      expect([...made].filter((file) => !list.some((path) => file.startsWith(path)))).toEqual([]);
  });
});

describe("fuzz.yml", () => {
  const job = jobsOf("fuzz.yml").get("fuzz") ?? "";

  // With the seed of the unit tests it would try what they have tried.
  it("tries other inputs each week, and says with which seed", () => {
    expect(workflow("fuzz.yml")).toMatch(/^ {2}schedule:\n {4}- cron: "\d+ \d+ \* \* \d"$/m);
    expect(job).toContain(`FUZZ_SEED: ${expression("inputs.seed || github.run_id")}\n`);
    expect(job).toMatch(/^ +- run: echo ".*\$FUZZ_SEED\b.*" >> "\$GITHUB_STEP_SUMMARY"$/m);
  });

  it("runs the fuzz tests, and for longer than the unit tests do", () => {
    expect(job).toContain("- run: npx vitest run --project fuzz\n");
    expect(job).toContain(`FUZZ_SECONDS: ${expression("inputs.seconds || 30")}\n`);
  });
});

describe("the workflows' npm scripts", () => {
  const { scripts } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
  const runs = readdirSync(folder).flatMap((name) =>
    Array.from(workflow(name).matchAll(/\bnpm (?:run ([\w:-]+)|(test)\b)/g), ([, run, test]) => ({
      name,
      script: run ?? test,
    })),
  );

  it.each(runs)("$name runs $script, which exists", ({ script }) => {
    expect(scripts).toHaveProperty([String(script)]);
  });

  it("verify builds the whole templates before it opens them in a browser", () => {
    const steps: string[] = scripts.verify.split(" && ");
    const [packing = -1, building = -1, opening = -1] = [
      "npm run build",
      "node scripts/templates/build.ts",
      "npm run test:e2e",
    ].map((step) => steps.indexOf(step));
    expect(packing).toBeGreaterThan(-1);
    expect(building).toBeGreaterThan(packing);
    expect(opening).toBeGreaterThan(building);
  });

  // With it, npm says nothing and succeeds when the script is gone.
  it.each(readdirSync(folder))("%s never skips a missing one", (name) => {
    expect(workflow(name)).not.toContain("--if-present");
  });
});
