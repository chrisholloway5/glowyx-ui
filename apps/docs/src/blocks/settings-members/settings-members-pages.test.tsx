// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type MemberActions, SettingsMembers, type SettingsMembersProps } from "./settings-members";
import * as data from "./settings-members-data";
import { labels, type Member } from "./settings-members-data";
import type { MembersPaging, MembersQuery } from "./settings-members-pages";

afterEach(cleanup);

const [ada, , , tendai] = data.members as [Member, Member, Member, Member];
/** Two owners among five thousand, and neither of them on the first page. */
const everybody: readonly Member[] = Array.from({ length: 5000 }, (_, at) => ({
  ...tendai,
  id: `person-${at}`,
  name: `Person ${at}`,
  email: `person.${at}@example.com`,
  role: at === 4000 || at === 4001 ? "owner" : at % 2 ? "guest" : "editor",
}));

/** A server that holds them all, and sends a page of them. */
function serverOf(list: readonly Member[]) {
  let all = list;
  const pageOf = ({ page, pageSize, search, role }: MembersQuery) => {
    const found = all.filter(
      (one) =>
        `${one.name} ${one.email}`.toLowerCase().includes(search.toLowerCase()) &&
        (role.length === 0 || role.includes(one.role)),
    );
    return {
      members: found.slice((page - 1) * pageSize, page * pageSize),
      matching: found.length,
    };
  };
  return {
    load: vi.fn<MembersPaging["load"]>(async (query) => pageOf(query)),
    pageOf,
    remove: vi.fn(async (ids: readonly string[]) => {
      all = all.filter(({ id }) => !ids.includes(id));
    }),
  };
}

function show(
  server: ReturnType<typeof serverOf>,
  props: SettingsMembersProps = {},
  own: Partial<MemberActions> = {},
) {
  const actions: MemberActions = {
    setRole: vi.fn(async () => {}),
    suspend: vi.fn(async () => {}),
    remove: server.remove,
    leave: vi.fn(async () => {}),
    sendAgain: vi.fn(async () => {}),
    withdraw: vi.fn(async () => {}),
    answer: vi.fn(async () => {}),
    ...own,
  };
  const drawn = (more: SettingsMembersProps = {}) => (
    <SettingsMembers
      me={ada}
      team={{ name: "Harbour Studio", seats: null }}
      members={everybody.slice(0, 25)}
      paging={{ total: 5001, owners: 3, load: server.load }}
      now={data.now}
      actions={actions}
      {...props}
      {...more}
    />
  );
  const { rerender } = render(drawn());
  return {
    user: userEvent.setup(),
    actions,
    hand: (more: SettingsMembersProps) => rerender(drawn(more)),
  };
}
const next = () => screen.getByRole("button", { name: data.tableLabels.pages.next });
const lastQuery = (server: ReturnType<typeof serverOf>) => server.load.mock.calls.at(-1)?.[0];
const names = () => screen.getAllByRole("row").slice(1);
async function remove(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("button", { name: labels.actionsFor(name) }));
  await user.click(await screen.findByRole("menuitem", { name: labels.remove }));
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name: labels.remove }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
}

describe("five thousand people", () => {
  it("are counted by the server, and the first page needs no request", async () => {
    const server = serverOf(everybody);
    show(server);
    expect(names()).toHaveLength(25);
    expect(screen.getByText("5,001 people in the workspace.")).toBeVisible();
    expect(screen.getByRole("tab", { name: /^Members/ })).toHaveTextContent("5,001");
    await act(async () => {});
    expect(server.load).not.toHaveBeenCalled();
  });

  it("come page by page, and are searched and filtered by the server", async () => {
    const server = serverOf(everybody);
    const { user } = show(server);
    await user.click(next());
    expect(await screen.findByText("Person 25")).toBeVisible();
    expect(lastQuery(server)).toMatchObject({ page: 2, pageSize: 25, search: "", sort: null });
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "person.4000@");
    // First the request and then the row, so that a failure says which of them didn't come.
    const asked = { page: 1, search: "person.4000@" };
    await waitFor(() => expect(lastQuery(server)).toMatchObject(asked));
    expect(await screen.findByText("Person 4000")).toBeVisible();
    expect(names()).toHaveLength(1);
  });

  it("show the page that was asked for last, whatever answer comes last", async () => {
    const server = serverOf(everybody);
    const answers: (() => void)[] = [];
    server.load.mockImplementation(
      (query) =>
        new Promise((resolve) => {
          answers.push(() => resolve(server.pageOf(query)));
        }),
    );
    const { user } = show(server);
    await user.click(next());
    await waitFor(() => expect(answers).toHaveLength(1));
    await user.click(next());
    await waitFor(() => expect(answers).toHaveLength(2));
    await act(async () => answers[1]?.());
    await act(async () => answers[0]?.());
    expect(screen.getByText("Person 50")).toBeVisible();
    expect(screen.queryByText("Person 25")).toBeNull();
  });

  it("say so when a page doesn't come, and it can be asked for again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const server = serverOf(everybody);
    server.load.mockRejectedValueOnce(new Error("no answer"));
    const { user } = show(server);
    await user.click(next());
    expect(await screen.findByText(labels.notLoaded)).toBeVisible();
    // Nobody of page one stands there as page two.
    expect(screen.queryByText("Person 0")).toBeNull();
    await user.click(screen.getByRole("button", { name: data.tableLabels.table.retry }));
    expect(await screen.findByText("Person 25")).toBeVisible();
    expect(screen.queryByText(labels.notLoaded)).toBeNull();
    vi.restoreAllMocks();
  });

  it("are asked for at once when the page brings nobody", async () => {
    const server = serverOf(everybody);
    show(server, { members: [] });
    expect(await screen.findByText("Person 0")).toBeVisible();
  });
});

