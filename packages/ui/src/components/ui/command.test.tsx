import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Command,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  type CommandProps,
  CommandShortcut,
  CommandStatus,
} from "./command.js";

interface Page {
  id: string;
  label: string;
  keys?: string;
  words?: string[];
  off?: boolean;
}

const page = (label: string, more: Partial<Page> = {}): Page => ({ id: label, label, ...more });
const pages = [page("Home"), page("Invoices"), page("Settings"), page("Sign out")];
const groups = [
  { label: "Pages", items: [page("Home"), page("Team settings")] },
  { label: "Actions", items: [page("New invoice", { keys: "mod+i" }), page("Settings")] },
];

type Props = Partial<Omit<CommandProps<Page>, "items">> & {
  items?: readonly Page[] | readonly { label?: string; items: readonly Page[] }[];
};

function Pages({ items = pages, children, ...props }: Props) {
  return (
    <Command
      items={items as readonly Page[]}
      itemToKeywords={(item) => item.words}
      isItemDisabled={(item) => item.off ?? false}
      {...props}
    >
      <CommandInput placeholder="Search" />
      <CommandList<Page>>
        {(item) => (
          <CommandItem>
            <CommandItemText />
            {item.keys ? <CommandShortcut hotkey={item.keys} /> : null}
          </CommandItem>
        )}
      </CommandList>
      <CommandEmpty>{(query) => `Nothing called ${query}`}</CommandEmpty>
      {children}
    </Command>
  );
}

function CountedItem({ label, onDraw }: Page & { onDraw: () => void }) {
  onDraw();
  return <CommandItem>{label}</CommandItem>;
}

function Counted({ onDraw }: { onDraw: () => void }) {
  const [query, setQuery] = useState("");
  return (
    <Command items={pages} query={query} onQueryChange={setQuery}>
      <CommandInput />
      <CommandList<Page>>{(item) => <CountedItem {...item} onDraw={onDraw} />}</CommandList>
    </Command>
  );
}

const field = () => screen.getByRole("combobox", { name: "Commands" });
const names = () => screen.queryAllByRole("option").map((option) => option.textContent?.trim());
const active = () =>
  document.getElementById(field().getAttribute("aria-activedescendant") ?? "")?.textContent?.trim();
const spoken = () => screen.getByRole("status").textContent;

afterEach(() => vi.useRealTimers());

