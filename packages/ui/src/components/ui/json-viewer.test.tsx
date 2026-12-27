import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type RefAttributes, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { JsonViewer, type JsonViewerProps } from "./json-viewer.js";

const order = {
  id: 1042,
  paid: true,
  note: null,
  customer: { name: "Ana Silva", "e.mail": "ana@example.com" },
  items: [{ name: "Desk lamp", price: 49 }, { name: "Shade" }],
  tags: [],
};

const draw = (props: Partial<JsonViewerProps> & RefAttributes<HTMLDivElement> = {}) =>
  render(<JsonViewer value={order} label="Order" {...props} />);
const tree = () => screen.getByRole("tree", { name: "Order" });
/** What each line shows, without the words for screen readers. */
const lines = () =>
  within(tree())
    .getAllByRole("treeitem")
    .map((row) => {
      const line = row.querySelector("[data-slot=json-viewer-line]") as HTMLElement;
      const kind = line.querySelector("[data-slot=json-viewer-kind]")?.textContent ?? "";
      return line.textContent.slice(0, line.textContent.length - kind.length);
    });
/** The tests' own reading of names drops the space after a colon. Browsers keep it. */
const row = (name: string | RegExp) =>
  screen.getByRole("treeitem", {
    name: (found) => {
      const read = found.replace(/:(?! )/, ": ");
      return typeof name === "string" ? read === name : name.test(read);
    },
  });
const box = () => screen.getByRole("searchbox", { name: "Search" });
const count = () => document.querySelector("[data-slot=json-viewer-count]")?.textContent;
const current = () =>
  document
    .querySelector("[data-slot=json-viewer-row][data-current]")
    ?.getAttribute("data-tree-row");

/** Holds the search itself, and lets no q into it. */
function Owner() {
  const [search, setSearch] = useState("");
  return (
    <>
      <JsonViewer
        value={order}
        label="Order"
        toolbar
        search={search}
        onSearchChange={(next) => setSearch(next.replace("q", ""))}
      />
      <output>{search}</output>
    </>
  );
}

let clipboard: string | undefined;
beforeEach(() => {
  clipboard = undefined;
});
afterEach(() => vi.restoreAllMocks());
/** `userEvent` with a clipboard whose text can be read. */
function user() {
  const actions = userEvent.setup();
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(async (text) => {
    clipboard = text;
  });
  return actions;
}
const copied = (text: string) => waitFor(() => expect(clipboard).toBe(text));

