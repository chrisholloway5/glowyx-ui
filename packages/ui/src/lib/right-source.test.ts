import { describe, expect, it } from "vitest";
import { effectiveRights, type RightsGroup, type RightsRole } from "./right-source.js";

const roles: RightsRole[] = [
  { id: "member", label: "Member" },
  { id: "editor", label: "Editor", above: "member" },
  { id: "admin", label: "Admin", above: "editor" },
];
const groups: RightsGroup[] = [
  { id: "plans", label: "Plans", rights: [{ id: "see", label: "See" }] },
];

describe("effectiveRights", () => {
  it("takes the nearest role of a chain of three that says something", () => {
    const got = effectiveRights(roles, groups, { member: { see: "allow" } });
    expect(got.admin?.see).toEqual({ state: "allow", source: { kind: "role", label: "Member" } });
    expect(got.member?.see?.source.kind).toBe("own");
  });

  it("lets a role's own deny beat an allow from above, and the other way round", () => {
    const denied = effectiveRights(roles, groups, {
      member: { see: "allow" },
      editor: { see: "deny" },
    });
    expect(denied.editor?.see?.state).toBe("deny");
    expect(denied.admin?.see?.source.label).toBe("Editor");
    const allowed = effectiveRights(roles, groups, {
      member: { see: "deny" },
      editor: { see: "own" },
    });
    expect(allowed.editor?.see?.state).toBe("own");
  });

  it("gives nothing where nobody says anything, also in a circle", () => {
    const circle: RightsRole[] = [
      { id: "a", label: "A", above: "b" },
      { id: "b", label: "B", above: "a" },
    ];
    expect(effectiveRights(circle, groups, {}).a?.see).toEqual({
      state: "deny",
      source: { kind: "rule", label: "Not given" },
    });
    const german = effectiveRights(circle, groups, {}, "Nicht vergeben");
    expect(german.a?.see?.source.label).toBe("Nicht vergeben");
    expect(effectiveRights(circle, groups, { b: { see: "allow" } }).a?.see?.source.label).toBe("B");
  });

  it("goes on to the role above where one says that it takes from there", () => {
    const got = effectiveRights(roles, groups, {
      member: { see: "allow" },
      editor: { see: "inherit" },
    });
    expect(got.editor?.see).toEqual({ state: "allow", source: { kind: "role", label: "Member" } });
  });
});
