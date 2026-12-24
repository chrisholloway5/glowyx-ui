import { describe, expect, it } from "vitest";
import changelog from "./changelog.ts";

describe("getReleaseLine", () => {
  it("writes a short note as one bullet, with no commit hash", () => {
    const line = changelog.getReleaseLine({
      summary: "Add a delay prop to Tooltip.",
      commit: "abc",
    });
    expect(line).toBe("- Add a delay prop to Tooltip.");
  });

  it("keeps a second paragraph inside the bullet", () => {
    const line = changelog.getReleaseLine({ summary: "Breaking: rename it.\n\nUse `size`." });
    expect(line).toBe("- Breaking: rename it.\n\n  Use `size`.");
  });

  it("prints a note that has its own headings as it was written", () => {
    const summary = "The first release.\n\n#### Forms\n\n- Button";
    expect(changelog.getReleaseLine({ summary })).toBe(summary);
  });
});

describe("getDependencyReleaseLine", () => {
  it("adds nothing", () => {
    expect(changelog.getDependencyReleaseLine()).toBe("");
  });
});
