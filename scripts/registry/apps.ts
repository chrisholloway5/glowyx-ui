/** Makes the apps that the registry check installs items into, and runs commands in them. */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  closeSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, join } from "node:path";

const isWindows = process.platform === "win32";

/** What a check found wrong, one line each: `<path or place>: <problem>`. */
export class Problems extends Error {
  readonly lines: readonly string[];
  constructor(lines: readonly string[]) {
    super(lines.join("\n"));
    this.lines = lines;
  }
}

/** Fails when there is a problem. */
export function expectNone(lines: readonly string[]): void {
  if (lines.length > 0) throw new Problems(lines);
}

interface Result {
  code: number | null;
  /** What it said on both streams, in order. */
  output: string;
  stdout: string;
}

/**
 * Runs a command to its end, whatever its exit code. What it says goes to stderr in one piece, so that
 * commands which run side by side don't mix. Async on purpose: the registry's server lives in this
 * process, and a blocking spawnSync would stop it answering the shadcn CLI. `silent` is for output
 * that only the caller reads. `into` is a file that takes stdout, for a command that ends itself with
 * process.exit(): outside Windows that cuts off what a pipe hasn't taken yet, and a file takes all.
 */
export function run(
  command: string,
  args: readonly string[],
  cwd: string,
  {
    env = {},
    silent = false,
    into,
  }: { env?: Record<string, string>; silent?: boolean; into?: string } = {},
): Promise<Result> {
  const started = Date.now();
  const file = into === undefined ? undefined : openSync(into, "w");
  return new Promise<Result>((resolve, reject) => {
    // No stdin, so nothing can wait on a prompt. npm is a .cmd file on Windows, which only starts
    // through a shell; Node starts without one, which would split a path with a space in it.
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: ["ignore", file ?? "pipe", "pipe"],
      shell: isWindows && command !== process.execPath,
    });
    let output = "";
    let stdout = "";
    child.stdout?.setEncoding("utf8").on("data", (text: string) => {
      output += text;
      stdout += text;
    });
    child.stderr?.setEncoding("utf8").on("data", (text: string) => {
      output += text;
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (into !== undefined) {
        stdout = readFileSync(into, "utf8");
        output = stdout + output;
      }
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const line = `${basename(command)} ${args.join(" ")}`;
      console.error(
        `\n$ ${line} (${seconds}s in ${basename(cwd)})\n${silent ? "" : output.trimEnd()}`,
      );
      resolve({ code, output, stdout });
    });
  }).finally(() => file !== undefined && closeSync(file));
}

/** Runs the command that a package in the app's node_modules brings. */
export function runTool(
  app: string,
  name: string,
  args: readonly string[],
  options: { env?: Record<string, string>; silent?: boolean; into?: string } = {},
): Promise<Result> {
  const folder = join(app, "node_modules", name);
  const { bin } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as {
    bin: string | Record<string, string>;
  };
  const file = typeof bin === "string" ? bin : Object.values(bin)[0];
  return run(process.execPath, [join(folder, file ?? ""), ...args], app, options);
}

/** The last lines of what a command said, for a problem that has no better words. */
const ending = (output: string) =>
  output
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-3)
    .join(" / ");

/** Installs the app's packages, for real. */
export async function install(app: string): Promise<void> {
  const { code, output } = await run("npm", ["install", "--no-audit", "--no-fund"], app);
  if (code !== 0) throw new Problems([`npm install: ${ending(output)}`]);
}

/** Adds items by their addresses or short names. The CLI stops with exit 0 at a question, which nobody answers. */
export async function add(
  app: string,
  urls: readonly string[],
  { flags = [], env = {} }: { flags?: readonly string[]; env?: Record<string, string> } = {},
): Promise<void> {
  const { code, output } = await runTool(app, "shadcn", ["add", ...urls, ...flags], { env });
  if (code !== 0) throw new Problems([`shadcn add: ${ending(output)}`]);
  if (/would you like/i.test(output)) throw new Problems(["shadcn add: asked a question"]);
}

