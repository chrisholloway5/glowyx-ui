// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type MemberActions, SettingsMembers, type SettingsMembersProps } from "./settings-members";
import * as data from "./settings-members-data";
import { labels, type Member, members } from "./settings-members-data";
import { isRaised, owns, rolesFor, whyNoRemoval, whyNoRole } from "./settings-members-rules";

afterEach(cleanup);

const { tableLabels, roles } = data;
const tendai = members[3] as Member;
const priyanka = members[1] as Member;

testSectionContract(SettingsMembers, {
  looks: [
    { me: "elena-marchettini" },
    { defaultTab: "invited" },
    { defaultTab: "requests" },
    // Alone, with a name whose initials are one letter: two would count as an English word.
    { me: "lestariningsih", members: [{ ...(members[5] as Member), role: "owner" }] },
    { members: [], loading: true },
  ],
  data,
  // Only a browser says aloud that the table is loading, half a second after the script is there.
  changing: "[data-slot=announcer]",
  addresses: ["members"],
  later: [
    // Drawn with a row that needs it, in a menu, a dialog or the sheet, or on another tab.
    ...Object.values(labels).filter((one): one is string => typeof one === "string"),
    ...Object.values(tableLabels).flatMap((group) =>
      Object.values(group).filter((one): one is string => typeof one === "string"),
    ),
    ...roles.flatMap(({ name, text }) => [name, text]),
    ...data.invitations.flatMap(({ invitedBy }) => [invitedBy]),
    ...data.requests.flatMap(({ name, note = "" }) => [name, note]),
    data.team.name,
  ],
});

const actionsWith = (own: Partial<MemberActions> = {}): MemberActions => ({
  setRole: vi.fn(async () => {}),
  suspend: vi.fn(async () => {}),
  remove: vi.fn(async () => {}),
  leave: vi.fn(async () => {}),
  sendAgain: vi.fn(async () => {}),
  withdraw: vi.fn(async () => {}),
  answer: vi.fn(async () => {}),
  ...own,
});

function show(props: SettingsMembersProps = {}) {
  const actions = props.actions ?? actionsWith();
  const drawn = (more: SettingsMembersProps = {}) => (
    <SettingsMembers
      invitations={data.invitations}
      requests={data.requests}
      members={members}
      now={data.now}
      {...props}
      actions={actions}
      {...more}
    />
  );
  const { rerender } = render(drawn());
  return {
    user: userEvent.setup(),
    actions,
    /** As when the page has loaded something newer. */
    hand: (more: SettingsMembersProps) => rerender(drawn(more)),
  };
}

