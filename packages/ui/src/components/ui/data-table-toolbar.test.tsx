import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { useDataTable } from "../../hooks/use-data-table.js";
import { Button } from "./button.js";
import {
  DataTableActions,
  DataTableRefresh,
  DataTableSearch,
  type DataTableSearchProps,
  DataTableToolbar,
} from "./data-table-toolbar.js";
import { IconButton } from "./icon-button.js";

const rooms = [{ name: "Birch" }, { name: "Alder" }, { name: "Willow" }];

function Rooms(props: DataTableSearchProps) {
  const table = useDataTable({
    rows: rooms,
    columns: [{ id: "name", header: "Room" }],
    getRowId: (room) => room.name,
  });
  return (
    <>
      <DataTableToolbar>
        <DataTableSearch label="Search rooms" delay={0} table={table} {...props} />
        <Button onClick={table.clearFilters}>Clear all</Button>
        <textarea aria-label="Notes" />
      </DataTableToolbar>
      <ul>
        {table.pageRows.map((room) => (
          <li key={room.name}>{room.name}</li>
        ))}
      </ul>
    </>
  );
}

/** An owner that takes its time, as an address does. */
function Late({ onSearch }: { onSearch: (search: string) => void }) {
  const [search, setSearch] = useState("");
  return (
    <DataTableSearch
      delay={10}
      value={search}
      onValueChange={(next) => {
        onSearch(next);
        setTimeout(() => setSearch(next), 60);
      }}
    />
  );
}

const field = () => screen.getByRole<HTMLInputElement>("searchbox");
const rows = () => screen.getAllByRole("listitem").map((row) => row.textContent);
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DataTableToolbar", () => {
  it("gives its size to what is in it", () => {
    const { container } = render(
      <DataTableToolbar size="sm" className="mine">
        <DataTableSearch collapsible />
        <DataTableActions>
          <Button>New</Button>
          <Button size="lg">Big</Button>
          <IconButton label="Share" />
        </DataTableActions>
        <DataTableRefresh onRefresh={() => {}} />
      </DataTableToolbar>,
    );
    expect(container.firstElementChild).toHaveClass("mine");
    expect(container.firstElementChild).toHaveAttribute("data-size", "sm");
    for (const name of ["Search", "Share", "Refresh"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute("data-size", "sm");
    }
    expect(defaultClasses(screen.getByRole("button", { name: "New" }))).toContain("h-8");
    expect(defaultClasses(screen.getByRole("button", { name: "Big" }))).toContain("h-11");
  });

  it("tells what follows how high it is while it sticks", () => {
    const bar = (sticky: boolean) => (
      <section>
        <DataTableToolbar sticky={sticky}>Bar</DataTableToolbar>
      </section>
    );
    const { container, rerender } = render(bar(true));
    const style = (container.firstElementChild as HTMLElement).style;
    expect(style.getPropertyValue("--glowyx-data-table-toolbar-height")).toBe("0px");
    expect(style.getPropertyValue("--glowyx-data-table-toolbar-top")).toContain("--glowyx-inset");
    rerender(bar(false));
    expect(style.length).toBe(0);
  });

  it("renders on a server with all of its buttons", () => {
    const html = renderToString(
      <DataTableToolbar sticky>
        <DataTableSearch defaultValue="ash" />
        <DataTableActions>
          <Button>Export</Button>
          <Button>New</Button>
        </DataTableActions>
        <DataTableRefresh onRefresh={() => {}} updatedAt="2024-03-05T09:30:00Z" />
      </DataTableToolbar>,
    );
    expect(html).toContain('value="ash"');
    expect(html).toContain("Export");
    expect(html).not.toContain("More actions");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <DataTableToolbar>
        <DataTableSearch label="Search rooms" />
        <DataTableActions max={1}>
          <Button>New</Button>
          <Button>Export</Button>
        </DataTableActions>
        <DataTableRefresh onRefresh={() => {}} updatedAt="2024-03-05T09:30:00Z" />
      </DataTableToolbar>,
    );
    await expectNoA11yViolations(container);
  });
});

