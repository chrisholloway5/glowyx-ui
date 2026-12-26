import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SizeGuide,
  type SizeGuideAnswer,
  SizeGuideFinder,
  type SizeGuideFinderProps,
  type SizeGuideProps,
  type SizeGuideSize,
  SizeGuideSystems,
  SizeGuideTable,
  type SizeGuideTableProps,
  SizeGuideUnits,
} from "./size-guide.js";

const measures = [
  { id: "chest", label: "Chest", help: "Around the fullest part." },
  { id: "waist", label: "Waist" },
  { id: "sleeve", label: "Sleeve" },
];

const shirts: readonly SizeGuideSize[] = [
  { id: "s", labels: { Size: "S" }, measures: { chest: [88, 95], waist: [76, 83], sleeve: 64 } },
  { id: "m", labels: { Size: "M" }, measures: { chest: [96, 103], waist: [84, 91], sleeve: 64 } },
  { id: "l", labels: { Size: "L" }, measures: { chest: [104, 111], waist: [92, 99], sleeve: 64 } },
  { id: "xl", labels: { Size: "XL" }, measures: { chest: [112, 119], waist: [100, 107] } },
];

const shoes: readonly SizeGuideSize[] = [
  { id: "36", labels: { EU: "36", UK: "3½" }, measures: { foot: 230 } },
  { id: "37", labels: { EU: "37", UK: "4" }, measures: { foot: 235 } },
  { id: "38", labels: { EU: "38" }, measures: { foot: 241 } },
];

type GuideProps = Partial<SizeGuideProps>;

const guide = (props: GuideProps = {}) => (
  <SizeGuide locale="en-IE" sizes={shirts} measures={measures} {...props} />
);
const shoeGuide = (props: GuideProps = {}) =>
  guide({ sizes: shoes, unit: "mm", measures: [{ id: "foot", label: "Foot" }], ...props });

const withFinder = (
  finder: SizeGuideFinderProps = {},
  props: GuideProps = {},
  table: SizeGuideTableProps = {},
) =>
  guide({
    ...props,
    children: (
      <>
        <SizeGuideUnits />
        <SizeGuideFinder {...finder} />
        <SizeGuideTable {...table} />
      </>
    ),
  });

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const rowOf = (name: string | RegExp) => screen.getByRole("row", { name });
/** What an eye sees in the cells of a row, without what only a screen reader reads. */
const seen = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.querySelector("bdi")?.textContent);
const heads = () => screen.getAllByRole("columnheader").map((each) => each.textContent);
const take = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const sentence = () => slot("size-guide-sentence")?.textContent;
const pause = (ms = 500) => act(() => vi.advanceTimersByTime(ms));

