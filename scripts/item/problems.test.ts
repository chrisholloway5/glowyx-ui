import { describe, expect, it } from "vitest";
import {
  biomeProblems,
  ownProblems,
  playwrightProblems,
  tscProblems,
  vitestProblems,
} from "./problems.ts";
import { problemsOf, stepLines, verdict } from "./report.ts";

const root = process.cwd();

describe("what the tools say", () => {
  it("is read from Biome", () => {
    const said = [
      `::error title=lint/a11y/useButtonType,file=${root.replaceAll(":", "%3A")}/a/b.tsx,line=2,endLine=2,col=18,endColumn=26::Give it a type.`,
      "::error title=format,file=a/b.tsx,line=1,endLine=1,col=2,endColumn=2::Formatter would have printed:",
      "Found 2 errors.",
    ].join("\n");
    expect(biomeProblems(root, said)).toEqual([
      "a/b.tsx:2:18: lint/a11y/useButtonType: Give it a type.",
      "a/b.tsx: isn't formatted: run npx biome check --write on it",
    ]);
  });

  it("is read from tsc, whose paths start in its project's folder", () => {
    const said =
      "../../packages/ui/src/a.ts(3,5): error TS2322: Not that.\n  More of it.\nsrc/b.tsx(1,1): error TS1: No.\n";
    expect(tscProblems("apps/docs", said)).toEqual([
      "packages/ui/src/a.ts:3:5: TS2322: Not that.",
      "apps/docs/src/b.tsx:1:1: TS1: No.",
    ]);
  });

  it("is read from Vitest, a file that doesn't load included", () => {
    const report = {
      testResults: [
        {
          name: `${root}/a.test.ts`,
          assertionResults: [
            { status: "passed", fullName: "one" },
            {
              status: "failed",
              fullName: "two",
              failureMessages: ["Error: \u001b[31m1\u001b[39m isn't 2\n    at a.test.ts:3"],
            },
          ],
        },
        { name: `${root}/b.test.ts`, message: "No such file", assertionResults: [] },
      ],
    };
    expect(vitestProblems(root, report)).toEqual([
      "a.test.ts: two: Error: 1 isn't 2",
      "b.test.ts: No such file",
    ]);
  });

  it("is read from Playwright, each line of a shared check by itself", () => {
    const spec = (
      title: string,
      projectName: string,
      status: "expected" | "unexpected",
      message = "",
    ) => ({
      title,
      file: "x",
      tests: [{ projectName, status, results: [{ errors: [{ message }] }] }],
    });
    const list = 'Error: x\n\n- Array []\n+ Array [\n+   "one \\"a\\"",\n+   "two",\n+ ]\n';
    const report = {
      errors: [],
      suites: [
        {
          title: "x",
          file: "x",
          specs: [
            spec("chip chip-basic: axe", "pieces", "unexpected", list),
            spec("chip chip-basic: rtl", "pieces", "expected"),
          ],
          suites: [
            {
              title: "chip",
              file: "x",
              specs: [spec("opens", "items-webkit", "unexpected", "Error: too late")],
            },
          ],
        },
      ],
    };
    expect(playwrightProblems(report)).toEqual({
      ran: 3,
      problems: [
        'chip chip-basic: axe: one "a"',
        "chip chip-basic: axe: two",
        "chip opens (items-webkit): Error: too late",
      ],
    });
  });

  it("is read from our own scripts, whose other lines are no problems", () => {
    expect(ownProblems("a/b.ts: has no title\n  below\nout of date\n")).toEqual([
      "a/b.ts: has no title",
    ]);
  });
});

describe("the report", () => {
  const outcomes = [
    { step: "files", seconds: 0.12, problems: [] },
    { step: "lint", seconds: 1, problems: ["a: b", "c: d"] },
    { step: "size", seconds: 0, problems: [], skipped: "no script" },
  ];

  it("has a line for each step, with what is wrong below it", () => {
    expect(outcomes.flatMap(stepLines)).toEqual([
      "  ok    files       0.1s",
      "  FAIL  lint        1.0s",
      "        a: b",
      "        c: d",
      "  skip  size        no script",
    ]);
  });

  it("ends with a verdict", () => {
    expect(verdict("chip", outcomes, 47.6)).toBe("FAIL chip: lint (2 problems) in 48s");
    expect(verdict("chip", outcomes.slice(0, 1), 3)).toBe("PASS chip in 3s");
  });

  it("gives each of several pieces its own problems, and all of them what is nobody's", () => {
    const owner = (path: string) => (path === "ui/chip.tsx" ? "chip" : undefined);
    const problems = [
      "ui/chip.tsx:3:5: wrong",
      "badge badge-basic (React 18, hydrating): differs",
      "lib/all.ts:1:1: wrong for everybody",
    ];
    const of = (id: string) => problemsOf(id, ["chip", "badge"], problems, owner);
    expect(of("chip")).toEqual([problems[0], problems[2]]);
    expect(of("badge")).toEqual([problems[1], problems[2]]);
  });
});
