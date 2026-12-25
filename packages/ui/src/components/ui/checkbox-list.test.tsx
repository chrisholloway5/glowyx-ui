import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type RefAttributes, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  CheckboxList,
  CheckboxListAll,
  CheckboxListItem,
  CheckboxListNone,
  CheckboxListOther,
  type CheckboxListProps,
} from "./checkbox-list.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const toOptions = (names: string[]) => names.map((name) => ({ value: name, label: name }));
const cities = toOptions(["Oslo", "Bergen", "Malmö", "Lund", "Turku", "Espoo"]);
const draw = (props: CheckboxListProps & RefAttributes<HTMLDivElement>) =>
  render(<CheckboxList aria-label="City" options={cities} {...props} />);
const box = (name: string) => screen.getByRole("checkbox", { name });
const names = () =>
  screen
    .getAllByRole("checkbox")
    .map(
      (each) => document.getElementById(each.getAttribute("aria-labelledby") ?? "")?.textContent,
    );
const ticked = () =>
  [...document.querySelectorAll<HTMLElement>("[data-value]:has([data-checked])")].map(
    (row) => row.dataset.value,
  );
const sent = () =>
  [...new FormData(document.querySelector("form") as HTMLFormElement)].map((pair) =>
    pair.join("="),
  );

/** Holds the value itself, and never lets Lund in. */
function Owner() {
  const [value, setValue] = useState<string[]>(["Oslo"]);
  return (
    <CheckboxList
      aria-label="City"
      value={value}
      onValueChange={(next, details) => {
        if (next.includes("Lund")) details.cancel();
        else setValue(next);
      }}
    >
      <CheckboxListAll label="All cities" />
      <CheckboxListItem value="Oslo" label={<b>Oslo</b>} />
      <CheckboxListItem value="Bergen" label="Bergen" />
      <CheckboxListOther />
    </CheckboxList>
  );
}

