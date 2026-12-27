import { describe, expect, it } from "vitest";
import type { Right, RightsRole } from "./right-source.js";
import { changesOf, chooseRight, shownRights } from "./rights-table-rules.js";

const role: RightsRole = { id: "a", label: "A" };
const roles = new Map([["a", role]]);
const rights = new Map<string, Right>([
  ["see", { id: "see", label: "See" }],
  ["change", { id: "change", label: "Change", needs: ["see", "delete"] }],
  ["delete", { id: "delete", label: "Delete", needs: ["change"] }],
]);
const delete_ = rights.get("delete") as Right;

describe("rights table rules", () => {
  it("switches on all that is needed, also round a circle", () => {
    const { next, also } = chooseRight(roles, rights, {}, role, delete_, "allow");
    expect(also).toEqual(["change", "see"]);
    expect(next.a).toEqual({ delete: "allow", change: "allow", see: "allow" });
    expect(chooseRight(roles, rights, next, role, delete_, "deny").also).toEqual([]);
  });

  it("counts what differs, and takes inherit for deny where there is no role above", () => {
    const changed = changesOf([role], rights, { a: { see: "allow", change: "deny" } }, { a: {} });
    expect(changed).toEqual({ count: 1, rights: new Set(["see"]) });
  });

  it("leaves out the groups that the search empties", () => {
    const groups = [{ id: "g", label: "G", rights: [...rights.values()] }];
    expect(shownRights(groups, " DEL ", null)[0]?.rights).toHaveLength(1);
    expect(shownRights(groups, "", new Set())).toEqual([]);
  });
});