/** What `shadcn search --json` or `shadcn view` answers. */
export async function ask(app: string, args: readonly string[]): Promise<unknown> {
  const folder = mkdtempSync(join(tmpdir(), "glowyx-registry-answer-"));
  const into = join(folder, "answer.json");
  try {
    const { code, output, stdout } = await runTool(app, "shadcn", args, { silent: true, into });
    if (code !== 0) throw new Problems([`shadcn ${args[0]}: ${ending(output)}`]);
    try {
      return JSON.parse(stdout);
    } catch {
      throw new Problems([`shadcn ${args[0]}: answered no JSON: ${ending(output).slice(-300)}`]);
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Type-checks the app. */
export async function typecheck(app: string): Promise<void> {
  const { code, output } = await runTool(app, "typescript", ["--noEmit", "--pretty", "false"]);
  if (code === 0) return;
  const errors = Array.from(
    output.matchAll(/^(\S.*?)\((\d+),(\d+)\): error (.+)$/gm),
    ([, file = "", line, column, text]) =>
      `${file.replaceAll("\\", "/")}:${line}:${column}: ${text}`,
  );
  throw new Problems(errors.length > 0 ? errors : [`tsc: ${ending(output)}`]);
}

/** Builds the app for production. */
export async function buildApp(app: string): Promise<void> {
  const { code, output } = await runTool(app, "vite", ["build", "--logLevel", "warn"]);
  if (code === 0) return;
  const [, reason] = /error during build:\s*(.+)/.exec(output) ?? [];
  throw new Problems([`vite build: ${reason ?? ending(output)}`]);
}

/**
 * Packages for apps that need no installation of their own: a folder beside the system's other
 * temporary ones, made once for each list of packages and used by every checkout on this machine.
 */
export async function sharedPackages(manifest: object): Promise<string> {
  const text = JSON.stringify(manifest, null, 2);
  const key = createHash("sha256").update(text).digest("hex").slice(0, 12);
  const shared = join(tmpdir(), `glowyx-registry-packages-${key}`);
  if (existsSync(shared)) return shared;
  // Made under another name, so that nobody finds half of it.
  const folder = mkdtempSync(`${shared}-`);
  writeFileSync(join(folder, "package.json"), text);
  try {
    await install(folder);
    renameSync(folder, shared);
  } catch (error) {
    rmSync(folder, { recursive: true, force: true });
    // Another check was quicker.
    if (!existsSync(shared)) throw error;
  }
  return shared;
}

/** An app from the files of `fixtures`, a later one over an earlier one, with the packages of `packages`. */
export function linkedApp(app: string, packages: string, ...fixtures: string[]): string {
  mkdirSync(app, { recursive: true });
  for (const fixture of fixtures) cpSync(fixture, app, { recursive: true });
  cpSync(join(packages, "package.json"), join(app, "package.json"));
  symlinkSync(join(packages, "node_modules"), join(app, "node_modules"), "junction");
  return app;
}

/**
 * An npm that installs nothing and notes what it was asked to, for an app whose packages are there
 * already and belong to others. `asked()` gives the packages.
 */
export function quietNpm(folder: string): { env: Record<string, string>; asked(): string[] } {
  mkdirSync(folder, { recursive: true });
  const notes = join(folder, "asked.txt");
  writeFileSync(notes, "");
  writeFileSync(join(folder, "npm.cmd"), '@echo off\r\necho %*>>"%GLOWYX_NPM_NOTES%"\r\n');
  writeFileSync(join(folder, "npm"), '#!/bin/sh\necho "$*" >> "$GLOWYX_NPM_NOTES"\n');
  chmodSync(join(folder, "npm"), 0o755);
  // Windows calls it Path, and two variables that differ in their capitals are one too many.
  const path = Object.keys(process.env).find((name) => name.toLowerCase() === "path") ?? "PATH";
  return {
    env: { GLOWYX_NPM_NOTES: notes, [path]: `${folder}${delimiter}${process.env[path]}` },
    asked: () =>
      readFileSync(notes, "utf8")
        .split(/\s+/)
        .map((word) => word.replaceAll('"', ""))
        .filter((word) => word !== "" && word !== "install" && !word.startsWith("-")),
  };
}