describe("SizeGuide", () => {
  it("draws the sizes in centimetres, with a caption that says so", () => {
    render(guide());
    expect(screen.getByRole("table", { name: "Measures in centimetres" })).toBeInTheDocument();
    expect(heads()).toEqual(["Size", "Chest", "Waist", "Sleeve"]);
    expect(seen(rowOf(/^S /))).toEqual(["88–95", "76–83", "64"]);
    // One system has no switch.
    expect(screen.queryByRole("radiogroup", { name: "Size system" })).toBeNull();
  });

  it("writes inches as a tape has them, and ranges follow each other without a gap", () => {
    const onUnitsChange = vi.fn();
    render(guide({ onUnitsChange }));
    take("in");
    expect(onUnitsChange.mock.calls).toEqual([["in"]]);
    expect(screen.getByRole("table", { name: "Measures in inches" })).toBeInTheDocument();
    const chest = shirts.map(({ labels }) => seen(rowOf(new RegExp(`^${labels.Size} `)))[0]);
    expect(chest).toEqual(["34½–37½", "37½–40½", "40½–44", "44–47"]);
  });

  it("reads ranges and fractions in words", () => {
    render(guide({ defaultUnits: "in" }));
    const [chest] = within(rowOf(/^S /)).getAllByRole("cell");
    expect(chest).toHaveAccessibleName("34 and a half to 37 and a half");
    take("cm");
    expect(chest).toHaveAccessibleName("88 to 95");
  });

  it("says where a measure isn't given", () => {
    render(guide());
    const cells = within(rowOf(/^XL /)).getAllByRole("cell");
    expect(cells[2]).toHaveAccessibleName("Not given");
    expect(cells[2]).toHaveTextContent("–");
  });

  it("starts with inches where people measure in them", () => {
    const { rerender } = render(guide({ locale: "en-US" }));
    expect(screen.getByRole("radio", { name: "in" })).toBeChecked();
    rerender(guide({ locale: "en-GB" }));
    expect(screen.getByRole("radio", { name: "in" })).toBeChecked();
    rerender(guide({ locale: "de" }));
    expect(screen.getByRole("radio", { name: "cm" })).toBeChecked();
    // What somebody has taken stays, whatever the language.
    take("in");
    rerender(guide({ locale: "fr-FR" }));
    expect(screen.getByRole("radio", { name: "in" })).toBeChecked();
  });

  it("leaves the unit to you when you control it", () => {
    const onUnitsChange = vi.fn();
    render(guide({ units: "cm", onUnitsChange }));
    take("in");
    expect(onUnitsChange).toHaveBeenCalledWith("in");
    expect(screen.getByRole("radio", { name: "cm" })).toBeChecked();
  });

  it("writes numbers as the language has them", () => {
    render(
      guide({
        locale: "de-AT",
        sizes: [{ id: "a", labels: { EU: "46" }, measures: { chest: [88.5, 92] } }],
        measures: [{ id: "chest", label: "Brust" }],
      }),
    );
    expect(seen(rowOf(/^46/))).toEqual(["88,5–92"]);
  });

  it("puts the system in front that somebody takes", () => {
    const onSystemChange = vi.fn();
    render(shoeGuide({ onSystemChange }));
    expect(heads()).toEqual(["EU", "UK", "Foot"]);
    expect(rowOf(/^36 /)).toBeInTheDocument();
    take("UK");
    expect(onSystemChange.mock.calls).toEqual([["UK"]]);
    expect(heads()).toEqual(["UK", "EU", "Foot"]);
    expect(seen(rowOf(/^3½ /))).toEqual(["36", "23"]);
    // It has no name in this system: the one it has stands in, and never an empty head.
    expect(rowOf(/^38 38/)).toBeInTheDocument();
  });

  it("begins with your system, and can leave the others out", () => {
    render(shoeGuide({ defaultSystem: "UK", children: <SizeGuideTable otherSystems={false} /> }));
    expect(heads()).toEqual(["UK", "Foot"]);
  });

  it("falls back to the first system when yours isn't there", () => {
    render(shoeGuide({ system: "US" }));
    expect(heads()[0]).toBe("EU");
    expect(screen.getByRole("radio", { name: "EU" })).toBeChecked();
  });

  it("marks the size that is chosen, and offers nothing to press without a handler", () => {
    const { rerender } = render(guide({ value: "m" }));
    expect(rowOf(/^M Your size/)).toHaveAttribute("data-selected", "true");
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.click(rowOf(/^L /));
    expect(rowOf(/^M Your size/)).toBeInTheDocument();
    rerender(guide({ value: null }));
    expect(screen.queryByText("Your size")).toBeNull();
  });

  it("chooses a size with its button, and anywhere in its row", () => {
    const onValueChange = vi.fn();
    render(guide({ onValueChange }));
    fireEvent.click(screen.getByRole("button", { name: "M" }));
    expect(onValueChange.mock.calls).toEqual([["m"]]);
    expect(screen.getByRole("button", { name: "M" })).toHaveAttribute("aria-pressed", "true");
    const cell = within(rowOf(/^L /)).getAllByRole("cell")[1];
    fireEvent.click(cell as HTMLElement);
    expect(onValueChange.mock.calls).toEqual([["m"], ["l"]]);
    expect(screen.getByRole("button", { name: "M" })).toHaveAttribute("aria-pressed", "false");
  });

  it("says what is sold out, and lets nobody choose it", () => {
    const onValueChange = vi.fn();
    render(guide({ onValueChange, available: ["s", "m"] }));
    expect(screen.getAllByRole("button").map((each) => each.textContent)).toEqual(["S", "M"]);
    const row = rowOf(/^L Sold out/);
    fireEvent.click(row);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("draws a list for narrow places beside the table", () => {
    render(guide({ value: "m", children: <SizeGuideTable narrow="list" caption="Our shirts" /> }));
    const list = screen.getByRole("region", { name: "Our shirts" });
    expect(within(list).getAllByRole("term")).toHaveLength(12);
    expect(within(list).getAllByRole("definition")[0]).toHaveTextContent("88–95");
    expect(slots("size-guide-list-size")[1]).toHaveAttribute("data-selected", "true");
  });

  it("marks the column under a mouse without drawing the rows again", () => {
    const draws = vi.fn();
    const counted = shirts.map((size) => ({
      ...size,
      get labels() {
        draws();
        return size.labels;
      },
    }));
    render(guide({ sizes: counted }));
    const columns = [...document.querySelectorAll("col")];
    draws.mockClear();
    const [chest, waist] = within(rowOf(/^M /)).getAllByRole("cell") as [HTMLElement, HTMLElement];
    fireEvent.pointerOver(chest, { pointerType: "mouse" });
    expect(columns.map((each) => each.hasAttribute("data-over"))).toEqual([
      false,
      true,
      false,
      false,
    ]);
    fireEvent.pointerOver(waist, { pointerType: "mouse" });
    expect(columns.map((each) => each.hasAttribute("data-over"))).toEqual([
      false,
      false,
      true,
      false,
    ]);
    fireEvent.pointerLeave(screen.getByRole("table"), { pointerType: "mouse" });
    expect(document.querySelector("col[data-over]")).toBeNull();
    // A finger leaves no mark behind.
    fireEvent.pointerOver(chest, { pointerType: "touch" });
    expect(document.querySelector("col[data-over]")).toBeNull();
    expect(draws).not.toHaveBeenCalled();
  });

  it("stands without sizes and without measures", () => {
    const { rerender } = render(guide({ sizes: [] }));
    expect(screen.getAllByRole("row")).toHaveLength(1);
    rerender(guide({ measures: [] }));
    expect(heads()).toEqual(["Size"]);
  });

  it("takes your words", () => {
    render(
      guide({
        defaultValue: "m",
        labels: {
          size: "Größe",
          yours: "Deine Größe",
          caption: (units) => `Maße in ${units}`,
          range: (from, to) => `${from} bis ${to}`,
        },
      }),
    );
    expect(screen.getByRole("table", { name: "Maße in cm" })).toBeInTheDocument();
    expect(within(rowOf(/^M Deine Größe/)).getAllByRole("cell")[0]).toHaveAccessibleName(
      "96 bis 103",
    );
  });

  it("passes on refs, classes and props, and its table can be another element", () => {
    const [root, table, finder] = [
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
      createRef<HTMLDivElement>(),
    ];
    render(
      <SizeGuide
        ref={root}
        id="guide"
        className="gap-8"
        render={<section aria-label="Sizes" />}
        locale="en-IE"
        sizes={shirts}
        measures={measures}
      >
        <SizeGuideUnits className="ms-auto" data-testid="units" />
        <SizeGuideFinder ref={finder} className="gap-2" title="Finder" />
        <SizeGuideTable ref={table} className="text-base" maxHeight="12rem" />
      </SizeGuide>,
    );
    expect(root.current).toBe(screen.getByRole("region", { name: "Sizes" }));
    expect(root.current).toHaveClass("gap-8");
    expect(root.current).not.toHaveClass("gap-4");
    expect(root.current).toHaveAttribute("id", "guide");
    expect(table.current).toBe(screen.getByRole("table"));
    expect(table.current).toHaveClass("text-base");
    expect(finder.current).toHaveAttribute("title", "Finder");
    expect(finder.current).toHaveClass("gap-2");
    expect(screen.getByTestId("units")).toHaveAttribute("data-slot", "size-guide-units");
  });

  it("says which part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SizeGuideTable />)).toThrow(
      "Glowyx UI: SizeGuideTable must stand inside a SizeGuide.",
    );
    expect(() => render(<SizeGuideSystems />)).toThrow("SizeGuideSystems must stand inside");
    vi.mocked(console.error).mockRestore();
  });

  it("wakes up without a complaint", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = withFinder({}, { locale: undefined, onValueChange: () => {} });
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page);
    expect(box.querySelector("table")).not.toBeNull();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(box, page);
    });
    expect(error).not.toHaveBeenCalled();
    act(() => root?.unmount());
    box.remove();
    error.mockRestore();
  });

  it("has nothing that axe complains about", async () => {
    const { container } = render(
      withFinder({}, { value: "m", onValueChange: () => {}, available: ["s", "m"] }),
    );
    await expectNoA11yViolations(container);
  });
});