describe("Command", () => {
  it("shows every item in its order, with the first highlighted, on the server too", () => {
    const html = renderToString(<Pages />);
    expect(html.match(/ data-highlighted=/g)).toHaveLength(1);
    render(<Pages />);
    expect(names()).toEqual(["Home", "Invoices", "Settings", "Sign out"]);
    expect(active()).toBe("Home");
  });

  it("hydrates without a word", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    const all = (
      <StrictMode>
        <Pages items={groups} />
      </StrictMode>
    );
    box.innerHTML = renderToString(all);
    const root = await act(async () => hydrateRoot(box, all));
    expect(complain).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
    complain.mockRestore();
  });

  it("puts the best match first, and highlights it after every change", async () => {
    const user = userEvent.setup();
    render(<Pages items={groups} />);
    await user.type(field(), "{ArrowDown}{ArrowDown}");
    expect(active()).toContain("New invoice");
    await user.type(field(), "sett");
    expect(names()).toEqual(["Settings", "Team settings"]);
    expect(active()).toBe("Settings");
    expect(screen.queryByText("Nothing called sett")).toBeNull();
  });

  it("gives back the order and the top of the list once the query is cleared", async () => {
    const user = userEvent.setup();
    render(<Pages items={groups} />);
    const before = names();
    await user.type(field(), "sett");
    const list = screen.getByRole("listbox");
    list.scrollTop = 40;
    await user.clear(field());
    expect(names()).toEqual(before);
    expect(list.scrollTop).toBe(0);
    expect(active()).toBe("Home");
  });

  it("forgets where one had gone once the query has been another", async () => {
    const user = userEvent.setup();
    render(<Pages />);
    await user.type(field(), "{ArrowDown}{ArrowDown}");
    expect(active()).toBe("Settings");
    await user.type(field(), "s{Backspace}");
    expect(field()).toHaveValue("");
    expect(active()).toBe("Home");
  });

  it("goes round with the arrows, and passes what is disabled", async () => {
    const user = userEvent.setup();
    const chosen = vi.fn();
    const items = [
      page("One", { off: true }),
      page("Two"),
      page("Three", { off: true }),
      page("Four"),
    ];
    render(<Pages items={items} onItemClick={chosen} />);
    expect(active()).toBe("Two");
    await user.type(field(), "{ArrowDown}");
    expect(active()).toBe("Four");
    await user.type(field(), "{ArrowDown}");
    expect(active()).toBe("Two");
    await user.type(field(), "{ArrowUp}");
    expect(active()).toBe("Four");
    const off = screen.getByRole("option", { name: "One" });
    expect(off).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(off);
    expect(chosen).not.toHaveBeenCalled();
  });

  it("calls onItemClick for Enter and for a click, and leaves the query alone", async () => {
    const user = userEvent.setup();
    const chosen = vi.fn();
    render(<Pages onItemClick={(item) => chosen(item.id)} />);
    await user.type(field(), "sett{Enter}");
    expect(chosen.mock.calls).toEqual([["Settings"]]);
    await user.click(screen.getByRole("option", { name: "Settings" }));
    expect(chosen).toHaveBeenCalledTimes(2);
    expect(field()).toHaveValue("sett");
    expect(field()).toHaveFocus();
  });

  it("types a space into the empty field instead of choosing", async () => {
    const user = userEvent.setup();
    const chosen = vi.fn();
    render(<Pages onItemClick={chosen} />);
    await user.type(field(), " ");
    expect(chosen).not.toHaveBeenCalled();
    expect(field()).toHaveValue(" ");
  });

  it("doesn't take the Enter that ends a word being composed", () => {
    const chosen = vi.fn();
    render(<Pages onItemClick={chosen} />);
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
    expect(chosen).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(chosen).toHaveBeenCalledTimes(1);
  });

  it("chooses once while Enter is held, and nothing when it was held already", () => {
    const chosen = vi.fn();
    render(<Pages onItemClick={chosen} />);
    // The Enter that opened a popover around it repeats in the field.
    expect(fireEvent.keyDown(field(), { key: "Enter", repeat: true })).toBe(false);
    expect(chosen).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.keyDown(field(), { key: "Enter", repeat: true });
    expect(chosen).toHaveBeenCalledTimes(1);
  });

  it("clicks a link with the keys that are held", () => {
    const seen: boolean[] = [];
    render(
      <Command items={["/a"]}>
        <CommandInput />
        <CommandList<string>>
          {(href) => (
            <CommandItem
              render={
                <a
                  href={href}
                  onClick={(event) => {
                    event.preventDefault();
                    seen.push(event.ctrlKey);
                  }}
                >
                  {href}
                </a>
              }
            />
          )}
        </CommandList>
      </Command>,
    );
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.keyDown(field(), { key: "Enter", ctrlKey: true });
    expect(seen).toEqual([false, true]);
    expect(screen.getByRole("option")).toHaveAttribute("tabindex", "-1");
  });

  it("Escape clears the query first, but not in a popover or a dialog", async () => {
    const user = userEvent.setup();
    const outside = vi.fn();
    const { unmount } = render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it stands for what listens around it
      <div onKeyDown={(event) => outside(event.key)}>
        <Pages defaultQuery="home" />
      </div>,
    );
    await user.type(field(), "{Escape}");
    expect(field()).toHaveValue("");
    expect(outside).not.toHaveBeenCalledWith("Escape");
    await user.type(field(), "{Escape}");
    expect(outside).toHaveBeenCalledWith("Escape");
    unmount();

    render(
      <div role="dialog" aria-label="Search">
        <Pages defaultQuery="home" />
      </div>,
    );
    await user.type(field(), "{Escape}");
    expect(field()).toHaveValue("home");
  });

  it("follows the pointer, but not a list that moves under it", () => {
    render(<Pages />);
    const [, second, third] = screen.getAllByRole("option") as HTMLElement[];
    const point = { screenX: 5, screenY: 50, pointerType: "mouse" };
    fireEvent.pointerMove(second as HTMLElement, point);
    expect(active()).toBe("Invoices");
    fireEvent.pointerMove(third as HTMLElement, point);
    expect(active()).toBe("Invoices");
    fireEvent.pointerMove(third as HTMLElement, { ...point, screenY: 51 });
    expect(active()).toBe("Settings");
  });

  it('highlights nothing by itself with highlight="none"', async () => {
    const user = userEvent.setup();
    const chosen = vi.fn();
    render(<Pages highlight="none" onItemClick={chosen} />);
    expect(field()).not.toHaveAttribute("aria-activedescendant");
    await user.type(field(), "s{Enter}");
    expect(chosen).not.toHaveBeenCalled();
    await user.type(field(), "{ArrowUp}");
    expect(active()).toBe(names().at(-1));
  });

  it("holds the same id in two groups, and each is a row of its own", async () => {
    const user = userEvent.setup();
    const same = page("Home");
    render(
      <Pages
        items={[
          { label: "Recent", items: [same] },
          { label: "Pages", items: [same, page("home")] },
        ]}
      />,
    );
    const ids = screen.getAllByRole("option").map(({ id }) => id);
    expect(new Set(ids).size).toBe(3);
    expect(ids.join("")).not.toMatch(/\s/);
    await user.type(field(), "{ArrowDown}");
    expect(document.querySelectorAll("[data-highlighted]")).toHaveLength(1);
    expect(within(screen.getByRole("group", { name: "Pages" })).getAllByRole("option")[0]).toBe(
      document.querySelector("[data-highlighted]"),
    );
  });

  it("leaves out groups without a match, with their headings", async () => {
    const user = userEvent.setup();
    render(<Pages items={groups} />);
    expect(screen.getByRole("group", { name: "Pages" })).toBeVisible();
    await user.type(field(), "new");
    expect(screen.queryByRole("group", { name: "Pages" })).toBeNull();
    expect(screen.queryByText("Pages")).toBeNull();
  });

  it("marks the letters that match, and finds keywords", async () => {
    const user = userEvent.setup();
    render(<Pages items={[page("Équipe", { words: ["people"] }), page("Home")]} />);
    await user.type(field(), "equ");
    expect(document.querySelector("mark")).toHaveTextContent("Équ");
    await user.clear(field());
    await user.type(field(), "people");
    expect(names()).toEqual(["Équipe"]);
    expect(document.querySelector("mark")).toBeNull();
  });

  it("takes a filter of one's own, or leaves it to a server", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Pages filter={(item, query) => item.label.endsWith(query)} />);
    await user.type(field(), "s");
    expect(names()).toEqual(["Invoices", "Settings"]);
    rerender(<Pages filter={null} />);
    expect(names()).toHaveLength(4);
  });

  it("draws no more than the limit, and says so", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 1340 }, (_, i) => page(`Row ${i + 1}`));
    render(
      <Pages items={many} limit={20}>
        <CommandStatus />
      </Pages>,
    );
    expect(names()).toHaveLength(20);
    expect(screen.getByText("20 of 1,340 shown")).toBeVisible();
    await user.type(field(), "1340");
    expect(names()).toEqual(["Row 1340"]);
    expect(screen.getByText("1 result")).toBeVisible();
  });

  it("asks for a limit when it draws too many", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Pages items={Array.from({ length: 201 }, (_, i) => page(`Row ${i}`))} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("limit"));
    warn.mockRestore();
  });

  it("follows a query from outside", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    const { rerender } = render(<Pages query="home" onQueryChange={changed} />);
    await user.type(field(), "s");
    expect(changed).toHaveBeenCalledWith("homes");
    expect(field()).toHaveValue("home");
    rerender(<Pages query="" onQueryChange={changed} />);
    expect(names()).toHaveLength(4);
  });
});