describe("JsonViewer", () => {
  it("shows the first level, and the size of what is closed", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = draw({ ref, className: "mt-4", id: "order" });
    expect(lines()).toEqual([
      "{ 6 keys }",
      "id: 1042",
      "paid: true",
      "note: null",
      "customer: { 2 keys }",
      "items: [ 2 ]",
      "tags: []",
    ]);
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current).toHaveAttribute("id", "order");
    expect(row("tags: [], list")).not.toHaveAttribute("aria-expanded");
    await expectNoA11yViolations(container);
  });

  it("says in words what a colour says to the eye", () => {
    draw({ defaultOpenDepth: 3, rootName: "order" });
    expect(
      within(tree())
        .getAllByRole("treeitem")
        .map(
          (one) => document.getElementById(one.getAttribute("aria-labelledby") ?? "")?.textContent,
        ),
    ).toEqual([
      "order: { 6 keys }, object",
      "id: 1042, number",
      "paid: true",
      "note: null",
      "customer: { 2 keys }, object",
      'name: "Ana Silva", text',
      'e.mail: "ana@example.com", text',
      "items: [ 2 ], list",
      "0: { 2 keys }, object",
      'name: "Desk lamp", text',
      "price: 49, number",
      "1: { 1 key }, object",
      'name: "Shade", text',
      "tags: [], list",
    ]);
  });

  it("goes with the keys of a tree, one stop for Tab", async () => {
    const actions = user();
    const onExpandedChange = vi.fn();
    draw({ onExpandedChange });
    await actions.tab();
    expect(row(/^\{ 6 keys/)).toHaveFocus();
    await actions.keyboard("{ArrowDown}cu");
    expect(row(/^customer/)).toHaveFocus();
    await actions.keyboard("{ArrowRight}");
    expect(onExpandedChange).toHaveBeenLastCalledWith([".", "customer"]);
    await actions.keyboard("{ArrowRight}");
    expect(row('name: "Ana Silva", text')).toHaveFocus();
    await actions.keyboard("{ArrowLeft}{Enter}");
    expect(row(/^customer/)).toHaveAttribute("aria-expanded", "false");
    await actions.tab();
    expect(tree()).not.toContainElement(document.activeElement as HTMLElement);
  });

  it("opens with a press anywhere on a line, but not when text was marked", async () => {
    const actions = user();
    draw();
    await actions.click(screen.getByText("customer"));
    expect(row(/^customer/)).toHaveAttribute("aria-expanded", "true");
    const line = screen.getByText("items");
    document.getSelection()?.selectAllChildren(line);
    fireEvent.click(line, { detail: 1 });
    expect(row(/^items/)).toHaveAttribute("aria-expanded", "false");
    document.getSelection()?.removeAllRanges();
    fireEvent.click(line, { detail: 1 });
    expect(row(/^items/)).toHaveAttribute("aria-expanded", "true");
  });

  it("keeps what is open when a new value comes", async () => {
    const { rerender } = draw();
    await user().click(screen.getByText("customer"));
    rerender(
      <JsonViewer value={{ ...order, customer: { name: "Ben Okafor" }, id: 7 }} label="Order" />,
    );
    expect(lines()).toContain('name: "Ben Okafor"');
    expect(lines()).toContain("id: 7");
    expect(row(/^items/)).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves what is open to its owner", async () => {
    const onExpandedChange = vi.fn();
    const { rerender } = draw({ expanded: ["."], onExpandedChange });
    await user().click(screen.getByText("items"));
    expect(onExpandedChange).toHaveBeenCalledWith([".", "items"]);
    expect(row(/^items/)).toHaveAttribute("aria-expanded", "false");
    rerender(<JsonViewer value={order} label="Order" expanded={["."]} defaultOpenDepth={9} />);
    expect(lines()).toHaveLength(7);
    rerender(<JsonViewer value={order} label="Order" expanded={[".", "items"]} />);
    expect(lines()).toHaveLength(9);
  });

  it("names a value that holds itself, and other things that JSON doesn't know", () => {
    const loop: Record<string, unknown> = {
      none: undefined,
      day: new Date(0),
      map: new Map([["k", 1]]),
      run: function save() {},
      big: 12n,
    };
    loop.list = [loop];
    draw({ value: loop, defaultOpenDepth: 5 });
    expect(lines()).toEqual([
      "{ 6 keys }",
      "none: undefined",
      "day: 1970-01-01T00:00:00.000Z",
      "map: { 1 key }",
      "k: 1",
      "run: \u0192 save()",
      "big: 12n",
      "list: [ 1 ]",
      "0: the same as everything",
    ]);
    expect(row("0: the same as everything")).toBeInTheDocument();
  });

  it("tells a key without letters from the whole", async () => {
    const actions = user();
    draw({ value: { "": 1 }, rootName: "answer" });
    expect(lines()).toEqual(["answer: { 1 key }", '"": 1']);
    act(() => row('"": 1, number').focus());
    await actions.keyboard("{Control>}c{/Control}");
    await copied("1");
  });

  it("keeps the 18 digits of a number in a text, also when it is copied", async () => {
    const text = '{"id": 123456789012345678, "ratio": 1.0}';
    const actions = user();
    draw({ value: text, toolbar: true });
    expect(lines()).toEqual(["{ 2 keys }", "id: 123456789012345678", "ratio: 1.0"]);
    await actions.click(screen.getByRole("button", { name: "Copy all" }));
    await copied('{\n  "id": 123456789012345678,\n  "ratio": 1.0\n}');
  });

  it("opens 50,000 entries in parts", async () => {
    draw({ value: { rows: Array.from({ length: 50_000 }, (_, i) => i) } });
    const actions = user();
    await actions.click(screen.getByText("rows"));
    expect(row("100 \u2026 199, 100 entries")).toHaveAttribute("aria-setsize", "500");
    // Not all of the 500 parts are in the page.
    expect(lines().length).toBeLessThan(100);
    await actions.click(screen.getByText("100 \u2026 199"));
    expect(row("100: 100, number")).toHaveAttribute("aria-level", "4");
  });

  it("cuts a long text, and opens it with a press", async () => {
    const text = `${"word ".repeat(60)}end`;
    const actions = user();
    draw({ value: { text }, maxStringLength: 50 });
    expect(lines()[1]).toMatch(/^text: "word[^e]*\u2026" {2}303 characters$/);
    await actions.click(screen.getByText("text"));
    expect(lines()[1]).toBe(`text: "${text}"`);
    await actions.keyboard("{Enter}");
    expect(lines()[1]).toContain("303 characters");
  });

  it("never draws all of a text that is as long as a picture, and copies all of it", async () => {
    const actions = user();
    const picture = "QUJD".repeat(50_000);
    draw({ value: { picture } });
    await actions.click(row(/^picture/));
    const drawn = lines()[1] ?? "";
    expect(drawn.length).toBeGreaterThan(50_000);
    expect(drawn.length).toBeLessThan(51_000);
    expect(drawn).toContain("200,000 characters");
    await actions.keyboard("{Control>}c{/Control}");
    await waitFor(() => expect(clipboard === picture).toBe(true));
  });

  it("writes a line break in a text as the file does, or as it is without quotes", () => {
    const { rerender } = draw({ value: ["a\n\u201cb\u201d"] });
    expect(lines()[1]).toBe('0: "a\\n\u201cb\u201d"');
    rerender(<JsonViewer value={["a\nb"]} label="Order" quotes={false} />);
    expect(lines()[1]).toBe("0: a\nb");
  });

  it("draws a value as its owner wants it, with links that keep their press", async () => {
    const onExpandedChange = vi.fn();
    draw({
      onExpandedChange,
      defaultOpenDepth: 2,
      renderValue: (value, path) =>
        path === "customer" ? (
          <a href="#ana">Ana</a>
        ) : typeof value === "boolean" ? (
          <i>{value ? "yes" : "no"}</i>
        ) : undefined,
    });
    expect(lines()).toContain("paid: yes");
    expect(lines()).toContain("id: 1042");
    await user().click(screen.getByRole("link", { name: "Ana" }));
    expect(onExpandedChange).not.toHaveBeenCalled();
  });
});

