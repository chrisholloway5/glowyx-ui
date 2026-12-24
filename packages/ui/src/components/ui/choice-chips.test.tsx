import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ChoiceChip, ChoiceChips, type ChoiceChipsProps } from "./choice-chips.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const foods = ["Vegetarian", "Vegan", "Halal", "Kosher", "Nut free"];
const chips = (names = foods) =>
  names.map((name) => (
    <ChoiceChip key={name} value={name}>
      {name}
    </ChoiceChip>
  ));
const draw = (props: ChoiceChipsProps, names?: string[]) =>
  render(
    <ChoiceChips aria-label="Food" {...props}>
      {chips(names)}
    </ChoiceChips>,
  );
const radio = (name: string) => screen.getByRole("radio", { name });
const box = (name: string) => screen.getByRole("checkbox", { name });
const chosen = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=choice-chip][data-checked]")].map(
    (chip) => chip.dataset.value,
  );
const sent = () =>
  [...new FormData(document.querySelector("form") as HTMLFormElement)].map(([, value]) => value);

describe("ChoiceChips", () => {
  it("is a radio group for one choice, with one tab stop and the arrow keys", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ChoiceChips ref={ref} aria-label="Food" className="mt-4" onValueChange={onValueChange}>
        {chips()}
      </ChoiceChips>,
    );
    expect(ref.current).toHaveAttribute("role", "radiogroup");
    expect(ref.current).toHaveClass("mt-4");
    await userEvent.click(radio("Vegan"));
    await userEvent.click(radio("Vegan"));
    expect(chosen()).toEqual(["Vegan"]);
    await userEvent.keyboard("{ArrowRight}");
    expect(chosen()).toEqual(["Halal"]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["Vegan", "Halal"]);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it("is a group of checkboxes for several, each a tab stop", async () => {
    const onValueChange = vi.fn();
    const { container } = draw({ multiple: true, onValueChange });
    expect(screen.getByRole("group", { name: "Food" })).toBeInTheDocument();
    await userEvent.tab();
    await userEvent.keyboard(" ");
    await userEvent.tab();
    await userEvent.keyboard(" ");
    expect(chosen()).toEqual(["Vegetarian", "Vegan"]);
    await userEvent.keyboard(" ");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      ["Vegetarian"],
      ["Vegetarian", "Vegan"],
      ["Vegetarian"],
    ]);
    await expectNoA11yViolations(container);
  });

  it("lets one choice be taken off when it is clearable, by the keys too", async () => {
    const onValueChange = vi.fn();
    draw({ clearable: true, onValueChange });
    await userEvent.click(box("Vegan"));
    await userEvent.click(box("Halal"));
    expect(chosen()).toEqual(["Halal"]);
    await userEvent.keyboard(" ");
    expect(chosen()).toEqual([]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["Vegan", "Halal", null]);
  });

  it("reads the count with the name, and dims an empty chip without closing it", async () => {
    render(
      <ChoiceChips aria-label="Food" locale="en-US">
        <ChoiceChip value="a" count={1200} icon={<svg data-testid="icon" />}>
          Vegetarian
        </ChoiceChip>
        <ChoiceChip value="b" count={0}>
          Vegan
        </ChoiceChip>
      </ChoiceChips>,
    );
    expect(radio("Vegetarian, 1,200")).toBeInTheDocument();
    await userEvent.click(radio("Vegan, 0"));
    expect(chosen()).toEqual(["b"]);
  });

  it.each([
    ["one", {}, "radio"],
    ["one that can be taken off", { clearable: true }, "checkbox"],
    ["several", { multiple: true }, "checkbox"],
  ] as const)("is required and sends its values in a form: %s", async (_, props, role) => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="food">
          <FieldLabel>What do you eat?</FieldLabel>
          <ChoiceChips required {...props}>
            {chips()}
          </ChoiceChips>
          <FieldDescription>The cook asks.</FieldDescription>
          <FieldError match="valueMissing">Choose at least one.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const group = screen.getByLabelText("What do you eat?");
    expect(group).toHaveAttribute("data-slot", "choice-chips");
    expect(group).toHaveAccessibleDescription(/The cook asks\./);
    await userEvent.click(screen.getByRole("button"));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose at least one.")).toBeVisible();
    expect(screen.getByRole(role, { name: "Vegetarian" })).toHaveFocus();
    await userEvent.click(screen.getByRole(role, { name: "Vegan" }));
    await userEvent.click(screen.getByRole("button"));
    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({
      food: role === "radio" ? "Vegan" : ["Vegan"],
    });
    expect(sent()).toEqual(["Vegan"]);
  });

  it("goes back to its default when the form resets", async () => {
    render(
      <form>
        <ChoiceChips aria-label="Food" name="food" multiple defaultValue={["Vegan"]}>
          {chips()}
        </ChoiceChips>
      </form>,
    );
    await userEvent.click(box("Halal"));
    await userEvent.click(box("Vegan"));
    expect(sent()).toEqual(["Halal"]);
    await act(async () => document.querySelector("form")?.reset());
    expect(sent()).toEqual(["Vegan"]);
  });

  it("closes the other chips at the most that can be chosen, and says why", async () => {
    draw({ multiple: true, max: 2 });
    const group = screen.getByRole("group");
    expect(group).toHaveAccessibleDescription("Choose up to 2.");
    await userEvent.click(box("Vegan"));
    await userEvent.click(box("Halal"));
    expect(box("Kosher")).toHaveAttribute("aria-disabled", "true");
    expect(box("Halal")).not.toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveAccessibleDescription("That's all 2. Take one off to choose another.");
    await userEvent.click(box("Kosher"));
    expect(chosen()).toEqual(["Vegan", "Halal"]);
    await userEvent.click(box("Vegan"));
    expect(box("Kosher")).not.toHaveAttribute("aria-disabled", "true");
  });

  describe("with a button for the rest", () => {
    const names = Array.from({ length: 12 }, (_, i) => `Topic ${i + 1}`);

    it("shows the first, brings the rest, and moves the focus to the first of them", async () => {
      draw({ multiple: true, overflow: "more", limit: 5 }, names);
      expect(screen.getAllByRole("checkbox")).toHaveLength(5);
      const more = screen.getByRole("button", { name: "7 more" });
      expect(more).toHaveAttribute("aria-expanded", "false");
      await userEvent.click(more);
      expect(screen.getAllByRole("checkbox")).toHaveLength(12);
      expect(box("Topic 6")).toHaveFocus();
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("never hides a chosen chip, nor one that was chosen before", async () => {
      draw({ multiple: true, overflow: "more", limit: 5, defaultValue: ["Topic 11"] }, names);
      expect(box("Topic 11")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "6 more" })).toBeInTheDocument();
      await userEvent.click(box("Topic 11"));
      expect(box("Topic 11")).toHaveFocus();
    });

    it("needs no button for a single one", () => {
      draw({ overflow: "more", limit: 5 }, names.slice(0, 6));
      expect(screen.getAllByRole("radio")).toHaveLength(6);
    });
  });

  it("keeps what its owner says, and what was cancelled", async () => {
    const { unmount } = draw({ value: "Vegan" });
    await userEvent.click(radio("Halal"));
    expect(chosen()).toEqual(["Vegan"]);
    unmount();
    draw({ multiple: true, onValueChange: (_, details) => details.cancel() });
    await userEvent.click(box("Halal"));
    expect(chosen()).toEqual([]);
  });

  it.each(["readOnly", "disabled"] as const)("changes nothing while %s", async (state) => {
    const onValueChange = vi.fn();
    draw({ multiple: true, defaultValue: ["Vegan"], onValueChange, [state]: true });
    await userEvent.click(box("Halal"));
    await userEvent.click(box("Vegan"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(chosen()).toEqual(["Vegan"]);
  });

  it("draws on a server", () => {
    expect(
      renderToString(
        <ChoiceChips aria-label="Food" overflow="scroll" defaultValue="Vegan">
          {chips()}
        </ChoiceChips>,
      ),
    ).toContain("Vegan");
  });
});