describe("Command with a server", () => {
  const search = (props: Props) => <Pages filter={null} {...props} />;

  it("keeps the old results while it loads, and Empty waits", () => {
    vi.useFakeTimers();
    const { rerender } = render(search({ defaultQuery: "se" }));
    rerender(search({ items: [], loading: true }));
    act(() => void vi.advanceTimersByTime(400));
    expect(names()).toHaveLength(4);
    expect(screen.getByRole("listbox")).toHaveAttribute("data-loading");
    expect(screen.queryByText("Nothing called se")).toBeNull();
    rerender(search({ items: [] }));
    act(() => void vi.advanceTimersByTime(400));
    expect(names()).toEqual([]);
    expect(screen.getByText("Nothing called se")).toBeVisible();
  });

  it("says that it loads when there is nothing to keep", () => {
    render(search({ items: [], loading: true }));
    expect(screen.getByText("Loading…")).toBeVisible();
    expect(screen.queryByText(/Nothing called/)).toBeNull();
  });

  it("highlights the first of results that come late", async () => {
    const user = userEvent.setup();
    const { rerender } = render(search({}));
    await user.type(field(), "s");
    rerender(search({ items: [page("Sales"), page("Settings")] }));
    expect(active()).toBe("Sales");
  });

  it("doesn't take a result of the query before with Enter, unless one has gone to it", async () => {
    const user = userEvent.setup();
    const chosen = vi.fn();
    const props = { onItemClick: (item: Page) => chosen(item.id) };
    const { rerender } = render(search(props));
    await user.type(field(), "s");
    rerender(search({ ...props, loading: true }));
    await user.type(field(), "{Enter}");
    rerender(search({ ...props, error: "No connection" }));
    await user.type(field(), "{Enter}");
    expect(chosen).not.toHaveBeenCalled();
    await user.type(field(), "{ArrowDown}{Enter}");
    expect(chosen.mock.calls).toEqual([["Invoices"]]);
    await user.type(field(), "a");
    rerender(search({ ...props, items: [page("Sales")] }));
    await user.type(field(), "{Enter}");
    expect(chosen).toHaveBeenLastCalledWith("Sales");
  });

  it("keeps the highlight on the item one has gone to, also when it is sent again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(search({}));
    await user.type(field(), "s{ArrowDown}{ArrowDown}");
    expect(active()).toBe("Settings");
    rerender(search({ items: [page("Sales"), page("Shop"), page("Settings"), page("Staff")] }));
    expect(active()).toBe("Settings");
    rerender(search({ items: [page("Sales"), page("Shop")] }));
    expect(active()).toBe("Sales");
  });

  it("doesn't count what nobody found because of an error", () => {
    render(
      <Pages filter={null} items={[]} error="No connection">
        <CommandFooter>
          <CommandStatus />
        </CommandFooter>
      </Pages>,
    );
    expect(screen.queryByText("No results")).toBeNull();
    expect(screen.queryByText(/Nothing called/)).toBeNull();
    expect(document.querySelector("[data-slot=command-footer]")).toBeEmptyDOMElement();
  });

  it("shows an error above what was found, and reads it out", () => {
    vi.useFakeTimers();
    const { rerender } = render(search({}));
    rerender(search({ error: "The search didn't answer." }));
    expect(names()).toHaveLength(4);
    act(() => void vi.advanceTimersByTime(500));
    expect(spoken()).toBe("The search didn't answer.");
  });

  it("says the count once for each rest in typing, and the same one again", () => {
    vi.useFakeTimers();
    render(<Pages />);
    const type = (value: string) => fireEvent.change(field(), { target: { value } });
    act(() => void vi.advanceTimersByTime(1000));
    expect(spoken()).toBe("");
    type("sign");
    act(() => void vi.advanceTimersByTime(300));
    type("sign o");
    act(() => void vi.advanceTimersByTime(300));
    expect(spoken()).toBe("");
    act(() => void vi.advanceTimersByTime(200));
    expect(spoken()).toBe("1 result");
    type("sign ou");
    expect(spoken()).toBe("");
    act(() => void vi.advanceTimersByTime(500));
    expect(spoken()).toBe("1 result");
    type("signx");
    act(() => void vi.advanceTimersByTime(500));
    expect(spoken()).toBe("Nothing called signx");
    act(() => void vi.advanceTimersByTime(5000));
    expect(spoken()).toBe("");
  });
});

