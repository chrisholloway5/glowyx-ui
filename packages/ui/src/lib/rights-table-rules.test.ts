import { describe, expect, it } from "vitest";
import type { RightState, RightsItem, RightsRole, RightsValue } from "./right-source.js";
import {
  cellsOf,
  changesOf,
  chooseRight,
  menuKey,
  nextState,
  picked,
  rightsTableLabels,
  shownRights,
} from "./rights-table-rules.js";

const role: RightsRole = { id: "a", label: "A" };
const roles = new Map([["a", role]]);
const rights = new Map<string, RightsItem>([
  ["see", { id: "see", label: "See" }],
  ["change", { id: "change", label: "Change", needs: ["see", "delete"] }],
  ["delete", { id: "delete", label: "Delete", needs: ["change"] }],
]);
const delete_ = rights.get("delete") as RightsItem;

describe("rights table rules", () => {
  it("switches on all that is needed, also round a circle", () => {
    const { next, also } = chooseRight(roles, rights, {}, role, delete_, "allow");
    expect(also).toEqual(["change", "see"]);
    expect(next.a).toEqual({ delete: "allow", change: "allow", see: "allow" });
    expect(chooseRight(roles, rights, next, role, delete_, "deny").also).toEqual([]);
  });

  it("counts what differs, and takes inherit for deny where there is no role above", () => {
    const changed = changesOf([role], rights, { a: { see: "allow", change: "deny" } }, { a: {} });
    expect(changed).toEqual({
      count: 1,
      rights: new Set(["see"]),
      roles: new Map([["a", 1]]),
    });
  });

  it("leaves out the groups that the search empties", () => {
    const groups = [{ id: "g", label: "G", rights: [...rights.values()] }];
    expect(shownRights(groups, " DEL ", null)[0]?.rights).toHaveLength(1);
    expect(shownRights(groups, "", new Set())).toEqual([]);
  });

  it("offers no next state where there is one alone", () => {
    const only = { id: "see", label: "See", states: ["allow"] } as const;
    expect(nextState({ a: { see: "allow" } }, role, only)).toBeUndefined();
    expect(nextState({}, role, only)).toBe("allow");
  });

  it("writes large numbers, and what goes with a right", () => {
    expect(rightsTableLabels.unsaved(1200)).toBe("1,200 changes not saved");
    expect(rightsTableLabels.unsaved(1)).toBe("1 change not saved");
    expect(rightsTableLabels.also(["See", "Change"])).toBe("Also on: See, Change");
    expect(rightsTableLabels.roleChanged("Editor", 2)).toBe("Editor (2 not saved)");
  });

  it("switches on what is needed as far as it can be given, and nothing for a no", () => {
    const states = (...list: RightState[]) => list;
    const needy: RightsItem = {
      id: "write",
      label: "Write",
      needs: ["read", "sign", "gone", "no"],
    };
    const all = new Map<string, RightsItem>([
      ["write", needy],
      ["read", { id: "read", label: "Read", states: states("allow", "own", "deny") }],
      ["sign", { id: "sign", label: "Sign" }],
      ["no", { id: "no", label: "No", states: states("deny") }],
    ]);
    const choose = (state: RightState) => chooseRight(roles, all, {}, role, needy, state);
    expect(choose("own").next.a).toEqual({ write: "own", read: "own", sign: "allow" });
    expect(choose("own").also).toEqual(["read", "sign"]);
    expect(choose("allow").next.a).toEqual({ write: "allow", read: "allow", sign: "allow" });
    expect(choose("deny")).toEqual({ next: { a: { write: "deny" } }, also: [] });
    // What is there already stays as it is.
    const has = { a: { read: "own" } } as const;
    expect(chooseRight(roles, all, has, role, needy, "allow").next.a?.read).toBe("own");
  });

  it("marks what isn't saved, and nothing else", () => {
    const value = { a: { see: "allow", change: "allow" } } as const;
    const marks = (saved: RightsValue | undefined) =>
      ["see", "change"].map((id) => {
        const right = rights.get(id) as RightsItem;
        return cellsOf(rightsTableLabels, roles, [role], right, value, saved)[0]?.changed;
      });
    expect(marks({ a: { see: "allow" } })).toEqual([false, true]);
    expect(marks(undefined)).toEqual([false, false]);
  });

  it("says what a choice switched on besides", () => {
    const say = (right: string, state: RightState) =>
      picked(rightsTableLabels, roles, rights, {}, role, rights.get(right) as RightsItem, state)[2];
    expect(say("delete", "allow")).toBe("A, Delete: allowed. Also on: Change, See");
    expect(say("see", "allow")).toBe("A, See: allowed");
  });

  it("asks for the menu with its key and with Shift and F10, and not with Shift alone", () => {
    const asks = (key: string, shiftKey: boolean) =>
      menuKey({ key, shiftKey, repeat: false, preventDefault: () => {} });
    expect([asks("ContextMenu", false), asks("F10", true)]).toEqual([true, true]);
    expect([asks("F10", false), asks("Tab", true)]).toEqual([false, false]);
  });
});
