import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  VariantMatrix,
  type VariantMatrixProps,
  type VariantMatrixVariant,
} from "./variant-matrix.js";

const size = { name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "L" }] };
const color = {
  name: "Colour",
  values: [{ value: "Blue", color: "#24c" }, { value: "Red" }, { value: "Sand" }],
};
/** Sand isn't made in L, and nine red ones in M are left. */
const variants: VariantMatrixVariant[] = color.values.flatMap(({ value: c }) =>
  size.values
    .filter(({ value: s }) => !(c === "Sand" && s === "L"))
    .map(({ value: s }) => ({
      id: `${c}-${s}`,
      options: { Colour: c, Size: s },
      stock: c === "Red" && s === "M" ? 9 : 2000,
      price: s === "L" ? 12 : 10,
    })),
);

const Matrix = (props: Partial<Omit<VariantMatrixProps, "ref">>) => (
  <VariantMatrix
    options={[size, color]}
    variants={variants}
    currency="EUR"
    locale="en-IE"
    {...props}
  />
);

const cell = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const at = (row: string, column: string) =>
  cell(`${row}, ${column}, quantity, ${row === "Red" && column === "M" ? "9" : "2,000"} in stock`);
const part = (name: string) =>
  [...document.querySelectorAll(`[data-slot=variant-matrix-${name}]`)].map((each) =>
    each.textContent?.replace(/\u00a0/g, " "),
  );
const paste = (input: HTMLElement, text: string) =>
  fireEvent.paste(input, { clipboardData: { getData: () => text } });
const type = (input: HTMLElement, value: string) => {
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value } });
};
const enter = (input: HTMLElement, value: string) => {
  type(input, value);
  fireEvent.blur(input);
};

afterEach(() => vi.useRealTimers());

