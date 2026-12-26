import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { ErrorSummary } from "./error-summary.js";
import { Fieldset, FieldsetLegend } from "./field.js";
import { Form } from "./form.js";
import { QuestionMatrix } from "./question-matrix.js";

const rows = [
  { value: "price", label: "The price is fair" },
  { value: "staff", label: "The staff were kind", description: "Those you met" },
  { value: "wait", label: "The wait was short" },
];
const columns = [
  { value: "no", label: "Disagree" },
  { value: "so", label: "Neither" },
  { value: "yes", label: "Agree" },
];
const times = [
  { value: "from", label: "From" },
  { value: "to", label: "To" },
];

const row = (name: string) => within(screen.getByRole("radiogroup", { name }));
const group = (name: string) => within(screen.getByRole("group", { name }));
const spoken = (text: string) =>
  waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(text));
const sent = () =>
  [...new FormData(document.querySelector("form") as HTMLFormElement)].map((pair) =>
    pair.join("="),
  );
const submit = () => userEvent.click(screen.getByRole("button", { name: "Send" }));
const order = () =>
  Array.from(document.querySelectorAll("[data-slot=field-label]"), (each) => each.textContent);

/** Keeps the answers itself, and never takes "Agree" for the price. */
function Owner() {
  const [value, setValue] = useState<Record<string, string>>({ wait: "so" });
  return (
    <QuestionMatrix
      rows={rows}
      columns={columns}
      value={value}
      onValueChange={(next, details) => {
        if (details.row === "price" && details.column === "yes") details.cancel();
        else setValue(next);
      }}
    />
  );
}