describe("JsonViewer's search", () => {
  it("opens the way to each match, counts and steps through them", async () => {
    const actions = user();
    draw({ toolbar: true });
    await actions.type(box(), "NAME");
    await waitFor(() => expect(count()).toBe("1 of 3"));
    expect(current()).toBe("customer.name");
    expect(row(/^items/)).toHaveAttribute("aria-expanded", "false");
    await actions.keyboard("{Enter}");
    expect(current()).toBe("items[0].name");
    expect(count()).toBe("2 of 3");
    await actions.click(screen.getByRole("button", { name: "Next match" }));
    await actions.click(screen.getByRole("button", { name: "Next match" }));
    expect(current()).toBe("customer.name");
    await actions.click(screen.getByRole("button", { name: "Previous match" }));
    expect(current()).toBe("items[1].name");
    expect(row('name: "Shade", text').querySelector("mark")).toHaveTextContent("name");

    // The way stays open when the search is gone, or nobody would see where it was.
    await actions.clear(box());
    await waitFor(() => expect(count()).toBeUndefined());
    expect(current()).toBeUndefined();
    expect(row('name: "Shade", text')).toBeInTheDocument();
  });

  it("says which line it is, and that there is none", async () => {
    const actions = user();
    draw({ toolbar: true });
    await actions.type(box(), "lamp");
    const spoken = () =>
      [...document.querySelectorAll("[data-slot=announcer]")]
        .map((one) => one.textContent)
        .join("");
    await waitFor(() => expect(spoken()).toBe("1 of 1: name, Desk lamp"), { timeout: 3000 });
    await actions.type(box(), "x");
    await waitFor(() => expect(count()).toBe("No matches"));
    expect(screen.getByRole("button", { name: "Next match" })).toBeDisabled();
  });

  it("goes with the down arrow to the match in the tree", async () => {
    const actions = user();
    draw({ toolbar: true });
    await actions.type(box(), "shade");
    await waitFor(() => expect(current()).toBe("items[1].name"));
    await actions.keyboard("{ArrowDown}");
    expect(row('name: "Shade", text')).toHaveFocus();
    await actions.clear(box());
    await actions.keyboard("{ArrowDown}");
    expect(row('name: "Shade", text')).toHaveFocus();
  });

  it("is there from the start with a search, and waits for a value that comes later", async () => {
    const html = renderToString(<JsonViewer value={order} label="Order" defaultSearch="lamp" />);
    expect(html).toContain('data-tree-row="items[0].name"');
    expect(html).toContain("<mark");
    const { rerender } = draw({ value: undefined, search: "lamp" });
    expect(lines()).toEqual(["undefined"]);
    rerender(<JsonViewer value={order} label="Order" search="lamp" />);
    expect(current()).toBe("items[0].name");
  });

  it("looks for what is written, not for what isn't seen", async () => {
    draw({ value: { list: ["list", { a: 1 }], when: new Date(0) }, search: "1970" });
    expect(current()).toBe("when");
  });

  it("says that it stops after a thousand matches", async () => {
    draw({
      toolbar: true,
      defaultSearch: "x",
      value: Array.from({ length: 1001 }, () => "x"),
    });
    expect(count()).toBe("1 of more than 1,000");
  });

  it("stands exactly at a thousand", () => {
    draw({ toolbar: true, defaultSearch: "x", value: Array.from({ length: 1000 }, () => "x") });
    expect(count()).toBe("1 of 1,000");
  });

  it("finds words that a long text has far from its start", () => {
    draw({
      value: { text: `${"word ".repeat(100)}needle` },
      maxStringLength: 40,
      search: "needle",
    });
    expect(lines()[1]).toMatch(/^text: "\u2026.*needle"/);
  });
});