/** An answer that comes when the test says so. */
function later<Value = void>() {
  let resolve: (value: Value) => void = () => {};
  const promise = new Promise<Value>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const row = (name: string) => {
  const found = screen.getAllByRole("row").find((one) => one.textContent?.includes(name));
  if (!found) throw new Error(`There is no row of ${name}.`);
  return found;
};
const roleOf = (name: string) => screen.getByRole("combobox", { name: labels.roleOf(name) });
type User = ReturnType<typeof userEvent.setup>;

async function pick(user: User, name: string, role: string) {
  await user.click(roleOf(name));
  await user.click(await screen.findByRole("option", { name: new RegExp(`^${role}`) }));
}
async function openMenu(user: User, name: string) {
  await user.click(screen.getByRole("button", { name: labels.actionsFor(name) }));
  return screen.findByRole("menu");
}

describe("the rules", () => {
  const look = (id: string, all: readonly Member[] = members) => ({
    me: all.find((one) => one.id === id),
    owners: all.filter((one) => owns(one, roles)).length,
    roles,
  });

  it("keep an owner in the workspace", () => {
    const ada = members[0] as Member;
    expect(whyNoRole(ada, look("ada-berg"))).toBe("last-owner");
    expect(whyNoRemoval(ada, look("ada-berg"))).toBe("last-owner");
    // A suspended second owner is none.
    const two = members.map((one) => (one === priyanka ? { ...one, role: "owner" } : one));
    expect(whyNoRemoval(ada, look("ada-berg", two))).toBeNull();
    const off = two.map((one) =>
      one.id === priyanka.id ? { ...one, status: "suspended" as const } : one,
    );
    expect(whyNoRemoval(ada, look("ada-berg", off))).toBe("last-owner");
  });

  it("give nobody a role above one's own, and nobody their own", () => {
    expect(rolesFor(look("priyanka-venkataraghavan")).map(({ id }) => id)).not.toContain("owner");
    expect(whyNoRole(priyanka, look(priyanka.id))).toBe("own");
    expect(whyNoRemoval(priyanka, look(priyanka.id))).toBeNull();
    expect(whyNoRole(tendai, look(tendai.id))).toBe("no-right");
    const two = [...members, { ...tendai, id: "two", role: "owner" }];
    expect(whyNoRole(two.at(-1) as Member, look(priyanka.id, two))).toBe("above");
    expect(whyNoRole({ ...tendai, keptBy: "Northpass" }, look("ada-berg"))).toBe("kept");
  });

  it("know when a role lets somebody change others", () => {
    expect(isRaised("editor", "admin", roles)).toBe(true);
    expect(isRaised("owner", "admin", roles)).toBe(false);
    expect(isRaised("guest", "editor", roles)).toBe(false);
  });
});

describe("a role", () => {
  it("changes at once when it isn't raised to one that changes others", async () => {
    const { user, actions } = show();
    await pick(user, tendai.name, "Guest");
    expect(actions.setRole).toHaveBeenCalledWith(
      { ids: [tendai.id], role: "guest" },
      expect.anything(),
    );
    expect(await screen.findByText(labels.isNow(tendai.name, "Guest"))).toBeInTheDocument();
    expect(roleOf(tendai.name)).toHaveTextContent("Guest");
  });

  it("asks once before somebody becomes an admin, and says what they may do then", async () => {
    const { user, actions } = show();
    await pick(user, tendai.name, "Admin");
    const dialog = await screen.findByRole("alertdialog", {
      name: labels.raise(tendai.name, "Admin"),
    });
    expect(dialog).toHaveTextContent("Invites and removes people");
    expect(actions.setRole).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: labels.cancel }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(roleOf(tendai.name)).toHaveTextContent("Editor");
    await pick(user, tendai.name, "Admin");
    await user.click(await screen.findByRole("button", { name: labels.doRaise("Admin") }));
    await waitFor(() => expect(roleOf(tendai.name)).toHaveTextContent("Admin"));
  });

  it("goes back when the server says no, and says why in that row", async () => {
    const setRole: MemberActions["setRole"] = async () => ({ ok: false, message: "Not today." });
    const { user } = show({ actions: actionsWith({ setRole }) });
    await pick(user, tendai.name, "Guest");
    expect(await within(row(tendai.name)).findByRole("alert")).toHaveTextContent("Not today.");
    expect(roleOf(tendai.name)).toHaveTextContent("Editor");
  });

  it("doesn't say that nothing has changed when no answer came", async () => {
    const setRole: MemberActions["setRole"] = async () => {
      throw new Error("offline");
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { user } = show({ actions: actionsWith({ setRole }) });
    await pick(user, tendai.name, "Guest");
    expect(await within(row(tendai.name)).findByRole("alert")).toHaveTextContent(labels.offline);
    vi.restoreAllMocks();
  });
});

describe("removing", () => {
  it("names what becomes of the work, and leads to the next row", async () => {
    const { user, actions } = show();
    const menu = await openMenu(user, tendai.name);
    await user.click(within(menu).getByRole("menuitem", { name: labels.remove }));
    const dialog = await screen.findByRole("alertdialog", { name: labels.askRemove(tendai.name) });
    expect(dialog).toHaveTextContent("Their 14 plans stay here and go to you.");
    await user.click(within(dialog).getByRole("button", { name: labels.remove }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(actions.remove).toHaveBeenCalledWith([tendai.id], expect.anything());
    expect(screen.queryByText(tendai.name)).toBeNull();
    expect(screen.getByText(labels.isRemoved(tendai.name))).toBeInTheDocument();
    await waitFor(() =>
      expect(row("Layla Haddadin")).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it("stays and says why when it didn't work", async () => {
    const remove: MemberActions["remove"] = async () => ({ ok: false, message: "They pay." });
    const { user } = show({ actions: actionsWith({ remove }) });
    const menu = await openMenu(user, tendai.name);
    await user.click(within(menu).getByRole("menuitem", { name: labels.remove }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: labels.remove }));
    expect(await within(dialog).findByText("They pay.")).toBeInTheDocument();
    expect(screen.getAllByText(tendai.name).length).toBeGreaterThan(0);
  });

  it("isn't there for the last owner, with a reason to read", async () => {
    const { user } = show();
    expect(row("Ada Berg")).toHaveTextContent(labels.onlyOwner);
    expect(screen.queryByRole("combobox", { name: labels.roleOf("Ada Berg") })).toBeNull();
    const menu = await openMenu(user, "Ada Berg");
    const leave = within(menu).getByRole("menuitem", { name: new RegExp(labels.leave) });
    expect(leave).toHaveAttribute("aria-disabled", "true");
    expect(leave).toHaveTextContent(labels.whyOnlyOwner);
  });

  it("is called leaving in one's own row", async () => {
    const { user, actions } = show({ me: priyanka.id });
    const menu = await openMenu(user, priyanka.name);
    expect(within(menu).queryByRole("menuitem", { name: labels.remove })).toBeNull();
    await user.click(within(menu).getByRole("menuitem", { name: labels.leave }));
    const dialog = await screen.findByRole("alertdialog", {
      name: labels.askLeave("Harbour Studio"),
    });
    await user.click(within(dialog).getByRole("button", { name: labels.doLeave }));
    expect(await screen.findByText(labels.left("Harbour Studio"))).toBeInTheDocument();
    expect(actions.leave).toHaveBeenCalled();
  });
});

describe("several at once", () => {
  it("does it for those that are allowed, and keeps the others with their reasons", async () => {
    const suspend: MemberActions["suspend"] = async () => ({
      ok: true,
      data: { refused: { [tendai.id]: "They approve a plan right now." } },
    });
    const { user } = show({ actions: actionsWith({ suspend }) });
    expect(screen.getByRole("checkbox", { name: /^Select Ada Berg/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.click(screen.getByRole("checkbox", { name: /^Select Tendai/ }));
    await user.click(screen.getByRole("checkbox", { name: /^Select Layla/ }));
    await user.click(await screen.findByRole("button", { name: labels.suspend }));
    expect(await within(row("Tendai")).findByRole("alert")).toHaveTextContent("They approve");
    expect(row("Layla")).toHaveTextContent(labels.suspended);
    expect(row("Tendai")).not.toHaveTextContent(labels.suspended);
    expect(
      screen.getByText(`${labels.isSuspended("Layla Haddadin")} ${labels.someStayed(1)}`),
    ).toBeInTheDocument();
  });
});

describe("whoever may change nobody", () => {
  it("reads whom to ask, and has only their own way out", async () => {
    const { user } = show({ me: "elena-marchettini" });
    expect(screen.getByText(labels.noRight("Ada Berg"))).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: labels.roleOf(tendai.name) })).toBeNull();
    expect(screen.queryByRole("link", { name: labels.invite })).toBeNull();
    const menu = await openMenu(user, tendai.name);
    expect(
      within(menu).getByRole("menuitem", { name: new RegExp(labels.remove) }),
    ).toHaveTextContent(labels.whyNoRight);
  });
});

describe("what somebody may not know", () => {
  const hidden = members.map(({ twoFactor: _, ...one }) => one);

  it("isn't guessed: nothing is said of a second step that the server left out", async () => {
    const { user } = show({ me: tendai.id, members: hidden });
    expect(screen.queryByRole("columnheader", { name: labels.secondStep })).toBeNull();
    expect(screen.queryByText(labels.secondStepOn)).toBeNull();
    expect(screen.queryByText(labels.secondStepOff)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Filters" }));
    // The filters are open, and the one for the state is among them.
    expect((await screen.findAllByText(labels.state)).length).toBeGreaterThan(0);
    expect(screen.queryByText(labels.secondStep)).toBeNull();
    await user.keyboard("{Escape}");
    await user.click(screen.getByText(priyanka.name));
    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByText(labels.lastActive)).toBeTruthy();
    expect(within(sheet).queryByText(labels.secondStep)).toBeNull();
  });

  it("leaves the place empty of a single person whose second step isn't told", () => {
    show({ members: [members[0] as Member, ...hidden.slice(1)] });
    expect(screen.getByRole("columnheader", { name: labels.secondStep })).toBeTruthy();
    expect(within(row(priyanka.name)).queryByText(labels.secondStepOff)).toBeNull();
    expect(within(row(priyanka.name)).queryByText(labels.secondStepOn)).toBeNull();
  });

  it("has no tab for invitations that they may not see, not even with a nought", () => {
    show({ me: tendai.id, invitations: null, requests: [], defaultTab: "invited" });
    expect(screen.queryByRole("tab", { name: new RegExp(`^${labels.invited}`) })).toBeNull();
    expect(row(priyanka.name)).toBeTruthy();
  });

  it("doesn't call somebody alone while it can't tell who was invited", () => {
    const [one] = members as [Member];
    show({ me: one.id, members: [one], invitations: null, requests: [] });
    expect(screen.queryByText(labels.alone)).toBeNull();
  });
});

describe("one person", () => {
  it("opens in a sheet with all that the row offers", async () => {
    const { user, actions } = show();
    await user.click(within(row(tendai.name)).getByRole("button", { name: /^Tendai Muroyi/ }));
    const sheet = await screen.findByRole("dialog", { name: tendai.name });
    expect(
      within(sheet).getByRole("combobox", { name: labels.roleOf(tendai.name) }),
    ).toBeInTheDocument();
    expect(sheet).toHaveTextContent(/June 18, 2026/);
    await user.click(within(sheet).getByRole("button", { name: labels.suspend }));
    expect(actions.suspend).toHaveBeenCalled();
    await user.click(within(sheet).getByRole("button", { name: labels.remove }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: labels.remove }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByText(tendai.name)).toBeNull();
  });
});

describe("those who aren't there yet", () => {
  it("can be sent an invitation that has run out again", async () => {
    const { user, actions } = show({ defaultTab: "invited" });
    expect(screen.getByText(labels.expired("June 4, 2026"))).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: labels.sendAgainTo("grace.nabwire@example.com") }),
    );
    expect(await screen.findByText(labels.sentNow)).toBeInTheDocument();
    expect(actions.sendAgain).toHaveBeenCalledWith("invitation-1", expect.anything());
  });

  it("lose an invitation that is withdrawn, and the focus goes to the next one", async () => {
    const { user } = show({ defaultTab: "invited" });
    const [first, second] = data.invitations.map(({ email }) => email) as [string, string];
    await user.click(screen.getByRole("button", { name: labels.withdrawOf(first) }));
    expect(await screen.findByText(labels.isWithdrawn(first))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: labels.sendAgainTo(second) })).toHaveFocus();
  });

  it("are let in with a role", async () => {
    const { user, actions } = show({ defaultTab: "requests" });
    const { id, name } = data.requests[0] as data.JoinRequest;
    await user.click(screen.getByRole("button", { name: labels.letInOf(name) }));
    expect(actions.answer).toHaveBeenCalledWith({ id, role: "editor" }, expect.anything());
    expect(await screen.findByText(labels.isLetIn(name, "Editor"))).toBeInTheDocument();
    expect(screen.getByText(labels.noRequests)).toBeInTheDocument();
  });

  it("have been answered by another admin meanwhile, whose name is said", async () => {
    const answer: MemberActions["answer"] = async () => ({
      ok: true,
      data: { answeredBy: priyanka.name, isLetIn: true },
    });
    const { user } = show({ defaultTab: "requests", actions: actionsWith({ answer }) });
    const { name } = data.requests[0] as data.JoinRequest;
    await user.click(screen.getByRole("button", { name: labels.declineOf(name) }));
    expect(await screen.findByText(labels.wasLetIn(name, priyanka.name))).toBeInTheDocument();
  });
});