describe("DataTableSearch", () => {
  it("searches the table on Enter, and shows all again when it is emptied", async () => {
    render(<Rooms />);
    expect(screen.getByRole("search")).toContainElement(field());
    await userEvent.type(field(), "wil");
    expect(rows()).toHaveLength(3);
    await userEvent.keyboard("{Enter}");
    expect(rows()).toEqual(["Willow"]);
    await userEvent.keyboard("{Escape}");
    expect(rows()).toHaveLength(3);
  });

  it("keeps every letter, however late the owner answers", async () => {
    const onSearch = vi.fn();
    render(<Late onSearch={onSearch} />);
    const text = "meeting";
    for (let end = 1; end <= text.length; end++) {
      fireEvent.change(field(), { target: { value: text.slice(0, end) } });
      expect(field()).toHaveValue(text.slice(0, end));
      await wait(25);
      expect(field()).toHaveValue(text.slice(0, end));
    }
    await wait(150);
    expect(field()).toHaveValue(text);
    expect(onSearch).toHaveBeenLastCalledWith(text);
  });

  it("keeps what was typed before React woke a server's page, and looks for it", async () => {
    const root = document.createElement("div");
    const page = (
      <StrictMode>
        <Rooms delay={80} />
      </StrictMode>
    );
    root.innerHTML = renderToString(page);
    document.body.append(root);
    onTestFinished(() => root.remove());
    (field() as HTMLInputElement).value = "wil";
    act(() => void hydrateRoot(root, page));
    expect(field()).toHaveValue("wil");
    await waitFor(() => expect(rows()).toEqual(["Willow"]));
    expect(field()).toHaveValue("wil");
  });

  it("sends once people stop typing, and at once on Enter", () => {
    // Its own clock: a busy computer takes longer for a word than people do.
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    render(<DataTableSearch delay={80} onValueChange={onValueChange} />);
    const type = (value: string) => fireEvent.input(field(), { target: { value } });
    const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    for (const typed of ["a", "as", "ash", "ash "]) {
      type(typed);
      pass(79);
    }
    expect(onValueChange).not.toHaveBeenCalled();
    pass(1);
    expect(onValueChange.mock.calls).toEqual([["ash"]]);
    expect(field()).toHaveValue("ash ");
    type("ash tree");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith("ash tree");
    pass(1000);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("doesn't search for a word that is still being composed", async () => {
    const onValueChange = vi.fn();
    render(<DataTableSearch delay={10} onValueChange={onValueChange} />);
    fireEvent.compositionStart(field());
    fireEvent.input(field(), { target: { value: "か" }, isComposing: true });
    await wait(40);
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.compositionEnd(field());
    await wait(40);
    expect(onValueChange).toHaveBeenCalledWith("か");
  });

  it("is emptied by a reset from outside, and can search for the same again", async () => {
    render(<Rooms />);
    await userEvent.type(field(), "ald{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(field()).toHaveValue("");
    expect(rows()).toHaveLength(3);
    await userEvent.type(field(), "ald{Enter}");
    expect(rows()).toEqual(["Alder"]);
  });

  it("takes the focus by its shortcut, but not from a text", async () => {
    render(<Rooms shortcut="/" />);
    const notes = screen.getByRole("textbox", { name: "Notes" });
    await userEvent.type(notes, "1/2");
    expect(notes).toHaveValue("1/2");
    expect(notes).toHaveFocus();
    act(() => notes.blur());
    await userEvent.keyboard("/");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("");
  });

  it("unfolds from a button, and folds up again when it is left empty", async () => {
    render(<Rooms collapsible shortcut="/" />);
    const button = () => screen.getByRole("button", { name: "Search rooms" });
    expect(screen.queryByRole("searchbox")).toBeNull();
    await userEvent.click(button());
    expect(field()).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(button()).toHaveFocus();

    await userEvent.keyboard("/");
    expect(field()).toHaveFocus();
    await userEvent.type(field(), "wil{Enter}");
    await userEvent.click(screen.getByRole("textbox"));
    await wait(10);
    expect(field()).toHaveValue("wil");
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    await wait(10);
    expect(field()).toHaveFocus();
    await userEvent.click(screen.getByRole("textbox"));
    await waitFor(() => expect(button()).toBeVisible());
  });

  it("stays until a press beside it has ended", async () => {
    render(<Rooms collapsible />);
    await userEvent.click(screen.getByRole("button", { name: "Search rooms" }));
    const clear = screen.getByRole("button", { name: "Clear all" });
    const user = userEvent.setup();
    await user.pointer({ target: clear, keys: "[MouseLeft>]" });
    await wait(20);
    expect(field()).toBeVisible();
    await user.pointer({ target: clear, keys: "[/MouseLeft]" });
    await waitFor(() => expect(screen.queryByRole("searchbox")).toBeNull());
  });
});

describe("DataTableActions", () => {
  const open = () => userEvent.click(screen.getByRole("button", { name: "More actions" }));

  it("puts those beyond max into a menu, and the primary one last", async () => {
    const onExport = vi.fn();
    render(
      <DataTableActions max={1}>
        <Button variant="outline" onClick={onExport}>
          Export
        </Button>
        <IconButton label="Print" loading />
        <Button variant="destructive" disabled>
          Delete all
        </Button>
        <IconButton label="Help" render={<a href="/help" aria-label="Help" />} />
        <a href="/log" className="glowyx h-10">
          History
        </a>
        <Button>New room</Button>
      </DataTableActions>,
    );
    const row = screen.getAllByRole("button").map((button) => button.textContent);
    expect(row).toEqual(["New room", ""]);
    await open();
    const menu = await screen.findByRole("menu");
    const item = (name: string) => within(menu).getByRole("menuitem", { name });
    expect(item("Print")).toHaveAttribute("aria-busy", "true");
    expect(item("Print")).toHaveAttribute("aria-disabled", "true");
    expect(item("Delete all")).toHaveAttribute("aria-disabled", "true");
    expect(item("Delete all")).toHaveAttribute("data-variant", "destructive");
    expect(item("Help")).toHaveAttribute("href", "/help");
    expect(item("History")).toHaveAttribute("href", "/log");
    expect(item("History")).not.toHaveClass("h-10");
    await userEvent.click(item("Export"));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it("leaves in the row what a menu can't do", () => {
    render(
      <DataTableActions max={0}>
        <input type="file" aria-label="Import" />
        <Button type="submit">Save</Button>
        <DataTableRefresh onRefresh={() => {}} />
        {false}
      </DataTableActions>,
    );
    expect(screen.getByLabelText("Import")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
  });
});

describe("DataTableRefresh", () => {
  const spins = () => screen.getByRole("button", { name: "Refresh" }).getAttribute("aria-busy");

  it("spins until the rows are there, keeps the focus and says so once", async () => {
    let finish = () => {};
    const onRefresh = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<DataTableRefresh onRefresh={onRefresh} />);
    const button = screen.getByRole("button", { name: "Refresh" });
    await userEvent.click(button);
    await userEvent.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(spins()).toBe("true");
    expect(button).toHaveFocus();
    await act(async () => finish());
    expect(spins()).not.toBe("true");
    await waitFor(() => expect(screen.getByText("Refreshed")).toBeInTheDocument());
  });

  it("tells of the rows that people asked for, and not of those that come by themselves", async () => {
    const bar = (refreshing: boolean) => (
      <DataTableRefresh onRefresh={() => {}} refreshing={refreshing} />
    );
    const { rerender } = render(bar(false));
    rerender(bar(true));
    expect(spins()).toBe("true");
    rerender(bar(false));
    await wait(700);
    expect(screen.queryByText("Refreshed")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    rerender(bar(true));
    rerender(bar(false));
    await waitFor(() => expect(screen.getByText("Refreshed")).toBeInTheDocument());
  });

  it("stops spinning when it fails, passes the error on and doesn't say that it is done", async () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const error = new Error("Offline");
    render(<DataTableRefresh onRefresh={() => Promise.reject(error)} />);
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(report).toHaveBeenCalledWith(error));
    expect(spins()).not.toBe("true");
    await wait(700);
    expect(screen.queryByText("Refreshed")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("writes the time in your own words", () => {
    render(
      <DataTableRefresh
        onRefresh={() => {}}
        updatedAt={Date.now()}
        updatedLabel={(time) => <>Stand: {time}</>}
      />,
    );
    expect(screen.getByText(/^Stand:/)).toBeInTheDocument();
  });
});
