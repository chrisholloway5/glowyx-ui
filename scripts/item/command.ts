/** Starts the tools that `npm run item` uses, and keeps what they say. */
import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { repo } from "../items/load.ts";

/** Each tool's own script: started with Node itself, no shell reads the arguments. */
export const tools = {
  biome: "node_modules/@biomejs/biome/bin/biome",
  tsc: "node_modules/typescript/bin/tsc",
  vitest: "node_modules/vitest/vitest.mjs",
  playwright: "node_modules/@playwright/test/cli.js",
} as const;

export interface Said {
  code: number;
  stdout: string;
  /** Both streams, as they came. */
  all: string;
}

export interface CommandOptions {
  /** From the root of the repository. */
  cwd?: string;
  env?: Readonly<Record<string, string>>;
  /** Where all it says is written, too. */
  log: string;
}

function run(command: string, args: readonly string[], shell: boolean, options: CommandOptions) {
  const { cwd = ".", env = {}, log } = options;
  // Plain text, whatever the terminal can do. With both set, Node warns about it.
  const { FORCE_COLOR: _, ...surroundings } = process.env;
  appendFileSync(log, `$ ${command} ${args.join(" ")}\n`);
  return new Promise<Said>((done, fail) => {
    const child = spawn(command, args, {
      cwd: join(repo, cwd),
      env: { ...surroundings, NO_COLOR: "1", ...env },
      stdio: ["ignore", "pipe", "pipe"],
      shell,
    });
    let [stdout, all] = ["", ""];
    const hear = (chunk: string) => {
      all += chunk;
      appendFileSync(log, chunk);
    };
    child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
      hear(chunk);
    });
    child.stderr?.setEncoding("utf8").on("data", hear);
    child.once("error", fail);
    child.once("close", (code) => done({ code: code ?? 1, stdout, all }));
  });
}

/** Runs a script with Node. */
export const node = (script: string, args: readonly string[], options: CommandOptions) =>
  run(process.execPath, [join(repo, script), ...args], false, options);

/** Runs a script of the root's package.json. npm is a .cmd on Windows, which only starts through a shell. */
export const npmRun = (script: string, options: CommandOptions) =>
  run("npm", ["run", script], process.platform === "win32", options);

/** A port nobody listens on. */
export function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const server = createServer();
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => done(typeof address === "object" && address ? address.port : 0));
    });
  });
}
