/** This checkout's package as somebody installs it, for the scripts that do what a visitor does. */
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const repo = join(import.meta.dirname, "..", "..");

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
