/**
 * Says what npm has of the package today, for the two variables that content/on-npm.ts reads:
 *   npm view glowyx-ui version exports --json | node scripts/docs/ask-npm.ts >> "$GITHUB_ENV"
 * Whatever isn't the answer expected stops it, with exit 1 and nothing written: a site that takes a
 * bad answer for "npm has nothing" would tell every visitor to copy the source.
 */
import { text } from "node:stream/consumers";
import { pathToFileURL } from "node:url";

interface Answer {
  version?: unknown;
  exports?: unknown;
  error?: { code?: unknown; summary?: unknown };
}

/** The version that keeps the name until the first release. It has no components, and that is no mistake. */
const RESERVED = "0.0.0";

/** `NPM_VERSION=0.2.0` and `NPM_EXPORTS=. ./button ./theme.css`, a line each, from npm's answer. */
export function npmAnswer(text: string): string {
  let answer: Answer = {};
  try {
    answer = JSON.parse(text) ?? {};
  } catch {
    // The words below say it.
  }
  const { version, exports, error } = answer;
  const say = (what: unknown) => new Error(`npm didn't say what glowyx-ui holds: ${what}`);
  if (error) throw say(error.code ?? error.summary ?? "an error without a name");
  const paths = typeof exports === "object" && exports ? Object.keys(exports) : [];
  // The lines go into a file of variables, where a line of its own would set any other one.
  const plain = [version, ...paths].every((part) => typeof part === "string" && /^\S+$/.test(part));
  const whole = paths.includes(".") && (version === RESERVED || paths.includes("./button"));
  if (!plain || !whole) {
    throw say("no version with its paths");
  }
  return `NPM_VERSION=${version}\nNPM_EXPORTS=${paths.join(" ")}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    process.stdout.write(npmAnswer(await text(process.stdin)));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