describe("a page that hands in something newer", () => {
  const suspended = members.map((one) =>
    one === tendai ? { ...one, status: "suspended" as const } : one,
  );

  it("keeps what was changed here while it says the same as before", async () => {
    const { user, hand } = show();
    await pick(user, tendai.name, "Guest");
    await waitFor(() => expect(roleOf(tendai.name)).toHaveTextContent("Guest"));
    hand({ members: members.map((one) => ({ ...one })) });
    expect(roleOf(tendai.name)).toHaveTextContent("Guest");
    hand({ members: suspended });
    expect(roleOf(tendai.name)).toHaveTextContent("Editor");
    // And doesn't bring the older change back with an older list.
    hand({ members });
    expect(roleOf(tendai.name)).toHaveTextContent("Editor");
  });

  it("closes the sheet of somebody who has gone, and can still ask questions", async () => {
    const { user, hand } = show();
    await user.click(within(row(tendai.name)).getByRole("button", { name: /^Tendai Muroyi/ }));
    await screen.findByRole("dialog", { name: tendai.name });
    hand({ members: members.filter((one) => one !== tendai) });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const menu = await openMenu(user, "Layla Haddadin");
    await user.click(within(menu).getByRole("menuitem", { name: labels.remove }));
    expect(await screen.findByRole("alertdialog")).toBeVisible();
  });

  it("does nothing to somebody who has become an owner since the question was asked", async () => {
    const { user, actions, hand } = show({ me: priyanka.id });
    const menu = await openMenu(user, tendai.name);
    await user.click(within(menu).getByRole("menuitem", { name: labels.remove }));
    const dialog = await screen.findByRole("alertdialog");
    hand({ members: members.map((one) => (one === tendai ? { ...one, role: "owner" } : one)) });
    await user.click(within(dialog).getByRole("button", { name: labels.remove }));
    expect(await within(dialog).findByText(labels.whyAbove)).toBeVisible();
    expect(actions.remove).not.toHaveBeenCalled();
  });
});