/** Its server knows nothing of the price. */
function Server() {
  const [errors, setErrors] = useState({});
  return (
    <Form
      errors={errors}
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        setErrors({ price: "Ask us again tomorrow" });
      }}
    >
      <QuestionMatrix rows={rows} columns={columns} />
      <Button type="submit">Send</Button>
    </Form>
  );
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("QuestionMatrix", () => {
  it("is a named radio group for each statement and no table", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <QuestionMatrix
        ref={ref}
        aria-label="Your visit"
        className="mt-4"
        rows={rows}
        columns={columns}
        defaultValue={{ price: "yes" }}
      />,
    );
    expect(ref.current).toHaveClass("mt-4");
    expect(screen.getByRole("group", { name: "Your visit" })).toBe(ref.current);
    expect(screen.getAllByRole("radiogroup")).toHaveLength(3);
    expect(
      screen.getByRole("radiogroup", { name: "The staff were kind" }),
    ).toHaveAccessibleDescription("Those you met");
    expect(row("The price is fair").getAllByRole("radio")).toHaveLength(3);
    expect(row("The price is fair").getByRole("radio", { name: "Agree" })).toBeChecked();
    for (const role of ["table", "row", "cell", "columnheader", "grid"]) {
      expect(screen.queryByRole(role)).toBeNull();
    }
    await expectNoA11yViolations(container);
  });

  it("has the same names in both layouts, and keeps the answers and the focus between them", async () => {
    const draw = (layout: "table" | "cards") => (
      <QuestionMatrix rows={rows} columns={columns} layout={layout} />
    );
    const { rerender } = render(draw("table"));
    const names = () =>
      screen.getAllByRole("radio").map((radio) => radio.getAttribute("aria-labelledby"));
    const before = names();
    const agree = row("The wait was short").getByRole("radio", { name: "Agree" });
    await userEvent.click(agree);
    rerender(draw("cards"));
    expect(names()).toEqual(before);
    expect(row("The wait was short").getByRole("radio", { name: "Agree" })).toBe(agree);
    expect(agree).toBeChecked();
    expect(agree).toHaveFocus();
  });

  it("chooses with a press anywhere in the cell, and moves within a row with the arrows", async () => {
    const onValueChange = vi.fn();
    render(<QuestionMatrix rows={rows} columns={columns} onValueChange={onValueChange} />);
    const radio = row("The price is fair").getByRole("radio", { name: "Disagree" });
    await userEvent.click(radio.closest("[data-slot=question-matrix-cell]") as Element);
    expect(onValueChange).toHaveBeenLastCalledWith(
      { price: "no" },
      expect.objectContaining({ row: "price", column: "no" }),
    );
    radio.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith({ price: "so" }, expect.anything());
    await userEvent.tab();
    expect(row("The staff were kind").getByRole("radio", { name: "Disagree" })).toHaveFocus();
  });

  it("follows its owner, who can refuse an answer", async () => {
    render(<Owner />);
    expect(row("The wait was short").getByRole("radio", { name: "Neither" })).toBeChecked();
    await userEvent.click(row("The price is fair").getByRole("radio", { name: "Agree" }));
    expect(row("The price is fair").getByRole("radio", { name: "Agree" })).not.toBeChecked();
    await userEvent.click(row("The price is fair").getByRole("radio", { name: "Neither" }));
    expect(row("The price is fair").getByRole("radio", { name: "Neither" })).toBeChecked();
  });

  it("sends one value for each row, and goes back with its form", async () => {
    render(
      <form>
        <QuestionMatrix
          rows={rows}
          columns={columns}
          name="visit"
          defaultValue={{ price: "yes" }}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(row("The price is fair").getByRole("radio", { name: "Disagree" }));
    await userEvent.click(row("The wait was short").getByRole("radio", { name: "Agree" }));
    expect(sent()).toEqual(["visit.price=no", "visit.wait=yes"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(sent()).toEqual(["visit.price=yes"]));
    expect(row("The wait was short").getByRole("radio", { name: "Agree" })).not.toBeChecked();
  });

  it("takes a function for the names", () => {
    render(
      <form>
        <QuestionMatrix
          rows={rows}
          columns={columns}
          name={(each) => `q[${each}]`}
          defaultValue={{ staff: "so" }}
        />
      </form>,
    );
    expect(sent()).toEqual(["q[staff]=so"]);
  });

  it("marks the rows that aren't answered, says how many, and focuses the first", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const { container } = render(
      <Form onSubmit={onSubmit}>
        <ErrorSummary focus="none" />
        <Fieldset>
          <FieldsetLegend>Your visit</FieldsetLegend>
          <QuestionMatrix rows={rows} columns={columns} required defaultValue={{ price: "no" }} />
        </Fieldset>
        <Button type="submit">Send</Button>
      </Form>,
    );
    expect(screen.queryByText(/an answer/)).toBeNull();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    const staff = screen.getByRole("radiogroup", { name: "The staff were kind" });
    expect(within(staff).getByRole("radio", { name: "Disagree" })).toHaveFocus();
    expect(staff).toHaveAttribute("aria-invalid", "true");
    expect(staff).toHaveAccessibleDescription(/This needs an answer/);
    expect(screen.getByRole("radiogroup", { name: "The price is fair" })).not.toHaveAttribute(
      "aria-invalid",
    );
    const count = () => container.querySelector("[data-slot=question-matrix-summary]");
    expect(count()).toHaveTextContent("2 of 3 still need an answer");
    await spoken("2 of 3 still need an answer");
    await screen.findByRole("link", { name: /The staff were kind: This needs an answer/ });
    await expectNoA11yViolations(container);

    await userEvent.click(row("The staff were kind").getByRole("radio", { name: "Agree" }));
    await waitFor(() => expect(count()).toHaveTextContent("1 of 3 still needs an answer"));
    await userEvent.click(row("The wait was short").getByRole("radio", { name: "Agree" }));
    await waitFor(() => expect(count()).toBeNull());
    await submit();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("asks only for the rows that are required", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <QuestionMatrix rows={rows} columns={columns} required={["wait"]} />
        <Button type="submit">Send</Button>
      </Form>,
    );
    await submit();
    expect(screen.getByText("1 of 3 still needs an answer", { selector: "p" })).toBeInTheDocument();
    await userEvent.click(row("The wait was short").getByRole("radio", { name: "Agree" }));
    await submit();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("shows errors of its own and those of the form", async () => {
    const { unmount } = render(
      <QuestionMatrix rows={rows} columns={columns} errors={{ staff: "Please say why" }} />,
    );
    const staff = screen.getByRole("radiogroup", { name: "The staff were kind" });
    expect(staff).toHaveAccessibleDescription(/Please say why/);
    expect(staff).toHaveAttribute("aria-invalid", "true");
    unmount();
    render(<Server />);
    await submit();
    await waitFor(() =>
      expect(
        screen.getByRole("radiogroup", { name: "The price is fair" }),
      ).toHaveAccessibleDescription("Ask us again tomorrow"),
    );
  });

  it("takes no error for one, where a condition gave false or an empty text", () => {
    render(
      <QuestionMatrix
        rows={rows}
        columns={columns}
        errors={{ price: false, staff: "", wait: null }}
      />,
    );
    for (const each of screen.getAllByRole("radiogroup")) {
      expect(each).not.toHaveAttribute("aria-invalid", "true");
    }
  });

  it("names everything where the values have spaces in them", () => {
    const spaced = [{ value: "a b", label: "The price is fair" }];
    const scale = [
      { value: "strongly agree", label: "Strongly agree" },
      { value: "agree", label: "Agree" },
    ];
    const { unmount } = render(<QuestionMatrix rows={spaced} columns={scale} />);
    row("The price is fair").getByRole("radio", { name: "Strongly agree" });
    unmount();
    render(<QuestionMatrix type="text" rows={spaced} columns={scale} />);
    group("The price is fair").getByRole("textbox", { name: "Agree, The price is fair" });
  });

  it("forgets what was missing when its form starts again", async () => {
    const { container } = render(
      <Form>
        <QuestionMatrix rows={rows} columns={columns} required />
        <Button type="submit">Send</Button>
        <button type="reset">Reset</button>
      </Form>,
    );
    await submit();
    const count = () => container.querySelector("[data-slot=question-matrix-summary]");
    expect(count()).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(count()).toBeNull());
    expect(screen.queryByText("This needs an answer")).toBeNull();
  });

  it("takes several answers for each row", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Form>
        <QuestionMatrix
          type="checkbox"
          rows={rows}
          columns={columns}
          required={["price"]}
          notApplicable={{ label: "Can't say" }}
          onValueChange={onValueChange}
        />
        <Button type="submit">Send</Button>
      </Form>,
    );
    await submit();
    const price = group("The price is fair");
    const box = (name: string) => price.getByRole("checkbox", { name });
    expect(box("Disagree")).toHaveFocus();
    expect(screen.getByRole("group", { name: "The price is fair" })).toHaveAccessibleDescription(
      "This needs an answer",
    );
    await userEvent.click(box("Agree"));
    await userEvent.click(box("Neither"));
    expect(sent()).toEqual(["price=yes", "price=so"]);
    // Whom it doesn't concern has no other answer, and the other way round.
    await userEvent.click(box("Can't say"));
    expect(onValueChange).toHaveBeenLastCalledWith(
      { price: ["not-applicable"] },
      expect.anything(),
    );
    await userEvent.click(box("Agree"));
    expect(onValueChange).toHaveBeenLastCalledWith({ price: ["yes"] }, expect.anything());
    await userEvent.click(box("Agree"));
    expect(onValueChange).toHaveBeenLastCalledWith({}, expect.anything());
    await expectNoA11yViolations(container);
  });

  it("answers from a list", async () => {
    render(
      <Form>
        <QuestionMatrix type="select" rows={rows} columns={columns} required />
        <Button type="submit">Send</Button>
      </Form>,
    );
    await submit();
    const price = screen.getByRole("combobox", { name: "The price is fair" });
    expect(price).toHaveFocus();
    expect(price).toHaveAccessibleDescription("This needs an answer");
    await userEvent.selectOptions(price, "Agree");
    expect(sent()).toContain("price=yes");
    expect(screen.getByText("2 of 3 still need an answer", { selector: "p" })).toBeInTheDocument();
  });

  it("holds an object for each row with fields", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Form>
        <QuestionMatrix
          type="number"
          rows={rows.slice(0, 2)}
          columns={times}
          required
          onValueChange={onValueChange}
        />
        <Button type="submit">Send</Button>
      </Form>,
    );
    await submit();
    const price = group("The price is fair");
    const from = price.getByRole("textbox", { name: "From, The price is fair" });
    expect(from).toHaveFocus();
    expect(from).toHaveAccessibleDescription("This needs an answer");
    expect(screen.getByText("2 of 2 still need an answer", { selector: "p" })).toBeInTheDocument();
    await userEvent.type(from, "8");
    expect(onValueChange).toHaveBeenLastCalledWith(
      { price: { from: 8 } },
      expect.objectContaining({ row: "price", column: "from" }),
    );
    // A row is answered when all its fields are.
    expect(screen.getByText("2 of 2 still need an answer", { selector: "p" })).toBeInTheDocument();
    await userEvent.type(price.getByRole("textbox", { name: "To, The price is fair" }), "17");
    await waitFor(() =>
      expect(
        screen.getByText("1 of 2 still needs an answer", { selector: "p" }),
      ).toBeInTheDocument(),
    );
    expect(sent()).toContain("price.to=17");
    await userEvent.clear(from);
    expect(onValueChange).toHaveBeenLastCalledWith({ price: { to: 17 } }, expect.anything());
    await expectNoA11yViolations(container);
  });

  it("takes text", async () => {
    render(
      <form>
        <QuestionMatrix
          type="text"
          rows={rows.slice(0, 1)}
          columns={times}
          defaultValue={{ price: { to: "noon" } }}
        />
      </form>,
    );
    await userEvent.type(screen.getByRole("textbox", { name: "From, The price is fair" }), "ten");
    expect(sent()).toEqual(["price.from=ten", "price.to=noon"]);
  });

  it("gives an answer to one row alone with uniqueColumns", async () => {
    const onValueChange = vi.fn();
    render(
      <QuestionMatrix
        rows={rows}
        columns={columns}
        uniqueColumns
        notApplicable={{ label: "None", value: "none" }}
        defaultValue={{ price: "yes", staff: "none" }}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(row("The wait was short").getByRole("radio", { name: "Agree" }));
    expect(onValueChange).toHaveBeenLastCalledWith(
      { wait: "yes", staff: "none" },
      expect.anything(),
    );
    expect(row("The price is fair").getByRole("radio", { name: "Agree" })).not.toBeChecked();
    await spoken("Agree was taken from The price is fair");
    await userEvent.click(row("The price is fair").getByRole("radio", { name: "None" }));
    expect(row("The staff were kind").getByRole("radio", { name: "None" })).toBeChecked();
  });

  it("mixes the rows by the seed, the same on the server and in the browser", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const many = Array.from({ length: 12 }, (_, i) => ({ value: `r${i}`, label: `Row ${i}` }));
    const matrix = (seed: string) => (
      <QuestionMatrix rows={many} columns={columns} shuffle={seed} />
    );
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(matrix("anna"));
    const anna = order();
    const root = await act(async () => hydrateRoot(host, matrix("anna")));
    expect(order()).toEqual(anna);
    expect(error).not.toHaveBeenCalled();
    expect([...anna].sort()).toEqual(many.map(({ label }) => label).sort());
    expect(anna).not.toEqual(many.map(({ label }) => label));
    await act(async () => root.render(matrix("ben")));
    expect(order()).not.toEqual(anna);
    await act(async () => root.unmount());
    error.mockRestore();
  });

  it("shows the head again after some rows, but not one that stays", () => {
    const heads = (container: HTMLElement) =>
      container.querySelectorAll("[data-slot=question-matrix-head]").length;
    const { container, rerender } = render(
      <QuestionMatrix rows={rows} columns={columns} repeatHeader={2} />,
    );
    expect(heads(container)).toBe(2);
    rerender(<QuestionMatrix rows={rows} columns={columns} repeatHeader={2} stickyHeader />);
    expect(heads(container)).toBe(1);
    rerender(<QuestionMatrix rows={rows} columns={columns} layout="cards" />);
    expect(heads(container)).toBe(0);
  });

  it("holds still while it is disabled or read-only, and only disabled sends nothing", async () => {
    const onValueChange = vi.fn();
    const draw = (props: { disabled?: boolean; readOnly?: boolean }) => (
      <form>
        <QuestionMatrix
          rows={rows}
          columns={columns}
          required
          defaultValue={{ price: "yes" }}
          onValueChange={onValueChange}
          {...props}
        />
      </form>
    );
    const { rerender } = render(draw({ readOnly: true }));
    const price = () => row("The price is fair").getByRole("radio", { name: "Disagree" });
    await userEvent.click(price());
    expect(sent()).toEqual(["price=yes"]);
    expect(document.querySelector("form")?.checkValidity()).toBe(true);
    rerender(draw({ disabled: true }));
    await userEvent.click(price());
    expect(sent()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
