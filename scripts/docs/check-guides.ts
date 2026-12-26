/**
 * Carries out the install steps of the guides, as they are printed, in empty folders outside the
 * repository, and builds each app: `npm run build && node scripts/docs/check-guides.ts [recipe…]`.
 * Only two things differ from what a visitor does: `glowyx-ui` is the package of this checkout, and our
 * registry is this checkout's, on a local server. `--manager pnpm` runs them in another package manager,
 * in the words that the site gives for it. `--keep` leaves the apps.
 */
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { type RecipeName, recipes, type Step } from "../../apps/docs/src/content/recipes.ts";
import { REGISTRY_URL } from "../../apps/docs/src/content/site.ts";
import { inManager, type Manager, managers } from "../../apps/docs/src/site/package-manager.ts";
import { serveDir } from "../registry/serve.ts";

const repo = join(import.meta.dirname, "..", "..");

interface Asked {
  names: RecipeName[];
  manager: Manager;
  keep: boolean;
}

export function asked(args: string[]): Asked {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { keep: { type: "boolean" }, manager: { type: "string", default: "npm" } },
  });
  const known = Object.keys(recipes) as RecipeName[];
  for (const name of positionals) {
    if (!known.some((each) => each === name))
      throw new Error(`No recipe is called "${name}". There are ${known.join(", ")}.`);
  }
  const manager = managers.find((each) => each === values.manager);
  if (!manager) throw new Error(`--manager is one of ${managers.join(", ")}`);
  return {
    names: positionals.length > 0 ? (positionals as RecipeName[]) : known,
    manager,
    keep: values.keep ?? false,
  };
}

/** A printed command with this checkout's package and registry in it, in words that all of them take. */
export function localLine(line: string, to: { tarball: string; registry: string }): string {
  const own = line.replaceAll(REGISTRY_URL, () => to.registry);
  return own.startsWith("npm install ")
    ? own.replace(/(?<=\s)glowyx-ui(?=\s|$)/, () => `"glowyx-ui@file:${to.tarball}"`)
    : own;
}

/** A file with a step's code on a line of its own, after the first place that the step names. */
export function inserted(text: string, after: string, code: string): string {
  const at = text.indexOf(after);
  if (at < 0) throw new Error(`Nothing says ${after}`);
  const end = at + after.length;
  return `${text.slice(0, end)}\n${code}\n${text.slice(end)}`;
}

/** What a built app's CSS has to hold when Tailwind has seen our components and the theme is there. */
export const missingStyles = (css: string): string[] =>
  [".bg-primary", "--glow-1:"].filter((text) => !css.includes(text));

/** Runs a line as somebody types it. With no input, a command that asks something fails. */
export function type(line: string, cwd: string): Promise<void> {
  console.log(`$ ${line}`);
  return new Promise((resolve, reject) => {
    const child = spawn(line, { cwd, shell: true, stdio: ["ignore", "inherit", "inherit"] });
    child.once("error", reject);
    child.once("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`exit ${code}: ${line}`)),
    );
  });
}

/** Packs this checkout's package into a folder, as npm would get it, and gives the file. */
export async function packPackage(work: string): Promise<string> {
  await type(
    `npm pack --silent --ignore-scripts --pack-destination "${work}"`,
    join(repo, "packages", "ui"),
  );
  const tarball = readdirSync(work).find((file) => file.endsWith(".tgz"));
  if (!tarball) throw new Error("npm pack left no file");
  // Yarn takes no backslashes.
  return join(work, tarball).replaceAll("\\", "/");
}

const cssIn = (folder: string) =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".css"))
        .map((file) => readFileSync(join(folder, file), "utf8"))
    : [];

async function follow(
  name: RecipeName,
  folder: string,
  local: { tarball: string; registry: string },
  manager: Manager,
) {
  let app = folder;
  const run = async (commands: string) => {
    for (const line of commands.split("\n")) {
      const [, into] = /^cd (\S+)$/.exec(line) ?? [];
      if (into) app = join(app, into);
      else await type(inManager(localLine(line, local), manager), app);
    }
  };
  if (name === "vite-existing")
    await run("npm create vite@latest my-app -- --template react-ts\ncd my-app");
  const { steps } = recipes[name];
  for (const [i, step] of (steps as readonly Step[]).entries()) {
    console.log(`\n${name}, step ${i + 1}: ${step.title}`);
    if ("run" in step) await run(step.run);
    else {
      const file = join(app, "write" in step ? step.write : step.insert);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(
        file,
        "write" in step
          ? `${step.code}\n`
          : inserted(readFileSync(file, "utf8"), step.after, step.code),
      );
    }
  }
  console.log(`\n${name}, and a build`);
  // Creating an app may leave its packages to a second command, which it prints.
  await run("npm run build");
  const css = [join(app, "dist"), join(app, ".next", "static")].flatMap(cssIn).join("\n");
  const missing = missingStyles(css);
  if (missing.length > 0) throw new Error(`the built CSS has no ${missing.join(" and no ")}`);
}

async function main() {
  const { names, manager, keep } = asked(process.argv.slice(2));
  if (!existsSync(join(repo, "packages", "ui", "dist", "styles.css")))
    throw new Error("Build the package first: npm run build");
  // Outside the repository, where npm would find our workspace.
  const work = mkdtempSync(join(tmpdir(), "glowyx-guides-"));
  // Any free port, so that several of these can run side by side.
  const server = await serveDir(work, 0);
  const failed: string[] = [];
  try {
    const base = `http://localhost:${server.port}`;
    const local = { tarball: await packPackage(work), registry: `${base}/r` };
    await type(`node scripts/registry/build.ts --base-url ${base} --out "${work}"`, repo);
    for (const name of names) {
      const folder = join(work, name);
      mkdirSync(folder);
      try {
        await follow(name, folder, local, manager);
      } catch (error) {
        failed.push(`${name}: ${error instanceof Error ? error.message : error}`);
        console.error(failed.at(-1));
      }
    }
  } finally {
    await server.close();
    if (keep) console.log(`\nThe apps are in ${work}`);
    else rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  }
  for (const line of failed) console.error(line);
  if (failed.length > 0) process.exitCode = 1;
  else console.log(`\n${names.join(", ")}: every step works`);
}

if (process.argv[1] === import.meta.filename) await main();
