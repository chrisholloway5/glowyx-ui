import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import {
  ConversationList,
  ConversationListActions,
  ConversationListGroup,
  ConversationListItem,
  type ConversationListItemProps,
  type ConversationListProps,
  ConversationListRename,
  ConversationListSearch,
  useConversationGroups,
} from "./conversation-list.js";
import { MenuItem } from "./menu.js";

interface Chat extends Partial<ConversationListItemProps> {
  value: string;
}

const three: Chat[] = [
  { value: "a", title: "Trip to Porto" },
  { value: "b", title: "Bread recipe" },
  { value: "c", title: "Letter to the council" },
];

/** A list that renames, deletes, pins and searches as an app does. */
function Chats({
  chats = three,
  onRename,
  renamedGoesUp = false,
  row,
  ...props
}: Partial<ConversationListProps> & {
  chats?: Chat[];
  onRename?: (value: string, title: string) => unknown;
  renamedGoesUp?: boolean;
  row?: Partial<ConversationListItemProps>;
}) {
  const [all, setAll] = useState(chats);
  const [query, setQuery] = useState("");
  const change = (value: string, next: Partial<Chat>) =>
    setAll((last) => last.map((chat) => (chat.value === value ? { ...chat, ...next } : chat)));
  const found = all.filter(({ title }) => title?.toLowerCase().includes(query.toLowerCase()));
  const groups = { Pinned: found.filter((c) => c.pinned), Today: found.filter((c) => !c.pinned) };
  return (
    <ConversationList {...props}>
      <ConversationListSearch value={query} onValueChange={setQuery} />
      {Object.entries(groups).map(([label, items]) => (
        <ConversationListGroup key={label} label={label}>
          {items.map((chat) => (
            <ConversationListItem
              key={chat.value}
              href={`#${chat.value}`}
              onRename={(title) => {
                const result = onRename?.(chat.value, title);
                if (!result) change(chat.value, { title, ...(renamedGoesUp && { pinned: true }) });
                return result;
              }}
              {...row}
              {...chat}
            >
              <ConversationListActions>
                <ConversationListRename />
                <MenuItem onClick={() => change(chat.value, { pinned: true })}>Pin</MenuItem>
                <MenuItem
                  onClick={() => setAll((last) => last.filter((c) => c.value !== chat.value))}
                >
                  Delete
                </MenuItem>
              </ConversationListActions>
            </ConversationListItem>
          ))}
        </ConversationListGroup>
      ))}
    </ConversationList>
  );
}

const link = (name: string | RegExp) => screen.getByRole("link", { name });
const choose = async (chat: string, entry: string) => {
  await userEvent.click(screen.getByRole("button", { name: `Options for ${chat}` }));
  await userEvent.click(await screen.findByRole("menuitem", { name: entry }));
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
};
const rename = async (chat = "Trip to Porto") => {
  await choose(chat, "Rename");
  return screen.findByRole<HTMLInputElement>("textbox", { name: `New title for ${chat}` });
};
const said = (text: string) =>
  waitFor(() => {
    const regions = [...document.querySelectorAll("[data-slot=announcer]")];
    expect(regions.map((region) => region.textContent)).toContain(text);
  });

afterEach(() => vi.useRealTimers());

function RouterLink({ to, ...props }: { to: string }) {
  return <a data-router href={to} {...props} />;
}

