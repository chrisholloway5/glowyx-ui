import { Form } from "@base-ui/react/form";
import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "./field.js";
import { Label } from "./label.js";
import { RadioGroup, RadioGroupItem, type RadioGroupProps } from "./radio-group.js";

function Owned() {
  const [plan, setPlan] = useState("pro");
  return (
    <RadioGroup aria-label="Plan" name="plan" value={plan} onValueChange={setPlan}>
      <RadioGroupItem aria-label="Starter" value="starter" />
      <RadioGroupItem aria-label="Pro" value="pro" />
    </RadioGroup>
  );
}

/** A part of the page with a state of its own, inside a group. */
function More() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Show more
      </button>
      {open && <RadioGroupItem aria-label="Team" value="team" />}
    </>
  );
}

describe("RadioGroup", () => {
  it("checks one option at a time", async () => {
    render(
      <RadioGroup aria-label="Plan">
        <Label>
          <RadioGroupItem value="a" /> A
        </Label>
        <Label>
          <RadioGroupItem value="b" /> B
        </Label>
      </RadioGroup>,
    );
    await userEvent.click(screen.getByText("A"));
    expect(screen.getByRole("radio", { name: "A" })).toBeChecked();
    await userEvent.click(screen.getByText("B"));
    expect(screen.getByRole("radio", { name: "B" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "A" })).not.toBeChecked();
  });

  it("moves to and checks the next option with the arrow keys", async () => {
    render(
      <RadioGroup aria-label="Plan" defaultValue="a">
        <Label>
          <RadioGroupItem value="a" /> A
        </Label>
        <Label>
          <RadioGroupItem value="b" /> B
        </Label>
      </RadioGroup>,
    );
    screen.getByRole("radio", { name: "A" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    const b = screen.getByRole("radio", { name: "B" });
    expect(b).toHaveFocus();
    expect(b).toBeChecked();
  });

  it("is controlled through value and onValueChange", async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" value="a" onValueChange={onValueChange}>
        <Label>
          <RadioGroupItem value="a" /> A
        </Label>
        <Label>
          <RadioGroupItem value="b" /> B
        </Label>
      </RadioGroup>,
    );
    await userEvent.click(screen.getByText("B"));
    expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
    expect(screen.getByRole("radio", { name: "A" })).toBeChecked();
  });

  it("merges className last and forwards ref", () => {
    const groupRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLElement>();
    render(
      <RadioGroup ref={groupRef} aria-label="Plan" className="gap-8">
        <RadioGroupItem ref={itemRef} aria-label="A" value="a" className="border-red-500" />
      </RadioGroup>,
    );
    const group = screen.getByRole("radiogroup", { name: "Plan" });
    expect(groupRef.current).toBe(group);
    expect(group).toHaveClass(holdHiddenInputs, "gap-8");
    expect(group.className).not.toMatch(/(^|\s)gap-3(\s|$)/);
    const radio = screen.getByRole("radio", { name: "A" });
    expect(itemRef.current).toBe(radio);
    expect(radio.className).toContain("border-red-500");
    expect(radio.className).not.toMatch(/(^|\s)border-input(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(
      <RadioGroup aria-label="Plan" defaultValue="a" data-testid="group">
        <RadioGroupItem aria-label="A" value="a" />
      </RadioGroup>,
    );
    expect(screen.getByTestId("group")).toHaveAttribute("data-slot", "radio-group");
    const radio = screen.getByRole("radio", { name: "A" });
    expect(radio).toHaveAttribute("data-slot", "radio-group-item");
    expect(
      radio.querySelector("[data-slot=radio-group-indicator] > [data-slot=radio-group-dot]"),
    ).not.toBeNull();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <RadioGroup aria-label="Plan" defaultValue="a">
          <Label>
            <RadioGroupItem value="a" /> A
          </Label>
        </RadioGroup>,
      ),
    ).not.toThrow();
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <RadioGroup aria-label="Plan" name="plan" defaultValue="pro">
          <RadioGroupItem aria-label="Starter" value="starter" />
          <RadioGroupItem aria-label="Pro" value="pro" />
        </RadioGroup>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("plan")).toBe("pro");
  });

  it("starts again from its default when its form resets, and submits what it shows", async () => {
    const { container } = render(
      <form>
        <RadioGroup aria-label="Plan" name="plan" defaultValue="pro">
          <RadioGroupItem aria-label="Starter" value="starter" />
          <RadioGroupItem aria-label="Pro" value="pro" />
        </RadioGroup>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(screen.getByRole("radio", { name: "Starter" }));
    expect(new FormData(form).get("plan")).toBe("starter");
    await act(async () => form.reset());
    expect(screen.getByRole("radio", { name: "Pro" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Starter" })).not.toBeChecked();
    expect(new FormData(form).get("plan")).toBe("pro");
    expect(screen.getByRole("radio", { name: "Starter" })).toHaveFocus();
  });

  it("stays as its owner has it when its form resets, and submits that", async () => {
    const { container } = render(
      <form>
        <Owned />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(screen.getByRole("radio", { name: "Starter" }));
    await act(async () => form.reset());
    expect(screen.getByRole("radio", { name: "Starter" })).toBeChecked();
    expect(new FormData(form).get("plan")).toBe("starter");
  });

  it("keeps the state of what is in it when its form resets, and moves on from the option that is back", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <RadioGroup aria-label="Plan" name="plan" onValueChange={onValueChange}>
          <RadioGroupItem aria-label="Starter" value="starter" />
          <RadioGroupItem aria-label="Pro" value="pro" />
          <More />
        </RadioGroup>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const radio = (name: string) => screen.getByRole("radio", { name });
    await userEvent.click(screen.getByRole("button", { name: "Show more" }));
    await userEvent.click(radio("Team"));
    expect(new FormData(form).get("plan")).toBe("team");
    await act(async () => form.reset());
    for (const name of ["Starter", "Pro", "Team"]) expect(radio(name)).not.toBeChecked();
    expect(new FormData(form).get("plan")).toBeNull();
    // Nobody chose anything, so nobody is told.
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(radio("Team")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Starter")).toHaveFocus();
    expect(new FormData(form).get("plan")).toBe("starter");
  });

  it("shows no error when its form resets after a save, and is still required in the next one", async () => {
    const { container } = render(
      <Form>
        <Field name="plan">
          <RadioGroup aria-label="Plan" required>
            <RadioGroupItem aria-label="Pro" value="pro" />
          </RadioGroup>
          <FieldError>Choose a plan.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    form.addEventListener("submit", (event) => event.preventDefault());
    const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.click(screen.getByRole("radio"));
    await save();
    await act(async () => form.reset());
    expect(screen.getByRole("radio")).not.toBeChecked();
    expect(screen.queryByText("Choose a plan.")).not.toBeInTheDocument();
    expect(screen.getByRole("radiogroup")).toBeRequired();
    await save();
    expect(screen.getByText("Choose a plan.")).toBeInTheDocument();
  });

  it("stays as it is when onValueChange cancels the change", async () => {
    render(
      <RadioGroup aria-label="Plan" onValueChange={(_, details) => details.cancel()}>
        <RadioGroupItem aria-label="Pro" value="pro" />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByRole("radio"));
    expect(screen.getByRole("radio")).not.toBeChecked();
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <Fieldset render={<RadioGroup defaultValue="ssd" />}>
          <FieldsetLegend>Storage</FieldsetLegend>
          <FieldItem>
            <FieldLabel>
              <RadioGroupItem value="ssd" /> SSD
            </FieldLabel>
            <FieldDescription>Faster</FieldDescription>
          </FieldItem>
          <FieldItem>
            <FieldLabel>
              <RadioGroupItem value="hdd" /> HDD
            </FieldLabel>
          </FieldItem>
        </Fieldset>
      </Field>,
    );
    expect(screen.getByRole("radiogroup", { name: "Storage" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "SSD" })).toHaveAccessibleDescription("Faster");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <RadioGroup aria-label="Checked" defaultValue="a">
          <RadioGroupItem aria-label="A" value="a" />
          <RadioGroupItem aria-label="B" value="b" />
        </RadioGroup>
        <RadioGroup aria-label="With a disabled option">
          <RadioGroupItem aria-label="C" value="c" />
          <RadioGroupItem aria-label="D" value="d" disabled />
        </RadioGroup>
        <Field invalid>
          <Fieldset render={<RadioGroup defaultValue="ssd" />}>
            <FieldsetLegend>Storage</FieldsetLegend>
            <FieldItem>
              <FieldLabel>
                <RadioGroupItem value="ssd" /> SSD
              </FieldLabel>
            </FieldItem>
            <FieldItem>
              <FieldLabel>
                <RadioGroupItem value="hdd" /> HDD
              </FieldLabel>
            </FieldItem>
          </Fieldset>
          <FieldError match>Choose a storage type.</FieldError>
        </Field>
      </>,
    );
    await expectNoA11yViolations(container);
  });

  it("hands the type of its value back", () => {
    type Plan = "starter" | "pro";
    const plan = "pro" as Plan;
    const setPlan = (_: Plan) => {};
    const ref = createRef<HTMLDivElement>();
    render(
      <>
        <RadioGroup ref={ref} value={plan} onValueChange={setPlan} />
        <RadioGroup value={plan} onValueChange={(v) => expectTypeOf(v).toEqualTypeOf<Plan>()} />
        <RadioGroup
          defaultValue={2}
          onValueChange={(v) => expectTypeOf(v).toEqualTypeOf<number>()}
        />
        <RadioGroup onValueChange={(v) => expectTypeOf(v).toEqualTypeOf<unknown>()} />
        {/* @ts-expect-error A number can't be a plan */}
        <RadioGroup<Plan> value={2} />
      </>,
    );
    expect(ref.current).toHaveAttribute("role", "radiogroup");
    expectTypeOf<RadioGroupProps["value"]>().toEqualTypeOf<unknown>();
    expectTypeOf<RadioGroupProps<Plan>["value"]>().toEqualTypeOf<Plan | undefined>();
  });

  it("takes the focus from code through inputRef, before and after its form resets", async () => {
    const inputRef = createRef<HTMLInputElement>();
    const { container } = render(
      <form>
        <RadioGroup aria-label="Plan" inputRef={inputRef} defaultValue="pro">
          <RadioGroupItem aria-label="Starter" value="starter" />
          <RadioGroupItem aria-label="Pro" value="pro" />
        </RadioGroup>
      </form>,
    );
    const focusFromCode = () =>
      act(() => {
        (document.activeElement as HTMLElement).blur();
        inputRef.current?.focus();
      });
    focusFromCode();
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveFocus();
    await userEvent.click(screen.getByRole("radio", { name: "Starter" }));
    focusFromCode();
    expect(screen.getByRole("radio", { name: "Starter" })).toHaveFocus();
    await act(async () => (container.querySelector("form") as HTMLFormElement).reset());
    focusFromCode();
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveFocus();
  });

  it("takes the focus on its first option through inputRef while none is checked", () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <RadioGroup aria-label="Plan" inputRef={inputRef}>
        <RadioGroupItem aria-label="Starter" value="starter" />
        <RadioGroupItem aria-label="Pro" value="pro" />
      </RadioGroup>,
    );
    act(() => inputRef.current?.focus());
    expect(screen.getByRole("radio", { name: "Starter" })).toHaveFocus();
  });

  it("takes no children in an item: its text goes in a label", () => {
    render(
      <RadioGroup aria-label="Plan">
        {/* @ts-expect-error The circle draws only its own dot, so the text would be lost. */}
        <RadioGroupItem aria-label="Pro" value="pro">
          Pro
        </RadioGroupItem>
      </RadioGroup>,
    );
    expect(screen.getByRole("radio")).toHaveTextContent("");
  });
});
