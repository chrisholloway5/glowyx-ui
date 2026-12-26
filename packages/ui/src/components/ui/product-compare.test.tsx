import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ProductCompare, type ProductCompareProps } from "./product-compare.js";

const items = [
  { id: "arlo", name: "Arlo" },
  { id: "bern", name: "Bern" },
  { id: "cleo", name: "Cleo" },
];

const groups = [
  {
    label: "Light",
    rows: [
      { label: "Brightness", better: "high", values: { arlo: 450, bern: 1800, cleo: 1800 } },
      { label: "Dimmer", values: { arlo: true, bern: true, cleo: true } },
    ],
  },
  {
    label: "Body",
    rows: [
      { label: "Repairable", values: { arlo: true, bern: false } },
      { label: "Colour", values: { arlo: "Red", bern: "Red", cleo: "Red" } },
    ],
  },
] as const;

const Lamps = (props: Partial<ProductCompareProps>) => (
  <ProductCompare label="Three lamps" locale="en-US" items={items} groups={groups} {...props} />
);

/** Takes a product out as an app does. */
function Shelf({ onAdd }: Pick<ProductCompareProps, "onAdd">) {
  const [kept, setKept] = useState(items);
  return (
    <Lamps
      items={kept}
      onAdd={onAdd}
      onRemove={(id) => setKept(kept.filter((item) => item.id !== id))}
    />
  );
}

