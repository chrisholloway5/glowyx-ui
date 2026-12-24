import { afterEach, describe, expect, it, vi } from "vitest";
import { notOnNpm, npmVersion, onNpm } from "./on-npm.ts";
import { readRepo } from "./repo.ts";

afterEach(() => vi.unstubAllEnvs());

describe("what npm has", () => {
  it("is everything until the deploy has asked", () => {
    vi.stubEnv("NPM_EXPORTS", "");
    expect(onNpm("dock")).toBe(true);
  });

  it("is then what npm said", () => {
    vi.stubEnv("NPM_EXPORTS", ". ./button ./button-group");
    expect(onNpm("button")).toBe(true);
    expect(onNpm("dock")).toBe(false);
    expect(onNpm("group")).toBe(false);
  });

  it("is said in one sentence", () => {
    expect(notOnNpm("Dock")).toBe(
      "Dock isn't in the version on npm yet. It comes with the next one. Until then, copy the source.",
    );
  });

  it("has the package's own version until npm gives another", () => {
    vi.stubEnv("NPM_VERSION", "");
    expect(npmVersion()).toBe(JSON.parse(readRepo("packages/ui/package.json")).version);
    vi.stubEnv("NPM_VERSION", "0.9.0");
    expect(npmVersion()).toBe("0.9.0");
  });
});