describe("power over a long list", () => {
  it("knows the last owner by the server's number, not by the page", async () => {
    const server = serverOf(everybody);
    const { user, hand } = show(server);
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "person.4000@");
    await screen.findByText("Person 4000");
    // Ada is another owner, so this one may go.
    expect(screen.getByRole("combobox", { name: labels.roleOf("Person 4000") })).toBeVisible();
    hand({ me: { ...ada, role: "admin" }, paging: { total: 5001, owners: 1, load: server.load } });
    await waitFor(() =>
      expect(screen.queryByRole("combobox", { name: labels.roleOf("Person 4000") })).toBeNull(),
    );
    expect(names()[0]).toHaveTextContent(labels.onlyOwner);
  });

  it("counts an owner less when one has been made something else", async () => {
    const server = serverOf(everybody);
    const { user } = show(server, { paging: { total: 5001, owners: 2, load: server.load } });
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "person.4000@");
    await user.click(await screen.findByRole("combobox", { name: labels.roleOf("Person 4000") }));
    await user.click(await screen.findByRole("option", { name: /^Guest/ }));
    await screen.findByText(labels.isNow("Person 4000", "Guest"));
    // Ada alone is left, and can't go any more.
    await user.clear(screen.getByRole("searchbox", { name: labels.search }));
    await screen.findByText("Person 0");
    server.load.mockImplementation(async () => ({ members: [ada], matching: 1 }));
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "ada");
    await waitFor(() => expect(names()).toHaveLength(1));
    expect(names()[0]).toHaveTextContent(labels.onlyOwner);
  });

  it("fills the page up after a removal, and counts one less", async () => {
    const server = serverOf(everybody);
    const { user } = show(server);
    await remove(user, "Person 3");
    expect(await screen.findByText("Person 25")).toBeVisible();
    expect(screen.queryByText("Person 3")).toBeNull();
    expect(names()).toHaveLength(25);
    expect(screen.getByText(labels.count(5000, null))).toBeVisible();
  });

  it("goes a page back when the last one is empty after a removal", async () => {
    const server = serverOf(everybody.slice(0, 26));
    const { user } = show(server, { paging: { total: 26, owners: 1, load: server.load } });
    await user.click(next());
    await screen.findByText("Person 25");
    await remove(user, "Person 25");
    expect(await screen.findByText("Person 0")).toBeVisible();
    expect(names()).toHaveLength(25);
  });

  it("removes people of two pages at once, and none of them stays selected", async () => {
    const server = serverOf(everybody);
    const { user, actions } = show(server);
    await user.click(screen.getByRole("checkbox", { name: /^Select Person 3$/ }));
    await user.click(next());
    await user.click(await screen.findByRole("checkbox", { name: /^Select Person 30$/ }));
    expect(await screen.findByText("2 selected")).toBeVisible();
    await user.click(screen.getByRole("button", { name: labels.remove }));
    const dialog = await screen.findByRole("alertdialog", { name: labels.askRemove("2 people") });
    expect(dialog).toHaveTextContent("Their 28 plans stay here");
    await user.click(within(dialog).getByRole("button", { name: labels.remove }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(actions.remove).toHaveBeenCalledWith(["person-3", "person-30"], expect.anything());
    // "Nothing selected" is said aloud then, and stands there for a while.
    await waitFor(() => expect(screen.queryByText(/\d selected$/)).toBeNull());
  });

  it("offers no selection of everybody, whose ids aren't here", async () => {
    const server = serverOf(everybody);
    const { user } = show(server);
    await user.click(screen.getByRole("checkbox", { name: data.tableLabels.table.selectPage }));
    expect(await screen.findByText("25 selected")).toBeVisible();
    expect(screen.queryByRole("button", { name: /5,00/ })).toBeNull();
  });

  it("doesn't take a change back with a page that was asked for before it", async () => {
    const server = serverOf(everybody);
    let answer = () => {};
    const { user } = show(server);
    server.load.mockImplementation(
      (query) =>
        new Promise((resolve) => {
          answer = () => resolve(server.pageOf(query));
        }),
    );
    // The same people once more, by a search that finds them all.
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "person");
    await waitFor(() => expect(server.load).toHaveBeenCalled());
    await user.click(screen.getByRole("combobox", { name: labels.roleOf("Person 2") }));
    await user.click(await screen.findByRole("option", { name: /^Guest/ }));
    await screen.findByText(labels.isNow("Person 2", "Guest"));
    await act(async () => answer());
    expect(screen.getByRole("combobox", { name: labels.roleOf("Person 2") })).toHaveTextContent(
      "Guest",
    );
  });
});
