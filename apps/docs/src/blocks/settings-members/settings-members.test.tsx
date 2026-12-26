// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type MemberActions, SettingsMembers, type SettingsMembersProps } from "./settings-members";
import * as data from "./settings-members-data";
import { labels, type Member, members } from "./settings-members-data";
import { isRaised, rolesFor, whyNoRemoval, whyNoRole } from "./settings-members-rules";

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
  render(
    <SettingsMembers
      invitations={data.invitations}
      requests={data.requests}
      members={members}
      now={data.now}
      {...props}
      actions={actions}
    />,
  );
  return { user: userEvent.setup(), actions };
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
    members: all,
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
    const { user } = show({ actions: actionsWith({ setRole }) });
    await pick(user, tendai.name, "Guest");
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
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
