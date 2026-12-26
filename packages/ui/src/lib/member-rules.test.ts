import { describe, expect, it } from "vitest";
import { type Member, sampleMembers, sampleRoles } from "./account-data.js";
import {
  canChangeRole,
  canInvite,
  canRemove,
  managingRank,
  type RuledMember,
  rolesFor,
} from "./member-rules.js";

function memberOf(role: string, more: Partial<RuledMember> = {}): RuledMember {
  return { id: `${role}-1`, role, status: "active", ...more };
}

const owner = memberOf("owner");
const admin = memberOf("admin");
const editor = memberOf("editor");
const guest = memberOf("guest");
const team = [owner, admin, editor, guest];
const yes = { allowed: true };
const no = (reason: string) => ({ allowed: false, reason });

const change = (actor: RuledMember, target: RuledMember, role: string, members = team) =>
  canChangeRole(actor, target, role, members, sampleRoles);
const remove = (actor: RuledMember, target: RuledMember, members = team) =>
  canRemove(actor, target, members, sampleRoles);

describe("the last owner", () => {
  const second = memberOf("owner", { id: "owner-2" });

  it("can't step down or leave", () => {
    expect(change(owner, owner, "admin")).toEqual(no("last-owner"));
    expect(remove(owner, owner)).toEqual(no("last-owner"));
  });

  it("isn't the last one once somebody else owns it too", () => {
    const members = [...team, second];
    expect(remove(owner, owner, members)).toEqual(yes);
    expect(remove(owner, second, members)).toEqual(yes);
    expect(change(owner, second, "guest", members)).toEqual(yes);
  });

  it.each(["invited", "suspended"] as const)("is still the last beside one who is %s", (status) => {
    const other = { ...second, status };
    const members = [...team, other];
    expect(change(owner, owner, "admin", members)).toEqual(no("last-owner"));
    expect(remove(owner, owner, members)).toEqual(no("last-owner"));
    // Whom nobody misses can go.
    expect(remove(owner, other, members)).toEqual(yes);
    expect(change(owner, other, "guest", members)).toEqual(yes);
  });

  it("is told by the highest rank, and not by a name", () => {
    const roles = [
      { id: "crew", rank: 10 },
      { id: "captain", rank: 90 },
      { id: "pilot", rank: 90 },
    ];
    const captain = memberOf("captain");
    const pilot = memberOf("pilot");
    const crew = memberOf("crew");
    expect(canRemove(captain, captain, [captain, crew], roles)).toEqual(no("last-owner"));
    expect(canRemove(captain, captain, [captain, pilot, crew], roles)).toEqual(yes);
    // One who takes another role of that rank leaves no gap. It is their own role all the same.
    expect(canChangeRole(captain, captain, "pilot", [captain, crew], roles)).toEqual(no("self"));
  });
});

describe("canChangeRole", () => {
  it("lets an admin change people up to admins, and to be admins", () => {
    const other = memberOf("admin", { id: "admin-2" });
    expect(change(admin, editor, "guest")).toEqual(yes);
    expect(change(admin, guest, "admin")).toEqual(yes);
    expect(change(admin, other, "editor")).toEqual(yes);
  });

  it("doesn't let an admin make an owner or change one", () => {
    expect(change(admin, editor, "owner")).toEqual(no("higher-rank"));
    expect(change(admin, owner, "guest")).toEqual(no("higher-rank"));
    expect(change(owner, editor, "owner")).toEqual(yes);
  });

  it("lets nobody change their own role, up or down", () => {
    const members = [...team, memberOf("owner", { id: "owner-2" })];
    expect(change(admin, admin, "owner")).toEqual(no("self"));
    expect(change(admin, admin, "editor")).toEqual(no("self"));
    expect(change(owner, owner, "editor", members)).toEqual(no("self"));
  });

  it("is only for those who look after people", () => {
    expect(change(editor, guest, "guest")).toEqual(no("no-right"));
    expect(change({ ...admin, status: "suspended" }, guest, "editor")).toEqual(no("no-right"));
    expect(change(memberOf("a role that is gone"), guest, "editor")).toEqual(no("no-right"));
    expect(managingRank).toBe(sampleRoles.find(({ id }) => id === "admin")?.rank);
  });

  it("leaves whom a directory keeps alone, for an owner too", () => {
    expect(change(owner, { ...editor, managed: true }, "guest")).toEqual(no("managed"));
  });

  it("gives no role that isn't there, but takes one from somebody", () => {
    expect(change(owner, editor, "a role that is gone")).toEqual(no("higher-rank"));
    expect(change(admin, memberOf("a role that is gone"), "guest")).toEqual(yes);
  });
});

