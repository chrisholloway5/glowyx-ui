import { describe, expect, it } from "vitest";
import { npmAnswer } from "./ask-npm.ts";

const answer = (version: string, ...paths: string[]) =>
  JSON.stringify({ version, exports: Object.fromEntries(paths.map((path) => [path, {}])) });

describe("npmAnswer", () => {
  it("gives the version and the paths, a line each", () => {
    expect(npmAnswer(answer("0.2.0", ".", "./button", "./theme.css"))).toBe(
      "NPM_VERSION=0.2.0\nNPM_EXPORTS=. ./button ./theme.css\n",
    );
  });

  it("takes the version that only keeps the name for what it is", () => {
    expect(npmAnswer(answer("0.0.0", ".", "./theme.css"))).toBe(
      "NPM_VERSION=0.0.0\nNPM_EXPORTS=. ./theme.css\n",
    );
  });

  it("passes on what npm says is wrong", () => {
    expect(() => npmAnswer('{"error":{"code":"ECONNREFUSED"}}')).toThrow(
      "npm didn't say what glowyx-ui holds: ECONNREFUSED",
    );
  });

  it.each([
    ["nothing at all", ""],
    ["null", "null"],
    ["words that aren't JSON", "npm warn old lockfile"],
    ["a version alone", '{"version":"0.2.0"}'],
    ["a version as text", '"0.2.0"'],
    ["paths without a component", answer("0.2.0", ".", "./theme.css")],
    ["paths without the package itself", answer("0.2.0", "./button")],
    ["a line break in the version", answer("0.2.0\nNODE_OPTIONS=x", ".", "./button")],
    ["a line break in a path", answer("0.2.0", ".", "./button", "./a\nPATH=x")],
    ["a space in a path", answer("0.2.0", ".", "./button", "./a b")],
  ])("refuses %s", (_, text) => {
    expect(() => npmAnswer(text)).toThrow(/no version with its paths$/);
  });
});
