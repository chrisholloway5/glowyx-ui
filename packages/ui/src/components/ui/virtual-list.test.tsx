import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VirtualList, type VirtualListHandle, type VirtualListProps } from "./virtual-list.js";

// Nothing has a size here, so a windowed list draws its first twenty. What is drawn after scrolling,
// what stays in place and what sticks is in e2e/items/virtual-list.spec.ts.

interface Person {
  id: number;
  name: string;
}
const people = (count: number): Person[] =>
  Array.from({ length: count }, (_, id) => ({ id, name: `Person ${id}` }));

function People({
  count = 10_000,
  ...props
}: Partial<VirtualListProps<Person>> & { count?: number }) {
  return (
    <VirtualList items={people(count)} getKey={({ id }) => id} label="People" {...props}>
      {props.children ?? (({ name }) => name)}
    </VirtualList>
  );
}
const rows = () => screen.queryAllByRole("listitem");
const texts = () => rows().map(({ textContent }) => textContent);

afterEach(() => vi.restoreAllMocks());

describe("VirtualList", () => {
  it("draws a few of ten thousand and says how many there are", () => {
    render(<People />);
    expect(rows()).toHaveLength(20);
    expect(rows()[4]?.getAttribute("aria-setsize")).toBe("10000");
    expect(rows()[4]?.getAttribute("aria-posinset")).toBe("5");
    expect(screen.getByRole("region", { name: "People" })).toBeTruthy();
  });

  it("keeps every item in the page with css, and up to 500 by itself", () => {
    const { rerender, container } = render(<People count={501} strategy="css" />);
    expect(rows()).toHaveLength(501);
    rerender(<People count={500} />);
    expect(rows()).toHaveLength(500);
    expect(container.querySelector("[data-strategy=css]")).toBeTruthy();
    rerender(<People count={501} />);
    expect(rows()).toHaveLength(20);
  });

  it("draws everything while there are fewer than thirty", () => {
    render(<People count={29} strategy="window" />);
    expect(rows()).toHaveLength(29);
    expect(rows()[0]?.className).not.toContain("content-visibility");
  });

  it("writes the same on a server, the end first with anchor end", () => {
    expect(renderToString(<People count={400} />).match(/<li/g)).toHaveLength(400);
    const html = renderToString(<People anchor="end" />);
    expect(html.match(/<li/g)).toHaveLength(20);
    expect(html).toContain("Person 9999");
  });

  it("keeps the element of an item when the strategy changes with the length", () => {
    const { rerender } = render(<People count={500} />);
    const first = rows()[0];
    rerender(<People count={600} />);
    expect(rows()[0]).toBe(first);
  });

  it("keeps the item with the focus and its neighbours in the page", () => {
    const { rerender } = render(
      <People count={400}>{({ name }) => <button type="button">{name}</button>}</People>,
    );
    act(() => screen.getByRole("button", { name: "Person 300" }).focus());
    rerender(<People>{({ name }) => <button type="button">{name}</button>}</People>);
    expect(texts().slice(-3)).toEqual(["Person 299", "Person 300", "Person 301"]);
    expect(document.activeElement?.textContent).toBe("Person 300");
    act(() => (document.activeElement as HTMLElement).blur());
    expect(rows()).toHaveLength(20);
  });

  it("follows the focused item when others come in front of it", () => {
    const button = ({ name }: Person) => <button type="button">{name}</button>;
    const { rerender } = render(<People count={400}>{button}</People>);
    act(() => screen.getByRole("button", { name: "Person 300" }).focus());
    const older = [{ id: -1, name: "New" }, ...people(10_000)];
    rerender(<People items={older}>{button}</People>);
    expect(document.activeElement?.textContent).toBe("Person 300");
  });

  it("calls the caller's own focus handlers too", () => {
    const onFocus = vi.fn();
    render(
      <People count={3} onFocus={onFocus}>
        {({ name }) => <button type="button">{name}</button>}
      </People>,
    );
    fireEvent.focus(screen.getByRole("button", { name: "Person 1" }));
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it("makes a list of each group, named by its heading and counted for itself", () => {
    const groups = [
      { index: 0, label: "A" },
      { index: 2, label: "B" },
    ];
    render(<People count={5} groups={groups} />);
    const b = screen.getByRole("list", { name: "B" });
    expect(
      within(b)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Person 2", "Person 3", "Person 4"]);
    const first = within(b).getAllByRole("listitem")[0];
    expect(first?.getAttribute("aria-setsize")).toBe("3");
    expect(first?.getAttribute("aria-posinset")).toBe("1");
  });

  it("leaves items before the first group without a heading", () => {
    render(<People count={5} groups={[{ index: 3, label: "Later" }]} />);
    expect(screen.getAllByRole("list")).toHaveLength(2);
    expect(
      within(screen.getByRole("list", { name: "Later" })).getAllByRole("listitem"),
    ).toHaveLength(2);
  });

  it("leaves the gap between items, and none before the first", () => {
    render(<People count={3} gap={8} />);
    expect(rows().map(({ style }) => style.paddingTop)).toEqual(["", "8px", "8px"]);
  });

  it("says that there is nothing, but not while something is on its way", () => {
    const { rerender } = render(<People count={0} empty="No people yet" />);
    expect(screen.getByText("No people yet")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
    rerender(<People count={0} empty="No people yet" loading loadingLabel="Fetching" />);
    expect(screen.queryByText("No people yet")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Fetching");
  });

  it("marks the list as busy while it loads", () => {
    render(<People count={3} loading />);
    expect(screen.getByRole("list").getAttribute("aria-busy")).toBe("true");
  });

  it("names the list itself when the page scrolls, and has no box", () => {
    render(<People count={3} page />);
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByRole("list", { name: "People" })).toBeTruthy();
  });

  it("is an ol when the order counts", () => {
    render(<People count={3} ordered />);
    expect(screen.getByRole("list").tagName).toBe("OL");
  });

  it("gives its root the ref and the rest of the props, and hands out its functions", () => {
    const root = createRef<HTMLElement>();
    const handle = createRef<VirtualListHandle>();
    render(
      <VirtualList
        items={people(3)}
        getKey={({ id }) => id}
        label="People"
        ref={root}
        handleRef={handle}
        id="people"
        className="h-40"
        height={90}
      >
        {({ name }) => name}
      </VirtualList>,
    );
    expect(root.current?.id).toBe("people");
    expect(root.current?.className).toContain("h-40");
    expect(root.current?.style.height).toBe("90px");
    expect(() => {
      handle.current?.scrollToIndex(2);
      handle.current?.scrollToKey(77);
    }).not.toThrow();
  });

  it("warns once when the box has no height", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(5000);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(5000);
    const { rerender } = render(<People count={400} />);
    rerender(<People count={401} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("height");
  });
});