describe("canRemove", () => {
  it("lets everybody leave, and those who look after people remove others", () => {
    expect(remove(guest, guest)).toEqual(yes);
    expect(remove(admin, admin)).toEqual(yes);
    expect(remove(admin, editor)).toEqual(yes);
    expect(remove(editor, guest)).toEqual(no("no-right"));
    expect(remove(admin, owner)).toEqual(no("higher-rank"));
  });

  it("leaves whom a directory keeps alone, also when they want to leave", () => {
    const kept = { ...editor, managed: true };
    expect(remove(admin, kept)).toEqual(no("managed"));
    expect(remove(kept, kept)).toEqual(no("managed"));
  });
});

describe("canInvite", () => {
  const invite = (actor: RuledMember, role: string, seats?: Parameters<typeof canInvite>[3]) =>
    canInvite(actor, role, sampleRoles, seats);

  it("needs a free seat for each", () => {
    expect(invite(admin, "editor", { seats: 10, used: 9 })).toEqual(yes);
    expect(invite(admin, "editor", { seats: 9, used: 9 })).toEqual(no("no-seats"));
    expect(invite(admin, "editor", { seats: 10, used: 8, count: 2 })).toEqual(yes);
    expect(invite(admin, "editor", { seats: 10, used: 8, count: 3 })).toEqual(no("no-seats"));
  });

  it("has no end where nobody counts seats", () => {
    expect(invite(admin, "editor")).toEqual(yes);
    expect(invite(admin, "editor", { used: 400 })).toEqual(yes);
    expect(invite(admin, "editor", { seats: null, used: 400 })).toEqual(yes);
    expect(invite(admin, "editor", { seats: 0, used: 0 })).toEqual(no("no-seats"));
  });

  it("goes by rank before it goes by seats", () => {
    expect(invite(admin, "owner", { seats: 9, used: 9 })).toEqual(no("higher-rank"));
    expect(invite(editor, "guest", { seats: 9, used: 1 })).toEqual(no("no-right"));
  });

  it("has nothing to do with a change of role in a full house", () => {
    expect(invite(admin, "editor", { seats: team.length, used: team.length })).toEqual(
      no("no-seats"),
    );
    expect(change(admin, guest, "editor")).toEqual(yes);
  });
});

describe("rolesFor", () => {
  const ids = (actor: RuledMember) => rolesFor(actor, sampleRoles).map(({ id }) => id);

  it("lists what somebody may give, in the order of the roles", () => {
    expect(ids(owner)).toEqual(["owner", "admin", "editor", "bookkeeping", "guest"]);
    expect(ids(admin)).toEqual(["admin", "editor", "bookkeeping", "guest"]);
    expect(rolesFor(admin, sampleRoles)[0]).toBe(sampleRoles[1]);
  });

  it("is empty for those who look after nobody", () => {
    expect([ids(editor), ids(guest), ids({ ...owner, status: "suspended" })]).toEqual([[], [], []]);
  });

  it("offers what canChangeRole allows, and nothing else", () => {
    for (const actor of team) {
      for (const target of team.filter(({ id }) => id !== actor.id)) {
        const allowed = sampleRoles.filter(({ id }) => change(actor, target, id).allowed);
        if (allowed.length > 0) expect(allowed).toEqual(rolesFor(actor, sampleRoles));
      }
    }
  });
});

it("takes the sample members as they are", () => {
  const [ada, priyanka] = sampleMembers as [Member, Member];
  expect(canRemove(ada, ada, sampleMembers, sampleRoles)).toEqual(no("last-owner"));
  expect(canRemove(ada, priyanka, sampleMembers, sampleRoles)).toEqual(yes);
});