describe("rows", () => {
  it("are links in lists under a heading, and the open one is the current page", () => {
    render(<Chats value="b" />);
    const nav = screen.getByRole("navigation", { name: "Chats" });
    const list = within(nav).getByRole("list", { name: "Today" });
    expect(within(nav).getByRole("heading", { level: 3, name: "Today" })).toBeTruthy();
    expect(within(list).getAllByRole("link")).toHaveLength(3);
    expect(link("Trip to Porto").getAttribute("href")).toBe("#a");
    expect(link("Trip to Porto").hasAttribute("aria-current")).toBe(false);
    expect(link("Bread recipe").getAttribute("aria-current")).toBe("page");
  });

  it("tell which one was pressed, but not when that opens a tab", async () => {
    const onValueChange = vi.fn();
    render(<Chats onValueChange={onValueChange} />);
    fireEvent.click(link("Bread recipe"), { ctrlKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(link("Bread recipe"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b", {
      reason: "item-press",
      event: expect.any(Event),
    });
    expect(link("Bread recipe").getAttribute("aria-current")).toBe("page");
  });

  it("stay where the owner of the value leaves them", () => {
    render(<Chats value="a" />);
    fireEvent.click(link("Bread recipe"));
    expect(link("Trip to Porto").getAttribute("aria-current")).toBe("page");
  });

  it("are a router's link with render, and a button without an address", () => {
    render(
      <ConversationList defaultValue="b">
        <ConversationListGroup label="Today">
          <ConversationListItem value="a" title="One" render={<RouterLink to="/one" />} />
          <ConversationListItem value="b" title="Two" />
        </ConversationListGroup>
      </ConversationList>,
    );
    expect(link("One").getAttribute("href")).toBe("/one");
    expect(link("One").hasAttribute("data-router")).toBe(true);
    const button = screen.getByRole("button", { name: "Two" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-current")).toBe("true");
  });

  it("say in words what the dot and the icon show, and nothing for what is done", () => {
    render(
      <ConversationList>
        <ConversationListGroup label="Today">
          <ConversationListItem value="a" href="#" title="One" unread />
          <ConversationListItem value="b" href="#" title="Two" status="running" pinned />
          <ConversationListItem value="c" href="#" title="Three" status="done" />
        </ConversationListGroup>
      </ConversationList>,
    );
    const names = screen.getAllByRole("link").map((each) => each.textContent);
    expect(names).toEqual(["One, Unread", "Two, Pinned, Running", "Three"]);
  });

  it("have the preview and the time only when there is room for them", () => {
    const chats = [
      { value: "a", title: "One", preview: "Two days are enough", date: "2020-01-01T10:00:00Z" },
    ];
    const { rerender } = render(<Chats chats={chats} />);
    expect(screen.queryByText("Two days are enough")).toBeNull();
    rerender(<Chats chats={chats} density="comfortable" />);
    expect(screen.getByText("Two days are enough")).toBeTruthy();
    expect(document.querySelector("time")).toBeTruthy();
  });

  it("are called something without a title, and fade in the one that comes later", () => {
    const row = (title?: string) => (
      <ConversationList>
        <ConversationListGroup label="Today">
          <ConversationListItem value="a" href="#" title={title} />
        </ConversationListGroup>
      </ConversationList>
    );
    const fades = () =>
      document.querySelector("[data-slot=conversation-list-title]")?.className.includes("starting");
    const { rerender } = render(row());
    expect(link("New chat")).toBeTruthy();
    expect(fades()).toBe(false);
    rerender(row("Trip to Porto"));
    expect(link("Trip to Porto")).toBeTruthy();
    expect(fades()).toBe(true);
  });

  it("have a menu button that is in the tab order while nobody sees it", async () => {
    render(<Chats />);
    link("Trip to Porto").focus();
    await userEvent.tab();
    const button = screen.getByRole("button", { name: "Options for Trip to Porto" });
    expect(document.activeElement).toBe(button);
  });
});

describe("renaming", () => {
  it("selects the title, saves with Enter, and gives the focus back to the chat", async () => {
    const onRename = vi.fn();
    render(<Chats onRename={onRename} />);
    const field = await rename();
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, "Trip to Porto".length]);
    await userEvent.keyboard("  Porto   in May {Enter}");
    expect(onRename.mock.calls).toEqual([["a", "Porto in May"]]);
    expect(document.activeElement).toBe(link("Porto in May"));
    await said("Renamed to Porto in May");
  });

  it("puts the old title back with Escape, which nobody around it hears", async () => {
    const onRename = vi.fn();
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog that Escape closes
      <div onKeyDown={onKeyDown}>
        <Chats onRename={onRename} />
      </div>,
    );
    const field = await rename();
    fireEvent.change(field, { target: { value: "Other" } });
    onKeyDown.mockClear();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onRename).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(link("Trip to Porto"));
  });

  it("saves when somebody goes elsewhere, who stays there", async () => {
    const onRename = vi.fn();
    render(<Chats onRename={onRename} />);
    fireEvent.change(await rename(), { target: { value: "Porto" } });
    await userEvent.click(screen.getByRole("searchbox"));
    expect(onRename.mock.calls).toEqual([["a", "Porto"]]);
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
  });

  it("refuses an empty title, and one that is the same", async () => {
    const onRename = vi.fn();
    render(<Chats onRename={onRename} />);
    for (const title of ["   ", " Trip to  Porto"]) {
      const field = await rename();
      fireEvent.change(field, { target: { value: title } });
      fireEvent.keyDown(field, { key: "Enter" });
    }
    expect(link("Trip to Porto")).toBeTruthy();
    expect(onRename).not.toHaveBeenCalled();
  });

  it("says nothing of a new title when nobody takes it", () => {
    vi.useFakeTimers();
    render(<Chats row={{ onRename: undefined, renaming: true }} />);
    const field = screen.getByRole("textbox", { name: "New title for Trip to Porto" });
    fireEvent.change(field, { target: { value: "Porto" } });
    fireEvent.keyDown(field, { key: "Enter" });
    act(() => vi.advanceTimersByTime(1000));
    expect(document.body.textContent).not.toContain("Renamed");
  });

  it("doesn't take the Enter that ends a Japanese word", async () => {
    render(<Chats />);
    const field = await rename();
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    fireEvent.keyDown(field, { key: "Enter", keyCode: 229 });
    expect(field.isConnected).toBe(true);
  });

  it("shows the new title while it is saved, and the old one when that fails", async () => {
    let fail = (_: Error) => {};
    const promise = new Promise((_, reject) => {
      fail = reject;
    });
    const caught = vi.fn();
    process.on("unhandledRejection", caught);
    render(<Chats onRename={() => promise} />);
    const field = await rename();
    fireEvent.change(field, { target: { value: "Porto" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(link("Porto")).toBeTruthy();
    await act(async () => fail(new Error("offline")));
    expect(link("Trip to Porto")).toBeTruthy();
    await said("Trip to Porto couldn't be renamed");
    expect(caught).toHaveBeenCalledTimes(1);
    process.off("unhandledRejection", caught);
  });

  it("can be the owner's, who hears why it ends", () => {
    const onRenamingChange = vi.fn();
    render(<Chats chats={[{ value: "a", title: "One", renaming: true, onRenamingChange }]} />);
    const field = screen.getByRole("textbox", { name: "New title for One" });
    // It was there from the start.
    expect(document.activeElement).toBe(document.body);
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onRenamingChange).toHaveBeenCalledWith(false, {
      reason: "escape-key",
      event: expect.any(Event),
    });
    expect(field.isConnected).toBe(true);
  });
});

describe("a row that goes away", () => {
  it("gives the focus to the next one, else to the one before, and is spoken of", async () => {
    render(<Chats />);
    await choose("Bread recipe", "Delete");
    await waitFor(() => expect(document.activeElement).toBe(link("Letter to the council")));
    await said("Bread recipe deleted");
    await choose("Letter to the council", "Delete");
    await waitFor(() => expect(document.activeElement).toBe(link("Trip to Porto")));
    await choose("Trip to Porto", "Delete");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("searchbox")));
  });

  it("keeps the focus when it only moves to another group", async () => {
    render(<Chats />);
    await choose("Bread recipe", "Pin");
    const pinned = within(screen.getByRole("list", { name: "Pinned" }));
    await waitFor(() =>
      expect(document.activeElement).toBe(pinned.getByRole("button", { name: /Bread recipe/ })),
    );
  });

  it("keeps the focus on the chat when a new title moves it", async () => {
    render(<Chats renamedGoesUp />);
    const field = await rename("Bread recipe");
    fireEvent.change(field, { target: { value: "Rolls" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(within(screen.getByRole("list", { name: "Pinned" })).getByText("Rolls")).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(link(/^Rolls/)));
  });

  it("leaves the focus in the search that has hidden it", async () => {
    render(<Chats />);
    link("Bread recipe").focus();
    await userEvent.type(screen.getByRole("searchbox"), "porto");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
  });
});

describe("the search and the empty list", () => {
  it("say how many there are, and that there is none", async () => {
    render(<Chats />);
    const field = screen.getByRole("searchbox", { name: "Search chats" });
    await userEvent.type(field, "porto");
    await said("1 chat");
    await userEvent.type(field, "x");
    expect(screen.getByText("No chats match “portox”")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it("says that chats are loading, and nothing of none", () => {
    render(<ConversationList loading labels={{ loading: "Gespräche laden" }} />);
    expect(screen.getByRole("navigation").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Gespräche laden")).toBeTruthy();
    expect(screen.queryByText("No chats yet")).toBeNull();
  });

  it("has a button for older chats while there are more", async () => {
    const onLoadMore = vi.fn(async () => {});
    render(<Chats hasMore onLoadMore={onLoadMore} />);
    await userEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(onLoadMore).toHaveBeenCalled();
  });
});

const dated = [{ id: "a", at: "2026-12-24T04:30:00Z" }];
function Groups({ now }: { now?: string }) {
  const groups = useConversationGroups(dated, { getDate: ({ at }) => at, now });
  return <p>{groups.map(({ label }) => label).join()}</p>;
}

describe("useConversationGroups", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime("2026-12-24T04:55:00Z");
  });

  it("moves them at midnight in the reader's zone", () => {
    render(
      <DateSettingsProvider timeZone="America/New_York" locale="en-US">
        <Groups />
      </DateSettingsProvider>,
    );
    expect(screen.getByText("Today")).toBeTruthy();
    act(() => vi.advanceTimersByTime(4 * 60_000));
    expect(screen.getByText("Today")).toBeTruthy();
    act(() => vi.advanceTimersByTime(2 * 60_000));
    expect(screen.getByText("Yesterday")).toBeTruthy();
  });

  it("has months on a server that doesn't say what time it is", () => {
    expect(renderToString(<Groups />)).toContain("December 2026");
    expect(renderToString(<Groups now="2026-12-24T12:00:00Z" />)).toContain("Today");
  });
});