describe("JsonViewer's copying", () => {
  it("copies the value of a line with Ctrl+C, indented by two, and says so", async () => {
    const actions = user();
    draw();
    await actions.tab();
    await actions.keyboard("{ArrowDown}c{Control>}c{/Control}");
    await copied('{\n  "name": "Ana Silva",\n  "e.mail": "ana@example.com"\n}');
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=json-viewer] > [data-slot=announcer]"),
      ).toHaveTextContent("Copied"),
    );
  });

  it("copies with Ctrl and the C of a Russian keyboard too, and not with the letter alone", async () => {
    const actions = user();
    draw();
    await actions.tab();
    const line = document.activeElement as Element;
    const key = { key: "с", code: "KeyC" };
    fireEvent.keyDown(line, key);
    expect(line).toHaveFocus();
    expect(fireEvent.keyDown(line, { ...key, ctrlKey: true })).toBe(false);
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=json-viewer] > [data-slot=announcer]"),
      ).toHaveTextContent("Copied"),
    );
  });

  it("copies the path of a key with a dot in quotes", async () => {
    const actions = user();
    draw({ copy: "path", rootName: "order", defaultOpenDepth: 2 });
    act(() => row(/^e\.mail/).focus());
    await actions.click(within(row(/^e\.mail/)).getByRole("button", { name: "Copy path" }));
    await copied('order.customer["e.mail"]');
    expect(row(/^customer/)).toHaveAttribute("aria-expanded", "true");
  });

  it("has both in the menu of a line", async () => {
    const actions = user();
    draw({ defaultOpenDepth: 2 });
    fireEvent.contextMenu(screen.getByText("Ana Silva", { exact: false }));
    await actions.click(await screen.findByRole("menuitem", { name: "Copy path" }));
    await copied("customer.name");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    fireEvent.contextMenu(screen.getByText("Ana Silva", { exact: false }));
    await actions.click(await screen.findByRole("menuitem", { name: "Copy value" }));
    await copied("Ana Silva");
  });

  it("opens the menu for the line under a finger that stays", async () => {
    draw({ defaultOpenDepth: 2 });
    const line = screen.getByText("Ana Silva", { exact: false });
    fireEvent.touchStart(line, { touches: [{ clientX: 5, clientY: 5 }] });
    const actions = user();
    await actions.click(await screen.findByRole("menuitem", { name: "Copy value" }));
    await copied("Ana Silva");
  });

  it("offers no path of a whole that has no name", () => {
    draw({ copy: "path" });
    const whole = row(/^\{ 6 keys/);
    expect(fireEvent.contextMenu(whole)).toBe(true);
    expect(fireEvent.keyDown(whole, { key: "c", ctrlKey: true })).toBe(true);
    expect(within(whole).queryByRole("button")).toBeNull();
  });

  it("leaves Ctrl+C and the menu to the browser where text is marked or copying is off", () => {
    const { unmount } = draw();
    const line = screen.getByText("id");
    document.getSelection()?.selectAllChildren(line);
    // `false` would mean that somebody has taken the event for something of their own.
    expect(fireEvent.keyDown(row(/^id/), { key: "c", ctrlKey: true })).toBe(true);
    expect(fireEvent.contextMenu(line)).toBe(true);
    document.getSelection()?.removeAllRanges();
    expect(fireEvent.contextMenu(line)).toBe(false);
    unmount();
    draw({ copy: "none" });
    expect(fireEvent.contextMenu(screen.getByText("id"))).toBe(true);
    expect(fireEvent.keyDown(row(/^id/), { key: "c", ctrlKey: true })).toBe(true);
    expect(within(tree()).queryByRole("button")).toBeNull();
  });
});