describe("the table", () => {
  it("has the first option across and the second down, and no input where nothing is made", () => {
    render(<Matrix />);
    const table = screen.getByRole("table", { name: "Quantities" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((each) => each.textContent),
    ).toEqual(["Colour", "S", "M", "L", "Total"]);
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((each) => each.textContent),
    ).toEqual(["Blue", "Red", "Sand", "Total"]);
    expect(screen.getAllByRole("textbox")).toHaveLength(8);
    expect(part("missing")).toEqual(["Not made"]);
    expect(at("Blue", "S")).toHaveValue("");
  });

  it("is a list with one option, and has groups with a third", () => {
    const { rerender } = render(
      <Matrix
        options={[size]}
        variants={size.values.map(({ value }) => ({ id: value, options: { Size: value } }))}
      />,
    );
    expect(cell("S, quantity")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((each) => each.textContent)).toEqual([
      "Size",
      "Quantity",
    ]);
    const cut = { name: "Cut", values: [{ value: "Slim" }, { value: "Wide" }] };
    rerender(
      <Matrix
        options={[size, color, cut]}
        variants={cut.values.flatMap(({ value }) =>
          variants.map((each) => ({
            ...each,
            id: `${value}-${each.id}`,
            options: { ...each.options, Cut: value },
          })),
        )}
      />,
    );
    expect(part("group")).toEqual(["Slim", "Wide"]);
    expect(cell("Wide, Blue, S, quantity, 2,000 in stock")).toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(16);
  });

  it("says when something is sold out, and what a pack holds", () => {
    render(
      <Matrix
        options={[size]}
        variants={[
          { id: "S", options: { Size: "S" }, available: false },
          { id: "M", options: { Size: "M" }, stock: 0, step: 6 },
          { id: "L", options: { Size: "L" }, step: 6, price: 4 },
        ]}
        showPrice
      />,
    );
    expect(cell("S, quantity, Sold out")).toHaveAttribute("readonly");
    expect(cell("M, quantity, Sold out, packs of 6")).toHaveAttribute("readonly");
    expect(cell("L, quantity, €4.00, packs of 6")).not.toHaveAttribute("readonly");
  });

  it("has a line for the pack when all come in the same one", () => {
    render(<Matrix variants={variants.map((each) => ({ ...each, step: 6 }))} />);
    expect(part("pack")).toEqual(["Sold in packs of 6."]);
    expect(part("detail")).not.toContain("packs of 6");
  });

  it("hands on className, ref and other props, and has no violations", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <VariantMatrix
        ref={ref}
        className="mt-4"
        id="order"
        options={[size, color]}
        variants={variants}
        defaultValue={{ "Red-M": 12 }}
      />,
    );
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current).toHaveAttribute("id", "order");
    await expectNoA11yViolations(container);
  });

  it("is drawn on a server", () => {
    const html = renderToString(<Matrix defaultValue={{ "Blue-S": 1200 }} />);
    expect(html).toContain('value="1,200"');
  });

  it("holds nothing at all", () => {
    render(<Matrix options={[]} variants={[]} />);
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("typing", () => {
  it("changes the totals with each number", () => {
    const onValueChange = vi.fn();
    render(<Matrix onValueChange={onValueChange} />);
    type(at("Blue", "S"), "10");
    type(at("Blue", "L"), "5");
    type(at("Red", "S"), "1");
    expect(part("row-total")).toEqual(["15€160.00", "1€10.00", "0"]);
    expect(part("column-total")).toEqual(["11€110.00", "0", "5€60.00"]);
    expect(part("total")).toEqual(["16€170.00"]);
    expect(onValueChange).toHaveBeenLastCalledWith(
      { "Blue-S": 10, "Blue-L": 5, "Red-S": 1 },
      expect.objectContaining({ reason: "input", ids: ["Red-S"] }),
    );
    type(at("Blue", "L"), "");
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ "Blue-S": 10, "Red-S": 1 });
  });

  it("keeps the last number while what is typed is none, and goes back to it", () => {
    const onValueChange = vi.fn();
    render(<Matrix defaultValue={{ "Blue-S": 7 }} onValueChange={onValueChange} />);
    for (const text of ["7x", "-3", "lots"]) type(at("Blue", "S"), text);
    expect(at("Blue", "S")).toHaveValue("lots");
    fireEvent.blur(at("Blue", "S"));
    expect(at("Blue", "S")).toHaveValue("7");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows no money when one of the prices isn't known", () => {
    render(
      <Matrix
        variants={variants.map((each) =>
          each.id === "Red-S" ? { ...each, price: undefined } : each,
        )}
        defaultValue={{ "Blue-S": 1, "Red-S": 1 }}
      />,
    );
    expect(part("total")).toEqual(["2"]);
    expect(part("row-total")[0]).toBe("1€10.00");
  });

  it("leaves a value that its owner keeps", () => {
    render(<Matrix value={{ "Blue-S": 2 }} />);
    enter(at("Blue", "S"), "5");
    expect(at("Blue", "S")).toHaveValue("2");
  });

  it("rounds to whole packs when the cell is left, and says so", () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(
      <Matrix
        variants={variants.map((each) => ({ ...each, step: 6 }))}
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      />,
    );
    const input = cell("Blue, S, quantity, 2,000 in stock, packs of 6");
    type(input, "13");
    expect(input).toHaveValue("13");
    expect(onValueCommitted).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(input).toHaveValue("18");
    expect(part("notice")).toEqual(["Blue, S: changed to 18, as it comes in packs of 6."]);
    expect(onValueChange.mock.lastCall).toEqual([
      { "Blue-S": 18 },
      expect.objectContaining({ reason: "round" }),
    ]);
    expect(onValueCommitted.mock.calls).toEqual([[{ "Blue-S": 18 }]]);
  });

  it("rounds down when a pack more isn't there, and up to the least", () => {
    render(
      <Matrix
        options={[size]}
        variants={[
          { id: "S", options: { Size: "S" }, stock: 14, step: 6 },
          { id: "M", options: { Size: "M" }, min: 10 },
        ]}
      />,
    );
    enter(cell("S, quantity, 14 in stock, packs of 6"), "13");
    expect(cell("S, quantity, 14 in stock, packs of 6")).toHaveValue("12");
    enter(cell("M, quantity, at least 10"), "3");
    expect(cell("M, quantity, at least 10")).toHaveValue("10");
    expect(part("notice")).toEqual(["M: changed to 10, the least that is sold."]);
  });

  it("keeps a number above the stock, and tells of it", () => {
    vi.useFakeTimers();
    render(<Matrix />);
    enter(at("Red", "M"), "20");
    expect(at("Red", "M")).toHaveValue("20");
    expect(at("Red", "M")).toHaveAttribute("aria-invalid", "true");
    expect(at("Red", "M")).toHaveAccessibleDescription("Only 9");
    const problem = "Red, M: 20 asked for, 9 in stock.";
    expect(part("problem")).toEqual([problem]);
    act(() => vi.advanceTimersByTime(600));
    expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent(problem);
    enter(at("Red", "M"), "9");
    expect(at("Red", "M")).not.toHaveAttribute("aria-invalid");
    expect(part("problem")).toEqual([]);
  });

  it("tells of no number that its owner has cut", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Matrix value={{}} />);
    type(at("Red", "M"), "20");
    rerender(<Matrix value={{ "Red-M": 9 }} />);
    fireEvent.blur(at("Red", "M"));
    expect(at("Red", "M")).toHaveValue("9");
    act(() => vi.advanceTimersByTime(600));
    expect(document.querySelector("[data-slot=announcer]")).toBeEmptyDOMElement();
  });

  it("tells of a few that are too many, and counts the others", () => {
    render(
      <Matrix
        variants={variants.map((each) => ({ ...each, stock: undefined, max: 5 }))}
        defaultValue={Object.fromEntries(variants.map(({ id }) => [id, 6]))}
      />,
    );
    expect(part("problem")).toHaveLength(4);
    expect(part("problem").at(0)).toBe("Blue, S: 6 asked for, 5 at most.");
    expect(part("problem").at(-1)).toBe("5 more are above what can be ordered.");
  });

  it("says the total once the numbers rest", () => {
    vi.useFakeTimers();
    render(<Matrix />);
    type(at("Blue", "S"), "1");
    act(() => vi.advanceTimersByTime(1000));
    type(at("Blue", "S"), "12");
    act(() => vi.advanceTimersByTime(1000));
    const spoken = () =>
      [...document.querySelectorAll("[data-slot=announcer]")].map((each) => each.textContent);
    expect(spoken().join("")).toBe("");
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toContain("Total: 12 pieces, €120.00");
  });

  it("says no total when the page only hands on the same numbers again", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Matrix value={{ "Blue-S": 3 }} />);
    rerender(<Matrix value={{ "Blue-S": 3 }} />);
    act(() => vi.advanceTimersByTime(2000));
    for (const each of document.querySelectorAll("[data-slot=announcer]"))
      expect(each).toBeEmptyDOMElement();
  });
});

