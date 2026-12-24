/** Reads what the tools say, and gives a line `<place>: <what is wrong>` for each problem. */
import { isAbsolute, relative } from "node:path";

const slashes = (path: string) => path.replaceAll("\\", "/");

/** A path as people name it: from the root of the repository. */
export const fromRoot = (root: string, path: string) =>
  slashes(isAbsolute(path) ? relative(root, path) : path);

/** Biome's `--reporter=github`: one line for each problem, warnings too. */
export function biomeProblems(root: string, output: string): string[] {
  return Array.from(
    output.matchAll(
      /^::(?:error|warning) title=([^,]*),file=([^,]*),line=(\d+),[^:]*?col=(\d+)[^:]*::(.*)$/gm,
    ),
    ([, rule = "", file = "", line, column, what]) => {
      const path = fromRoot(root, decodeURIComponent(file));
      return rule === "format"
        ? `${path}: isn't formatted: run npx biome check --write on it`
        : `${path}:${line}:${column}: ${rule}: ${what}`;
    },
  );
}

/** What tsc prints with a project in `folder`: the first line of each error. */
export function tscProblems(folder: string, output: string): string[] {
  return Array.from(
    output.matchAll(/^(.+?)\((\d+),(\d+)\): error (TS\d+: .*)$/gm),
    ([, file = "", line, column, what]) => {
      const parts = `${folder}/${slashes(file)}`.split("/");
      const path: string[] = [];
      for (const part of parts) {
        if (part === ".." && path.length > 0) path.pop();
        else if (part !== "." && part !== "") path.push(part);
      }
      return `${path.join("/")}:${line}:${column}: ${what}`;
    },
  );
}

/** Without the colours that tools print. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: they are such characters.
const plain = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, "");

/** The first lines of an error that say something, in one. */
export function gist(message: string, lines = 6): string {
  return plain(message)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !/^at |^(- Expected|\+ Received)\b/.test(line))
    .slice(0, lines)
    .join(" ")
    .slice(0, 500);
}

export interface VitestReport {
  testResults: {
    name: string;
    message?: string;
    assertionResults: { status: string; fullName: string; failureMessages?: string[] }[];
  }[];
}

/** Vitest's JSON report. */
export function vitestProblems(root: string, report: VitestReport): string[] {
  return report.testResults.flatMap(({ name, message, assertionResults }) => {
    const path = fromRoot(root, name);
    const failed = assertionResults
      .filter(({ status }) => status === "failed")
      .map(({ fullName, failureMessages }) => {
        return `${path}: ${fullName}: ${gist(failureMessages?.[0] ?? "failed")}`;
      });
    // A file that doesn't even load has no tests.
    return failed.length === 0 && message ? [`${path}: ${gist(message)}`] : failed;
  });
}

interface PlaywrightSuite {
  title: string;
  file: string;
  suites?: PlaywrightSuite[];
  specs: {
    title: string;
    file: string;
    tests: {
      projectName: string;
      status: "expected" | "unexpected" | "flaky" | "skipped";
      results: { errors?: { message?: string }[] }[];
    }[];
  }[];
}

export interface PlaywrightReport {
  suites: PlaywrightSuite[];
  errors: { message?: string }[];
}

/** pieces.spec.ts throws an error with a line for each thing that is wrong. */
const listed = (message: string) => {
  const [text = ""] = plain(message).split(/\n+(?=\s+at |\s*\d+ \|)/);
  return text
    .replace(/^Error: /, "")
    .split("\n")
    .filter(Boolean);
};

/** Playwright's JSON report. */
export function playwrightProblems(report: PlaywrightReport): { problems: string[]; ran: number } {
  let ran = 0;
  const visit = (suite: PlaywrightSuite, titles: string[]): string[] => [
    ...suite.specs.flatMap(({ title, tests }) =>
      tests.flatMap(({ status, projectName, results }) => {
        if (status !== "skipped") ran += 1;
        if (status !== "unexpected") return [];
        const place = `${[...titles, title].join(" ")}${/-/.test(projectName) ? ` (${projectName})` : ""}`;
        const message = results.at(-1)?.errors?.[0]?.message ?? "failed";
        const lines = projectName === "pieces" ? listed(message) : [gist(message)];
        return lines.map((line) => `${place}: ${line}`);
      }),
    ),
    // The outermost suites are the files.
    ...(suite.suites ?? []).flatMap((inner) => visit(inner, [...titles, inner.title])),
  ];
  const problems = report.suites.flatMap((suite) => visit(suite, []));
  return {
    problems: [...report.errors.map(({ message = "" }) => gist(message)), ...problems],
    ran,
  };
}

/** What a script of ours says went wrong: every line of its output. */
export function ownProblems(output: string): string[] {
  return output
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => /^\S.*?: \S/.test(line));
}