describe("the parts of Command", () => {
  it("draws the names when the list is given nothing to draw", () => {
    render(
      <Command items={["Red", "Green"]} itemToKeywords={() => undefined} defaultQuery="gre">
        <CommandInput />
        <CommandList />
      </Command>,
    );
    expect(screen.getAllByRole("option").map((row) => row.textContent?.trim())).toEqual(["Green"]);
  });

  it("keeps a shortcut out of the name and in the description", () => {
    render(<Pages items={groups} />);
    const option = screen.getByRole("option", { name: "New invoice" });
    expect(option).toHaveAccessibleDescription("Ctrl I");
  });

  it("draws groups one's own way", () => {
    render(
      <Command items={groups}>
        <CommandInput />
        <CommandList<Page>
          renderGroup={(group, rows) => (
            <CommandGroup>
              <CommandGroupLabel>{group.items.length} here</CommandGroupLabel>
              {rows}
            </CommandGroup>
          )}
        >
          {(item) => <CommandItem>{item.label}</CommandItem>}
        </CommandList>
      </Command>,
    );
    expect(screen.getAllByText("2 here")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Actions" })).toBeVisible();
  });

  it("passes className, refs and props on", () => {
    const root = createRef<HTMLDivElement>();
    const input = createRef<HTMLInputElement>();
    const list = createRef<HTMLElement>();
    render(
      <Command ref={root} items={["a"]} className="rounded-none" id="mine" variant="outline">
        <CommandInput ref={input} className="px-9" data-mine="" aria-label="Find" />
        <CommandList<string> ref={list} className="max-h-none">
          {(item) => <CommandItem className="gap-9">{item}</CommandItem>}
        </CommandList>
        <CommandFooter>Help</CommandFooter>
      </Command>,
    );
    expect(root.current).toHaveClass("rounded-none");
    expect(root.current).not.toHaveClass("rounded-lg");
    expect(root.current).toHaveAttribute("id", "mine");
    expect(input.current).toHaveAccessibleName("Find");
    expect(input.current).toHaveAttribute("data-mine");
    expect(input.current?.parentElement).toHaveClass("px-9");
    expect(list.current).toHaveClass("max-h-none");
    expect(screen.getByRole("option")).toHaveClass("gap-9");
  });

  it("has words in another language", () => {
    render(
      <Pages labels={{ results: (shown) => `${shown} Treffer`, loading: "Lädt" }}>
        <CommandStatus />
      </Pages>,
    );
    expect(screen.getByText("4 Treffer")).toBeVisible();
  });

  it("draws two rows again when the highlight moves, not all", async () => {
    const user = userEvent.setup();
    const drawn = vi.fn();
    render(<Counted onDraw={drawn} />);
    drawn.mockClear();
    await user.type(field(), "{ArrowDown}");
    expect(active()).toBe("Invoices");
    expect(drawn).not.toHaveBeenCalled();
  });

  it("throws a sentence that helps when a part stands alone", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<CommandInput />)).toThrow("inside a <Command>");
    quiet.mockRestore();
  });

  it("passes axe with results, without, and with an error", async () => {
    const { container, rerender } = render(<Pages items={groups} />);
    await expectNoA11yViolations(container);
    rerender(<Pages items={[]} error="No connection" />);
    await expectNoA11yViolations(container);
  });
});