describe("JsonViewer with a text", () => {
  it("shows one that is no JSON as it is, with a mark where it breaks", async () => {
    const text = '{\n  "id": 1042,\n  "paid": yes\n}';
    const { container } = draw({ value: text, toolbar: true });
    expect(screen.getByRole("region", { name: "Order" })).toHaveTextContent('"paid": yes');
    expect(container).toHaveTextContent("It breaks at line 3, column 11.");
    expect(container.querySelector("[data-slot=json-viewer-break]")).toHaveTextContent("y");
    expect(screen.queryByRole("tree")).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();
    const actions = user();
    await actions.click(screen.getByRole("button", { name: "Copy all" }));
    await copied(text);
    await expectNoA11yViolations(container);
  });

  it("has something to see where the text ends too early", () => {
    const { container } = draw({ value: '{"id": 1' });
    expect(container.querySelector("[data-slot=json-viewer-break]")?.textContent).toBe("\u00a0");
  });

  it("goes from broken to whole, and says when there is nothing", () => {
    const { container, rerender } = draw({ value: "{" });
    rerender(<JsonViewer value='{"a": 1}' label="Order" />);
    expect(lines()).toEqual(["{ 1 key }", "a: 1"]);
    rerender(<JsonViewer value="  " label="Order" toolbar />);
    expect(container).toHaveTextContent("Nothing here");
    expect(container.querySelector("[data-slot=json-viewer-toolbar]")).toBeNull();
  });

  it("shows a value that is no list and no object as one line", () => {
    draw({ value: "42" });
    expect(lines()).toEqual(["42"]);
    expect(row("42, number")).toBeInTheDocument();
  });
});

describe("JsonViewer's toolbar", () => {
  it("opens and closes everything", async () => {
    const actions = user();
    draw({ toolbar: true });
    await actions.click(screen.getByRole("button", { name: "Open all" }));
    expect(lines()).toHaveLength(14);
    await actions.click(screen.getByRole("button", { name: "Close all" }));
    expect(lines()).toHaveLength(7);
  });

  it("speaks another language", () => {
    draw({
      toolbar: true,
      labels: { keys: (n) => `${n} chaves`, search: "Procurar", copyAll: "Copiar tudo" },
    });
    expect(lines()[0]).toBe("{ 6 chaves }");
    expect(screen.getByRole("searchbox", { name: "Procurar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar tudo" })).toBeInTheDocument();
  });

  it("gives its search to an owner", async () => {
    const actions = user();
    render(<Owner />);
    await actions.type(box(), "qid");
    expect(document.querySelector("output")).toHaveTextContent(/^id$/);
    await waitFor(() => expect(current()).toBe("id"));
  });
});
