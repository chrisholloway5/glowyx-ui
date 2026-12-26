/** Runs a job of release.yml in a test, so that the test sees what GitHub will do. */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");

/** The bash that GitHub's commands are for. On Windows the first one found may be another system's. */
function bash(): string {
  if (process.platform !== "win32") return "bash";
  const { stdout } = spawnSync("git", ["--exec-path"], { encoding: "utf8" });
  return join(stdout.trim(), "..", "..", "..", "bin", "bash.exe");
}

/** What the workflow's expressions stand for, such as `steps.check.outputs.tarball`. */
export type Known = Record<string, string>;

/**
 * Runs the commands of a job one after the other, and leaves out the steps that use an action. `known`
 * says what the expressions stand for, and what the steps hand on is added to it. `env` needs a file
 * as GITHUB_OUTPUT. Returns how each command ended: success, failure or skipped.
 */
export function runJob(id: string, known: Known, env: NodeJS.ProcessEnv): string[] {
  const workflow = readFileSync(join(root, ".github/workflows/release.yml"), "utf8");
  const job = workflow.split(/^ {2}(?=[\w-]+:$)/m).find((text) => text.startsWith(`${id}:`)) ?? "";
  const fill = (text: string) => text.replace(/\$\{\{ (.+?) \}\}/g, (_, name) => known[name] ?? "");
  const outcomes: string[] = [];
  for (const step of job.split(/^ {6}- /m).slice(1)) {
    const field = (name: string) => new RegExp(`^(?: {8})?${name}: (.+)$`, "m").exec(step)?.[1];
    const block = /^ {8}run: \|\n((?: {10}.+\n)+)/m.exec(step)?.[1]?.replace(/^ {10}/gm, "");
    const command = block ?? field("run");
    if (!command) continue;
    const condition = field("if");
    // The one condition there is. Another one would need more than this.
    if (condition && condition !== `\${{ !cancelled() && steps.npm.outcome != 'skipped' }}`)
      throw new Error(`run-job.ts doesn't know the condition ${condition}`);
    const runs = condition
      ? known["steps.npm.outcome"] !== "skipped"
      : !outcomes.includes("failure");
    let outcome = "skipped";
    if (runs) {
      const variables = Array.from(
        step.matchAll(/^ {10}([A-Z_]+): (.+)$/gm),
        ([, name, value = ""]) => [name, fill(value)],
      );
      // The two ways in which GitHub starts bash: asked for by name, and not.
      const options =
        field("shell") === "bash" ? ["--noprofile", "--norc", "-eo", "pipefail"] : ["-e"];
      const { status } = spawnSync(bash(), [...options, "-c", command], {
        cwd: fill(field("working-directory") ?? root),
        env: { ...env, ...Object.fromEntries(variables) },
        stdio: "ignore",
      });
      outcome = status === 0 ? "success" : "failure";
    }
    outcomes.push(outcome);
    const name = `steps.${field("id")}`;
    known[`${name}.outcome`] = outcome;
    const output = env.GITHUB_OUTPUT ?? "";
    if (existsSync(output)) {
      for (const [, key, value = ""] of readFileSync(output, "utf8").matchAll(/^(\w+)=(.*)$/gm))
        known[`${name}.outputs.${key}`] = value;
      rmSync(output);
    }
  }
  return outcomes;
}