describe("SizeGuideFinder", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("answers once somebody stops typing", () => {
    const onAnswer = vi.fn();
    render(withFinder({ onAnswer }));
    expect(sentence()).toBe("Type a measure to find your size.");
    type("Chest", "9");
    pause(300);
    type("Chest", "98");
    pause(300);
    expect(sentence()).toBe("Type a measure to find your size.");
    pause(200);
    expect(sentence()).toBe("Your size is M.");
    expect(onAnswer).toHaveBeenCalledTimes(1);
    // Sizes, and not what somebody measures.
    const answer = onAnswer.mock.calls[0]?.[0] as SizeGuideAnswer;
    expect(answer).toMatchObject({ reason: "fits", size: "m", between: null });
    expect(JSON.stringify(answer)).not.toContain("98");
  });

  it("answers at once on Enter, sends no form, and on leaving the field", () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    render(<form ref={(form) => form?.addEventListener("submit", onSubmit)}>{withFinder()}</form>);
    type("Chest", "106");
    expect(fireEvent.keyDown(field("Chest"), { key: "Enter" })).toBe(false);
    expect(sentence()).toBe("Your size is L.");
    type("Chest", "90");
    fireEvent.blur(field("Chest"));
    expect(sentence()).toBe("Your size is S.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("keeps the length when the unit changes, and what was typed on the way back", () => {
    render(withFinder());
    type("Chest", "95");
    pause();
    expect(sentence()).toBe("Your size is S.");
    take("in");
    expect(field("Chest")).toHaveValue("37.4");
    expect(sentence()).toBe("Your size is S.");
    take("cm");
    expect(field("Chest")).toHaveValue("95");
    // Typed in inches with a fraction, as a tape has it.
    take("in");
    type("Chest", "39 1/2");
    pause();
    expect(sentence()).toBe("Your size is M.");
    take("cm");
    expect(field("Chest")).toHaveValue("100.3");
  });

  it("names both sizes where two measures differ", () => {
    const { rerender } = render(withFinder());
    type("Chest", "98");
    type("Waist", "95");
    pause();
    expect(sentence()).toBe("Chest M, Waist L. For a regular fit take L.");
    rerender(withFinder({ fit: "close" }));
    expect(sentence()).toBe("Chest M, Waist L. For a close fit take M.");
  });

  it("names both sizes when a length lies between them", () => {
    render(withFinder());
    type("Chest", "95.5");
    pause();
    expect(sentence()).toBe("You are between S and M. For a regular fit take M.");
  });

  it("takes one more for a loose fit", () => {
    render(withFinder({ fit: "loose" }));
    type("Chest", "98");
    pause();
    expect(sentence()).toBe("For a loose fit take L.");
  });

  it("says when a measure is outside of the table, or decides nothing", () => {
    render(withFinder());
    type("Chest", "140");
    pause();
    expect(sentence()).toBe("Chest is larger than our largest size.");
    expect(slot("size-guide-found")).toBeNull();
    type("Chest", "50");
    pause();
    expect(sentence()).toBe("Chest is smaller than our smallest size.");
    type("Chest", "");
    type("Sleeve", "64");
    pause();
    expect(sentence()).toBe("That is the same in several sizes. Add another measure.");
  });

  it("says what it can't read, and only once somebody has stopped", () => {
    render(withFinder());
    type("Chest", "wide");
    expect(field("Chest")).not.toHaveAttribute("aria-invalid", "true");
    pause();
    expect(screen.getByText("Enter a number, such as 95.")).toBeInTheDocument();
    type("Chest", "");
    pause();
    expect(screen.queryByText("Enter a number, such as 95.")).toBeNull();
  });

  it("chooses the size it has found", () => {
    const onValueChange = vi.fn();
    render(withFinder({}, { onValueChange }));
    type("Chest", "98");
    pause();
    fireEvent.click(screen.getByRole("button", { name: "Choose M" }));
    expect(onValueChange.mock.calls).toEqual([["m"]]);
    expect(rowOf(/^M Your size/)).toBeInTheDocument();
    expect(slot("size-guide-take")).toHaveTextContent("Your size");
  });

  it("says when the size it has found is sold out, and offers nothing to press", () => {
    render(withFinder({}, { onValueChange: () => {}, available: ["s"] }));
    type("Chest", "98");
    pause();
    expect(sentence()).toBe("Your size is M. M is sold out.");
    expect(slot("size-guide-take")).toBeNull();
  });

  it("asks only for the measures you name, with how to take them", () => {
    render(withFinder({ measures: ["chest"], picture: <svg aria-hidden="true" /> }));
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(field("Chest")).toHaveAccessibleDescription("cm Around the fullest part.");
    expect(slot("size-guide-picture")).not.toBeNull();
  });

  it("tells a screen reader each new answer", () => {
    render(withFinder());
    type("Chest", "98");
    pause();
    pause(300);
    expect(screen.getByRole("status")).toHaveTextContent("Your size is M.");
  });

  it("puts no value into a form around it", () => {
    render(<form aria-label="Order">{withFinder()}</form>);
    type("Chest", "98");
    pause();
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Order" });
    expect([...new FormData(form).keys()]).toEqual([]);
  });
});
