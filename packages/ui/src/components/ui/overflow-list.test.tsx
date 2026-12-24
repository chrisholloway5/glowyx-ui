import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import { OverflowList, type OverflowListProps } from "./overflow-list.js";

const names = ["Ash", "Birch", "Cedar", "Elm", "Fir", "Hazel"];

/** jsdom lays nothing out, but it knows a width that is set: 50px for an item, 30px for the "more", 10px between. */
let sheet: HTMLStyleElement;
beforeEach(() => {
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent =
    "[data-slot=overflow-list]{column-gap:10px;width:350px}" +
    "[data-slot=overflow-list-item]{width:50px}[data-slot=overflow-list-more]{width:30px}";
});
afterEach(() => sheet.remove());

const row = () => document.querySelector("[data-slot=overflow-list]");
/** What is seen, in the order in which it stands in the row. */
const seen = () =>
  Array.from(row()?.children ?? [])
    .filter((cell) => getComputedStyle(cell).visibility !== "hidden")
    .map((cell) =>
      (cell as HTMLElement).dataset.slot === "overflow-list-more" ? "…" : cell.textContent,
    );

const list = (width: number, props: Partial<OverflowListProps<string>> = {}) => (
  <OverflowList items={names} style={{ width }} {...props}>
    {props.children ?? ((name) => <span>{name}</span>)}
  </OverflowList>
);

describe("OverflowList", () => {
  it("shows everything and nothing else while there is room", () => {
    render(list(350));
    expect(seen()).toEqual(names);
  });

  it("gathers what doesn't fit, and names how many there are", () => {
    // 3 × 60 + 30
    render(list(210));
    expect(seen()).toEqual(["Ash", "Birch", "Cedar", "…"]);
    expect(screen.getByText("+3")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("3 more")).toHaveClass("sr-only");
  });

  it("writes the number in the caller's words", () => {
    render(list(210, { labels: { more: (count) => `noch ${count}` } }));
    expect(screen.getByText("noch 3")).toBeInTheDocument();
  });

  it("takes from the start or the middle, and stands in that place", () => {
    const { rerender } = render(list(210, { from: "start" }));
    expect(seen()).toEqual(["…", "Elm", "Fir", "Hazel"]);
    rerender(list(210, { from: "middle" }));
    expect(seen()).toEqual(["Ash", "…", "Fir", "Hazel"]);
  });

  it("lets the lowest rank go first", () => {
    render(list(210, { getPriority: (name) => (name === "Hazel" ? 2 : name === "Ash" ? 0 : 1) }));
    expect(seen()).toEqual(["Birch", "Cedar", "Hazel", "…"]);
  });

  it("keeps the first few whatever happens, and lets only those get narrower", () => {
    render(list(20, { min: 2 }));
    expect(seen()).toEqual(["Ash", "Birch", "…"]);
    const cells = document.querySelectorAll("[data-slot=overflow-list-item]");
    expect(cells[0]).toHaveClass("min-w-0", "flex-initial");
    expect(cells[1]).toHaveClass("min-w-0", "flex-initial");
    expect(cells[2]).toHaveClass("flex-none");
  });

  it("hides all of them when none has to stay", () => {
    render(list(20, { min: 0 }));
    expect(seen()).toEqual(["…"]);
  });

  it("fills two lines before it hides anything", () => {
    const { rerender } = render(list(170, { maxRows: 2 }));
    expect(seen()).toEqual(names);
    // Two in a line. The "more" needs a place in the second one.
    rerender(list(110, { maxRows: 2 }));
    expect(seen()).toEqual(["Ash", "Birch", "Cedar", "…"]);
    rerender(list(110, { maxRows: 3 }));
    expect(seen()).toEqual(names);
    rerender(list(110, { maxRows: Number.POSITIVE_INFINITY }));
    expect(seen()).toEqual(names);
  });

  it("gives the hidden items to `more`, and tells an item that it is hidden", () => {
    const more = vi.fn((hidden: string[]) => <button type="button">{hidden.join()}</button>);
    render(
      list(210, {
        more,
        children: (name, { hidden }) => <i>{hidden ? `(${name})` : name}</i>,
      }),
    );
    expect(screen.getByRole("button", { name: "Elm,Fir,Hazel" })).toBeInTheDocument();
    expect(screen.getByText("(Elm)")).not.toBeVisible();
    expect(screen.getByText("Cedar")).toBeVisible();
  });

  it("keeps what somebody typed in an item while it is hidden", async () => {
    const children = (name: string) => <input aria-label={name} />;
    const { rerender } = render(list(350, { children }));
    await userEvent.type(screen.getByLabelText("Hazel"), "nuts");
    rerender(list(210, { children }));
    triggerResize(row() as Element);
    await waitFor(() => expect(screen.getByLabelText("Hazel")).not.toBeVisible());
    expect(screen.getByLabelText("Hazel").closest("[inert]")).not.toBeNull();
    rerender(list(350, { children }));
    triggerResize(row() as Element);
    await waitFor(() => expect(screen.getByLabelText("Hazel")).toBeVisible());
    expect(screen.getByLabelText("Hazel")).toHaveValue("nuts");
  });

  it("moves an item with its key", () => {
    const people = [{ id: "a" }, { id: "b" }];
    const draw = (items: typeof people) => (
      <OverflowList items={items} getKey={({ id }) => id}>
        {({ id }) => <b>{id}</b>}
      </OverflowList>
    );
    const { rerender } = render(draw(people));
    const first = screen.getByText("a");
    rerender(draw([...people].reverse()));
    expect(screen.getByText("a")).toBe(first);
  });

  it("has li in a list, and draws nothing without items", async () => {
    const { container, rerender } = render(list(210, { render: <ul />, "aria-label": "Trees" }));
    expect(screen.getByRole("list", { name: "Trees" }).children[0]?.tagName).toBe("LI");
    await expectNoA11yViolations(container);
    rerender(list(210, { items: [] }));
    expect(container).toBeEmptyDOMElement();
  });

  it("hands on its ref and the caller's classes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <OverflowList ref={ref} items={names} className="gap-4 mt-2">
        {(name) => name}
      </OverflowList>,
    );
    expect(ref.current).toBe(row());
    expect(row()).toHaveClass("gap-4", "mt-2");
    expect(row()).not.toHaveClass("gap-2");
    expect(row()).toHaveAttribute("data-from", "end");
    expect(row()).toHaveAttribute("data-max-rows", "1");
  });

  it("sends all items from a server, cut off after one line until it wakes up", () => {
    const html = renderToString(list(100));
    for (const name of names) expect(html).toContain(name);
    expect(html).not.toContain("more");
    expect(html).toMatch(/ overflow-clip"/);
    expect(html).toContain("noscript:flex-wrap");
  });
});

it("types", () => {
  <OverflowList items={[{ id: 1 }]} more={(hidden) => hidden[0]?.id}>
    {(item) => {
      expectTypeOf(item).toEqualTypeOf<{ id: number }>();
      return item.id;
    }}
  </OverflowList>;
});