describe("two things at once", () => {
  it("wait for each other when they are for the same person", async () => {
    const answer = later();
    const setRole = vi.fn(() => answer.promise);
    const { user, actions } = show({ actions: actionsWith({ setRole }) });
    await pick(user, tendai.name, "Guest");
    const menu = await openMenu(user, tendai.name);
    const suspend = within(menu).getByRole("menuitem", { name: new RegExp(labels.suspend) });
    expect(suspend).toHaveTextContent(labels.whyWaiting);
    await user.click(suspend);
    expect(actions.suspend).not.toHaveBeenCalled();
    await act(async () => answer.resolve());
    expect(roleOf(tendai.name)).toHaveTextContent("Guest");
  });
});

describe("a refusal", () => {
  it.each([
    [{ ok: false as const, retryAfter: 60 }, labels.wait],
    [{ ok: false as const, errors: { role: "Two admins at most." } }, "Two admins at most."],
  ])("of %j is told in words", async (answer, words) => {
    const { user } = show({ actions: actionsWith({ setRole: async () => answer }) });
    await pick(user, tendai.name, "Guest");
    expect(await within(row(tendai.name)).findByRole("alert")).toHaveTextContent(words);
  });

  it("of several is told once, above them", async () => {
    const suspend: MemberActions["suspend"] = async () => ({ ok: false, message: "Not today." });
    const { user } = show({ actions: actionsWith({ suspend }) });
    await user.click(screen.getByRole("checkbox", { name: /^Select Tendai/ }));
    await user.click(screen.getByRole("checkbox", { name: /^Select Layla/ }));
    await user.click(await screen.findByRole("button", { name: labels.suspend }));
    expect(await screen.findAllByText("Not today.")).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("of some says each reason once, with the names", async () => {
    const reason = "They approve a plan right now.";
    const suspend: MemberActions["suspend"] = async ({ ids }) => ({
      ok: true,
      data: { refused: Object.fromEntries(ids.map((id) => [id, reason])) },
    });
    const { user } = show({ actions: actionsWith({ suspend }) });
    await user.click(screen.getByRole("checkbox", { name: /^Select Tendai/ }));
    await user.click(screen.getByRole("checkbox", { name: /^Select Layla/ }));
    await user.click(await screen.findByRole("button", { name: labels.suspend }));
    const words = labels.stayedWhy("Tendai Muroyi and Layla Haddadin", reason);
    expect(await screen.findByText(words)).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("to leave says why, and a window that was closed says nothing", async () => {
    const leave = vi
      .fn<MemberActions["leave"]>()
      .mockResolvedValueOnce({ ok: false, errors: { plans: "Hand over your plans first." } })
      .mockResolvedValueOnce({ ok: false, canceled: true });
    const { user } = show({ me: priyanka.id, actions: actionsWith({ leave }) });
    const menu = await openMenu(user, priyanka.name);
    await user.click(within(menu).getByRole("menuitem", { name: labels.leave }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: labels.doLeave }));
    expect(await within(dialog).findByText("Hand over your plans first.")).toBeVisible();
    await user.click(within(dialog).getByRole("button", { name: labels.doLeave }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.queryByText(labels.left("Harbour Studio"))).toBeNull();
  });
});

it("claims nothing about plans that nobody has counted", async () => {
  const { plans: _, ...unknown } = tendai;
  const { user } = show({ members: members.map((one) => (one === tendai ? unknown : one)) });
  const menu = await openMenu(user, tendai.name);
  await user.click(within(menu).getByRole("menuitem", { name: labels.remove }));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog).not.toHaveTextContent("no plans");
  expect(dialog).toHaveTextContent(labels.removeText(undefined));
});

it("lets nobody in with a role above that of whoever answers", async () => {
  const { user, actions } = show({
    defaultTab: "requests",
    me: priyanka.id,
    firstRole: "owner",
  });
  const { id, name } = data.requests[0] as data.JoinRequest;
  await user.click(screen.getByRole("button", { name: labels.letInOf(name) }));
  expect(actions.answer).toHaveBeenCalledWith({ id, role: "guest" }, expect.anything());
});

it("leaves the focus where somebody has gone while an invitation is withdrawn", async () => {
  const answer = later();
  const { user } = show({
    defaultTab: "invited",
    actions: actionsWith({ withdraw: () => answer.promise }),
  });
  const [first] = data.invitations.map(({ email }) => email) as [string];
  await user.click(screen.getByRole("button", { name: labels.withdrawOf(first) }));
  const tab = screen.getByRole("tab", { name: /^Invited/ });
  tab.focus();
  await act(async () => answer.resolve());
  expect(screen.getByText(labels.isWithdrawn(first))).toBeVisible();
  expect(tab).toHaveFocus();
});

it("shows four hundred people in pages, and finds one of them", async () => {
  const many = Array.from({ length: 400 }, (_, at) => ({
    ...tendai,
    id: `person-${at}`,
    name: `Person ${at}`,
    email: `person.${at}@example.com`,
  }));
  const { user } = show({ members: [...members, ...many], team: { name: "Harbour", seats: null } });
  expect(screen.getAllByRole("row")).toHaveLength(26);
  await user.type(screen.getByRole("searchbox", { name: labels.search }), "person.377@");
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(2));
  expect(row("Person 377")).toBeInTheDocument();
});