describe("the keys", () => {
  it("go to the cell below and above, over what isn't made", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Matrix
          variants={variants.filter(({ id }) => id !== "Red-S")}
          defaultValue={{ "Blue-S": 3 }}
        />
      </form>,
    );
    await user.click(at("Blue", "S"));
    await user.keyboard("{Enter}");
    expect(at("Sand", "S")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(at("Sand", "S")).toHaveFocus();
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(at("Blue", "S")).toHaveFocus();
    await user.keyboard("5{ArrowDown}{ArrowUp}");
    expect(at("Blue", "S")).toHaveFocus();
    // It was marked as a whole, so the 5 took its place.
    expect(at("Blue", "S")).toHaveValue("5");
    await user.keyboard("{Tab}");
    expect(at("Blue", "M")).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("change the number by a pack with Alt, within what there is", async () => {
    const user = userEvent.setup();
    render(
      <Matrix
        options={[size]}
        variants={[{ id: "S", options: { Size: "S" }, step: 6, min: 12, stock: 20 }]}
      />,
    );
    const input = cell("S, quantity, 20 in stock, packs of 6, at least 12");
    await user.click(input);
    const seen: string[] = [];
    for (const key of ["Up", "Up", "Up", "Down", "Down"]) {
      await user.keyboard(`{Alt>}{Arrow${key}}{/Alt}`);
      seen.push(input.value);
    }
    expect(seen).toEqual(["12", "18", "18", "12", ""]);
  });

  it("hand on nothing when there is nothing to take away", () => {
    const onValueCommitted = vi.fn();
    render(<Matrix onValueCommitted={onValueCommitted} />);
    fireEvent.keyDown(at("Blue", "S"), { key: "ArrowDown", altKey: true });
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("are left to an input method", () => {
    render(<Matrix />);
    act(() => at("Blue", "S").focus());
    fireEvent.keyDown(at("Blue", "S"), { key: "Enter", isComposing: true });
    expect(at("Blue", "S")).toHaveFocus();
  });
});

describe("pasting", () => {
  it("fills a block from the present cell on, and tells what didn't fit", () => {
    const onValueChange = vi.fn();
    render(<Matrix defaultValue={{ "Sand-M": 4 }} onValueChange={onValueChange} />);
    paste(at("Red", "M"), "1\t2\t3\r\n\tx\r\n7\t8\r\n");
    expect(onValueChange.mock.calls).toEqual([
      [{ "Red-M": 1, "Red-L": 2 }, expect.objectContaining({ reason: "paste" })],
    ]);
    // An empty cell empties. The 3 is past the last column, the x is no number, the third row is none.
    expect(part("notice")).toEqual(["2 numbers pasted. 4 left out: no number, or no cell for it."]);
  });

  it("reads numbers by the language", () => {
    const { rerender } = render(<Matrix locale="de-DE" />);
    const german = "Blue, S, quantity, 2.000 in stock";
    paste(cell(german), "1.200\t3");
    expect(cell(german)).toHaveValue("1.200");
    expect(part("total")[0]).toMatch(/^1\.203/);
    rerender(<Matrix />);
    expect(at("Blue", "S")).toHaveValue("1,200");
  });

  it("leaves a single number to the browser", () => {
    render(<Matrix />);
    const event = createEvent.paste(at("Blue", "S"), {
      clipboardData: { getData: () => "12\r\n" },
    });
    fireEvent(at("Blue", "S"), event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("is done at once with a long row of empty lines", () => {
    render(<Matrix />);
    const began = performance.now();
    paste(at("Red", "S"), `1${"\n".repeat(100_000)}2`);
    expect(performance.now() - began).toBeLessThan(1000);
    expect(at("Red", "S")).toHaveValue("1");
  });

  it("can be changed or stopped by the page", () => {
    const onPasteCells = vi.fn((cells: readonly (readonly string[])[]) =>
      cells.slice(1).map((row) => row.slice(1)),
    );
    const { rerender } = render(<Matrix onPasteCells={onPasteCells} />);
    paste(at("Blue", "S"), "\tS\tM\nBlue\t5\t6\n");
    expect(at("Blue", "S")).toHaveValue("5");
    expect(at("Blue", "M")).toHaveValue("6");
    rerender(<Matrix onPasteCells={() => null} />);
    paste(at("Blue", "S"), "8\t9");
    expect(at("Blue", "S")).toHaveValue("5");
  });

  it("says which numbers are above the stock", () => {
    vi.useFakeTimers();
    render(<Matrix />);
    paste(at("Red", "S"), "1\t20");
    act(() => vi.advanceTimersByTime(600));
    expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent(
      "2 numbers pasted. Red, M: 20 asked for, 9 in stock.",
    );
  });

  it("raises to whole packs, and says how many", () => {
    render(<Matrix variants={variants.map((each) => ({ ...each, step: 6 }))} />);
    paste(cell("Blue, S, quantity, 2,000 in stock, packs of 6"), "5\t6");
    expect(part("notice")).toEqual(["2 numbers pasted. 1 changed to whole packs or the least."]);
    expect(part("total")).toEqual(["12€120.00"]);
  });
});

describe("in a form", () => {
  it("sends each variant with its number, and goes back on a reset", async () => {
    const { container } = render(
      <form>
        <Matrix name="lines" defaultValue={{ "Blue-S": 1200 }} />
        <button type="reset">Reset</button>
      </form>,
    );
    enter(at("Red", "S"), "2");
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).getAll("lines")).toEqual(["Blue-S:1200", "Red-S:2"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(at("Red", "S")).toHaveValue(""));
    expect(new FormData(form).getAll("lines")).toEqual(["Blue-S:1200"]);
  });

  it("takes the line about a rounded number away with a reset", async () => {
    render(
      <form>
        <Matrix variants={variants.map((each) => ({ ...each, step: 6 }))} />
        <button type="reset">Reset</button>
      </form>,
    );
    enter(cell("Blue, S, quantity, 2,000 in stock, packs of 6"), "13");
    expect(part("notice")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(part("notice")).toEqual([]));
  });

  it("isn't sent while a number is above the stock", () => {
    const { container } = render(
      <form>
        <Matrix name="lines" defaultValue={{ "Red-M": 10 }} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    enter(at("Red", "M"), "9");
    expect(form.checkValidity()).toBe(true);
  });

  it("can be required, takes its Field's label, and sends the focus to its first cell", async () => {
    render(
      <Form>
        <Field name="lines">
          <FieldLabel>How many of each</FieldLabel>
          <Matrix required />
          <FieldError match="valueMissing">Order at least one.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(screen.getByRole("table", { name: "How many of each" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Order at least one.")).toBeInTheDocument();
    expect(at("Blue", "S")).toHaveFocus();
  });

  it("has no inputs in a finished order, and none to use when it is disabled", () => {
    const { rerender } = render(<Matrix readOnly defaultValue={{ "Blue-S": 1200 }} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(part("quantity")[0]).toBe("1,200");
    expect(part("detail")).toEqual([]);
    rerender(<Matrix disabled />);
    for (const input of screen.getAllByRole("textbox")) expect(input).toBeDisabled();
  });
});

it("prices the sum by steps", () => {
  render(
    <Matrix
      tiers={[
        { upTo: 9, unitAmount: 12 },
        { upTo: null, unitAmount: 10 },
      ]}
      defaultValue={{ "Blue-S": 5, "Red-S": 5 }}
    />,
  );
  // One price holds for all of them, so the cells' own prices make no sum.
  expect(part("total")).toEqual(["10"]);
  expect(document.querySelector("[data-slot=price-tiers-total]")).toHaveTextContent(
    "Total for 10: €100.00",
  );
});

it("draws only the row that changes", () => {
  const labels = { cell: vi.fn(({ options }: { options: readonly string[] }) => options.join()) };
  render(<Matrix labels={labels} />);
  labels.cell.mockClear();
  type(cell("Red,S"), "4");
  expect(new Set(labels.cell.mock.calls.map(([{ options }]) => options[0]))).toEqual(
    new Set(["Red"]),
  );
});