describe("CheckboxList", () => {
  it("draws a named group from options, whose whole label can be pressed", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { container } = draw({
      ref,
      className: "mt-4",
      onValueChange,
      options: [
        { value: "a", label: "Oslo", description: "Open on Sundays" },
        { value: "b", label: "Bergen", disabled: true },
      ],
    });
    expect(screen.getByRole("group", { name: "City" })).toBe(ref.current);
    expect(ref.current).toHaveClass("mt-4");
    expect(box("Oslo")).toHaveAccessibleDescription("Open on Sundays");
    await userEvent.click(screen.getByText("Oslo"));
    await userEvent.click(screen.getByText("Bergen"));
    expect(ticked()).toEqual(["a"]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([["a"]]);
    await expectNoA11yViolations(container);
  });

  it("ticks all but the disabled, shows a dash for some, and says how many", async () => {
    const onValueChange = vi.fn();
    const { container } = draw({
      all: "All cities",
      options: [...cities.slice(0, 3), { value: "Lund", label: "Lund", disabled: true }],
      onValueChange,
    });
    const all = box("All cities");
    expect(all).toHaveAttribute("aria-checked", "false");
    expect(all.getAttribute("aria-controls")?.split(" ")).toEqual(
      ["Oslo", "Bergen", "Malmö", "Lund"].map((name) => box(name).id),
    );
    await userEvent.click(box("Oslo"));
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(all);
    expect(ticked()).toEqual(["Oslo", "Bergen", "Malmö"]);
    // One is not ticked, and All doesn't say otherwise.
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("3 of 4 ticked"));
    await expectNoA11yViolations(container);
    await userEvent.click(all);
    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
    expect(all).toHaveAttribute("aria-checked", "false");
  });

  it("lets All stand for what a search found, and keeps the rest", async () => {
    const onValueChange = vi.fn();
    draw({ all: "All cities", search: true, defaultValue: ["Lund"], onValueChange });
    const field = screen.getByRole("searchbox", { name: "Search the list" });
    await userEvent.type(field, "o");
    expect(names()).toEqual(["All 3 shown", "Oslo", "Malmö", "Espoo"]);
    await userEvent.click(box("All 3 shown"));
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["Lund", "Oslo", "Malmö", "Espoo"]);
    expect(box("All 3 shown")).toBeChecked();
    await userEvent.clear(field);
    await userEvent.type(field, "malmo");
    expect(names()).toEqual(["All 1 shown", "Malmö"]);
    await userEvent.type(field, "x");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("Nothing matches “malmox”.")).toBeVisible();
  });

  it("offers the search from twenty options on, and Enter in it doesn't send the form", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    const many = toOptions(Array.from({ length: 20 }, (_, index) => `Option ${index + 1}`));
    const { rerender } = render(
      <form onSubmit={onSubmit}>
        <CheckboxList aria-label="City" name="city" options={many} defaultValue={["Option 3"]} />
        <button type="submit">Send</button>
      </form>,
    );
    await userEvent.type(screen.getByRole("searchbox"), "20{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(names()).toEqual(["Option 20"]);
    // Ticked and out of sight, and still an answer.
    expect(sent()).toEqual(["city=Option 3"]);
    rerender(<CheckboxList aria-label="City" options={many.slice(1)} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("clears the others for none of these, and none of these for any other", async () => {
    const onValueChange = vi.fn();
    draw({ all: "All cities", onValueChange, children: <CheckboxListNone /> });
    await userEvent.click(box("Oslo"));
    await userEvent.click(box("Bergen"));
    await userEvent.click(box("None of these"));
    expect(ticked()).toEqual(["none"]);
    await userEvent.click(box("Lund"));
    expect(ticked()).toEqual(["Lund"]);
    await userEvent.click(box("None of these"));
    await userEvent.click(box("All cities"));
    expect(ticked()).toEqual(cities.map(({ value }) => value));
    expect(onValueChange.mock.calls.slice(2, 4).map(([value]) => value)).toEqual([
      ["none"],
      ["Lund"],
    ]);
  });

  it("opens a field for other, keeps its text, and sends it only while ticked", async () => {
    const onTextChange = vi.fn();
    render(
      <form>
        <CheckboxList aria-label="City" name="city" options={cities}>
          <CheckboxListOther inputName="which" onTextChange={onTextChange} />
        </CheckboxList>
      </form>,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(box("Other"));
    const field = screen.getByRole("textbox", { name: "Please say which" });
    expect(field).toHaveFocus();
    await userEvent.keyboard("Rome");
    expect(onTextChange).toHaveBeenLastCalledWith("Rome");
    expect(sent()).toEqual(["city=other", "which=Rome"]);
    await userEvent.click(box("Other"));
    expect(sent()).toEqual([]);
    await userEvent.click(box("Other"));
    expect(sent()).toEqual(["city=other", "which=Rome"]);
    await act(async () => document.querySelector("form")?.reset());
    await userEvent.click(box("Other"));
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("leaves the focus alone when the page ticks other", () => {
    draw({ defaultValue: ["other"], children: <CheckboxListOther defaultText="Rome" /> });
    expect(screen.getByRole("textbox")).toHaveValue("Rome");
    expect(document.body).toHaveFocus();
  });

  it("closes the others at the most, and says the limit from the start", async () => {
    draw({
      max: 2,
      children: (
        <>
          <CheckboxListOther />
          <CheckboxListNone />
        </>
      ),
    });
    const group = screen.getByRole("group");
    expect(group).toHaveAccessibleDescription("Choose up to 2.");
    await userEvent.click(box("Oslo"));
    await userEvent.click(box("Lund"));
    expect(group).toHaveAccessibleDescription("That's all 2. Take one off to choose another.");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("That's all 2."));
    for (const name of ["Bergen", "Other"])
      expect(box(name)).toHaveAttribute("aria-disabled", "true");
    for (const name of ["Oslo", "None of these"])
      expect(box(name)).not.toHaveAttribute("aria-disabled");
    await userEvent.click(box("None of these"));
    expect(ticked()).toEqual(["none"]);
    expect(box("Bergen")).not.toHaveAttribute("aria-disabled");
  });

  it("checks the fewest when the form is sent, and takes none of these for an answer", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="city">
          <FieldLabel>Where have you been?</FieldLabel>
          <CheckboxList min={2} options={[{ value: "x", label: "X", disabled: true }, ...cities]}>
            <CheckboxListOther inputName="which" inputRequired />
            <CheckboxListNone />
          </CheckboxList>
          <FieldDescription>On holiday.</FieldDescription>
          <FieldError />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const send = () => userEvent.click(screen.getByRole("button", { name: "Send" }));
    const group = screen.getByRole("group", { name: "Where have you been?" });
    expect(group).toHaveAccessibleDescription(/On holiday\./);
    expect(box("Oslo")).not.toHaveAccessibleDescription();
    await userEvent.click(box("Bergen"));
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(box("Oslo")).toHaveFocus();
    const error = () => document.querySelector("[data-slot=field-error]");
    expect(error()).toHaveTextContent("Choose at least 2.");
    await userEvent.click(box("Other"));
    await waitFor(() => expect(error()).toBeNull());
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole("textbox"), "Rome");
    await send();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ city: ["Bergen", "other"], which: "Rome" });
    await userEvent.click(box("None of these"));
    await send();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ city: ["none"] });
  });

  it("is required until one is ticked", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="city">
          <CheckboxList aria-label="City" required options={cities} />
          <FieldError match="valueMissing">Choose at least one.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Choose at least one.")).toBeVisible();
    await userEvent.click(box("Lund"));
    await userEvent.click(screen.getByRole("button"));
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ city: ["Lund"] });
  });

  it.each([
    ["required", { required: true }],
    ["min", { min: 2 }],
  ] as const)(
    "isn't sent without an answer behind a search that finds nothing: %s",
    async (_, props) => {
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Field name="city">
            <CheckboxList aria-label="City" search options={cities} {...props} />
          </Field>
          <button type="submit">Send</button>
        </Form>,
      );
      await userEvent.type(screen.getByRole("searchbox"), "xyz");
      expect(screen.queryByRole("checkbox")).toBeNull();
      await userEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      // The options are back, and the first has the focus.
      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(box("Oslo")).toHaveFocus();
    },
  );

  it("leaves a search alone when the form can be sent", async () => {
    render(
      <Form>
        <CheckboxList aria-label="City" required search options={cities} defaultValue={["Lund"]} />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.type(screen.getByRole("searchbox"), "xyz");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByRole("searchbox")).toHaveValue("xyz");
  });

  it("lets All take the place of none of these, up to a limit that it just reaches", async () => {
    draw({ all: "All cities", max: 6, defaultValue: ["none"], children: <CheckboxListNone /> });
    await userEvent.click(box("All cities"));
    expect(ticked()).toEqual(cities.map(({ value }) => value));
  });

  it("gives the values of All in the order of the options, also after they have changed", async () => {
    const onValueChange = vi.fn();
    const list = (options: typeof cities) => (
      <CheckboxList aria-label="City" all="All" options={options} onValueChange={onValueChange} />
    );
    const { rerender } = render(list(cities.slice(1, 3)));
    rerender(list(cities.slice(0, 3)));
    await userEvent.click(box("All"));
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["Oslo", "Bergen", "Malmö"]);
  });

  it("shows the first and the ticked, and moves the focus to what the button brings", async () => {
    draw({ limit: 2, defaultValue: ["Turku"] });
    expect(names()).toEqual(["Oslo", "Bergen", "Turku"]);
    await userEvent.click(box("Turku"));
    expect(names()).toEqual(["Oslo", "Bergen", "Turku"]);
    await userEvent.click(screen.getByRole("button", { name: "Show 3 more" }));
    expect(names()).toHaveLength(6);
    expect(box("Malmö")).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a last one instead of a button for it, and says when there is nothing", () => {
    const { rerender } = draw({ limit: 5 });
    expect(names()).toHaveLength(6);
    rerender(<CheckboxList aria-label="City" options={[]} all="All" />);
    expect(screen.getByText("There is nothing to choose from.")).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("takes parts of your own, and a value of yours", async () => {
    render(<Owner />);
    expect(box("All cities")).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(box("All cities"));
    expect(ticked()).toEqual(["Oslo", "Bergen"]);
    expect(box("All cities")).toBeChecked();
  });

  it("goes back to its default when the form resets", async () => {
    render(
      <form>
        <CheckboxList aria-label="City" name="city" options={cities} defaultValue={["Lund"]} />
      </form>,
    );
    await userEvent.click(box("Lund"));
    await userEvent.click(box("Oslo"));
    expect(sent()).toEqual(["city=Oslo"]);
    await act(async () => document.querySelector("form")?.reset());
    expect(sent()).toEqual(["city=Lund"]);
  });

  it("can be read-only or disabled", async () => {
    const { rerender } = draw({ readOnly: true, all: "All cities", defaultValue: ["Oslo"] });
    await userEvent.click(box("Bergen"));
    await userEvent.click(box("All cities"));
    expect(ticked()).toEqual(["Oslo"]);
    rerender(
      <Field disabled>
        <CheckboxList aria-label="City" options={cities} defaultValue={["other"]}>
          <CheckboxListOther />
        </CheckboxList>
      </Field>,
    );
    expect(screen.getByRole("textbox")).toBeDisabled();
    await userEvent.click(box("Bergen"));
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("renders on a server", () => {
    const html = renderToString(
      <CheckboxList aria-label="City" options={cities} all="All" defaultValue={["Oslo"]} />,
    );
    expect(html).toContain("Malmö");
    expect(html).toContain('aria-checked="mixed"');
  });
});