const table = () => screen.getByRole("table", { name: "Three lamps" });
const row = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name}`) });
const cells = (name: string) =>
  within(row(name))
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
const heads = () =>
  screen.getAllByRole("columnheader").map((head) => head.querySelector("bdi")?.textContent);
const cross = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });
const differences = () => screen.getByRole("switch", { name: "Only differences" });

afterEach(() => vi.useRealTimers());

describe("ProductCompare", () => {
  it("is a table with a head for each product and each row", () => {
    render(<Lamps />);
    expect(heads()).toEqual([undefined, "Arlo", "Bern", "Cleo"]);
    expect(
      within(table())
        .getAllByRole("rowheader")
        .map((head) => head.textContent),
    ).toEqual(["Light", "Brightness", "Dimmer", "Body", "Repairable", "Colour"]);
    expect(cells("Dimmer")).toEqual(["Yes", "Yes", "Yes"]);
    // Not known isn't no.
    expect(cells("Repairable")).toEqual(["Yes", "No", "Not known"]);
  });

  it("writes numbers in the visitor's language, and marks the best, also when two share it", () => {
    const { rerender } = render(<Lamps />);
    expect(cells("Brightness")).toEqual(["450", "1,800 Best", "1,800 Best"]);
    rerender(<Lamps locale="de-DE" labels={{ best: "Bestwert", yes: "Ja" }} />);
    expect(cells("Brightness")).toEqual(["450", "1.800 Bestwert", "1.800 Bestwert"]);
    expect(cells("Dimmer")).toEqual(["Ja", "Ja", "Ja"]);
  });

  it("leaves out what is the same for all, and says how many rows", () => {
    vi.useFakeTimers();
    const onDifferencesOnlyChange = vi.fn();
    render(<Lamps onDifferencesOnlyChange={onDifferencesOnlyChange} />);
    fireEvent.click(differences());
    expect(onDifferencesOnlyChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText("Dimmer")).toBeNull();
    expect(screen.queryByText("Colour")).toBeNull();
    expect(row("Brightness")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getAllByText("2 rows are the same")).toHaveLength(2);
    fireEvent.click(differences());
    expect(row("Dimmer")).toBeInTheDocument();
    expect(onDifferencesOnlyChange).toHaveBeenLastCalledWith(false);
  });

  it("leaves the switch to you when you keep it", () => {
    const onDifferencesOnlyChange = vi.fn();
    render(<Lamps differencesOnly onDifferencesOnlyChange={onDifferencesOnlyChange} />);
    expect(differences()).toBeChecked();
    fireEvent.click(differences());
    expect(onDifferencesOnlyChange).toHaveBeenCalledWith(false);
    expect(differences()).toBeChecked();
    expect(screen.queryByText("Dimmer")).toBeNull();
  });

  it("says so when no row differs", () => {
    render(
      <Lamps
        defaultDifferencesOnly
        groups={[{ label: "Light", rows: [{ label: "Dimmer", values: {} }] }]}
      />,
    );
    expect(screen.getByRole("cell")).toHaveTextContent("They are the same in all of this");
    expect(screen.queryByRole("button", { name: "Light" })).toBeNull();
  });

  it("folds a group", () => {
    render(<Lamps groups={[groups[0], { ...groups[1], defaultOpen: false }]} />);
    const light = screen.getByRole("button", { name: "Light" });
    const body = screen.getByRole("button", { name: "Body" });
    expect(light).toHaveAttribute("aria-expanded", "true");
    expect(body).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Colour")).toBeNull();
    fireEvent.click(body);
    fireEvent.click(light);
    expect(row("Colour")).toBeInTheDocument();
    expect(screen.queryByText("Dimmer")).toBeNull();
  });

  it("takes another product into a column, and keeps the focus there", () => {
    render(<Lamps />);
    const lists = screen.getAllByRole("combobox");
    expect(lists.map((list) => list.getAttribute("aria-label"))).toEqual([
      "Product in column 1",
      "Product in column 2",
    ]);
    const [first] = lists as [HTMLElement];
    // What stands in the other column can't be chosen twice.
    expect(within(first).getByRole("option", { name: "Bern" })).toBeDisabled();
    first.focus();
    fireEvent.change(first, { target: { value: "cleo" } });
    expect(heads()).toEqual([undefined, "Cleo", "Bern", "Arlo"]);
    expect(cells("Repairable")).toEqual(["Not known", "No", "Yes"]);
    expect(first).toHaveFocus();
    expect(first).toHaveValue("cleo");
  });

  it("hands the focus on when a product goes, and says which has gone", () => {
    vi.useFakeTimers();
    render(<Shelf onAdd={() => {}} />);
    const press = (name: string) => {
      cross(name).focus();
      fireEvent.click(cross(name));
    };
    press("Cleo");
    expect(cross("Bern")).toHaveFocus();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByText("Cleo removed")).toBeInTheDocument();
    press("Arlo");
    expect(cross("Bern")).toHaveFocus();
    // Alone it differs from nothing.
    expect(screen.queryByRole("switch")).toBeNull();
    press("Bern");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Nothing to compare yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add a product" })).toHaveFocus();
  });

  it("takes the focus itself when nothing else is left", () => {
    render(<Shelf />);
    for (const name of ["Arlo", "Bern", "Cleo"]) {
      cross(name).focus();
      fireEvent.click(cross(name));
    }
    expect(document.querySelector("[data-slot=product-compare]")).toHaveFocus();
  });

  it("says nothing when the app itself shows other products, or keeps the one", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Lamps onRemove={() => {}} />);
    fireEvent.click(cross("Arlo"));
    act(() => vi.advanceTimersByTime(600));
    expect(screen.queryByText(/removed/)).toBeNull();
    rerender(<Lamps items={items.slice(0, 2)} onRemove={() => {}} />);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.queryByText(/removed/)).toBeNull();
  });

  it("shows pictures, buttons and the recommended one in a row of their own", () => {
    render(
      <Lamps
        highlight="bern"
        items={[
          { id: "arlo", name: "Arlo", href: "/arlo", detail: "€89" },
          { id: "bern", name: "Bern", action: <button type="button">Buy Bern</button> },
        ]}
      />,
    );
    expect(cells("Overview")).toEqual(["€89", "RecommendedBuy Bern"]);
    expect(screen.getByRole("link", { name: "Arlo" })).toHaveAttribute("href", "/arlo");
    // Two products both fit on a phone.
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("explains a row behind a small button", () => {
    render(
      <Lamps
        groups={[{ rows: [{ label: "USB ports", help: "Works with any switch", values: {} }] }]}
      />,
    );
    expect(screen.getByRole("button", { name: "About USB ports" })).toBeInTheDocument();
  });

  it("passes on what a div takes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <ProductCompare
        ref={ref}
        label="Three lamps"
        items={items}
        groups={groups}
        id="lamps"
        className="gap-8"
        density="compact"
      />,
    );
    expect(ref.current).toHaveAttribute("id", "lamps");
    expect(ref.current).toHaveAttribute("data-density", "compact");
    expect(ref.current).toHaveClass("gap-8");
    expect(ref.current).not.toHaveClass("gap-3");
  });

  it("renders on a server", () => {
    expect(renderToString(<Lamps />)).toContain("Brightness");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Lamps highlight="bern" onAdd={() => {}} onRemove={() => {}} />);
    await expectNoA11yViolations(container);
  });
});
