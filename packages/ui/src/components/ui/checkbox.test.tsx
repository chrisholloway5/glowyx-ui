import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { Checkbox, CheckboxGroup } from "./checkbox.js";
import {
  Field,
  FieldDescription,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "./field.js";
import { Label } from "./label.js";

describe("Checkbox", () => {
  it("checks and unchecks with a click and with Space", async () => {
    render(<Checkbox aria-label="Subscribe" />);
    const box = screen.getByRole("checkbox", { name: "Subscribe" });
    await userEvent.click(box);
    expect(box).toBeChecked();
    await userEvent.keyboard(" ");
    expect(box).not.toBeChecked();
  });

  it("toggles from an enclosing Label", async () => {
    render(
      <Label>
        <Checkbox /> Email me
      </Label>,
    );
    await userEvent.click(screen.getByText("Email me"));
    expect(screen.getByRole("checkbox", { name: "Email me" })).toBeChecked();
  });

  it("is controlled through checked and onCheckedChange", async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="Subscribe" checked={false} onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox", { name: "Subscribe" });
    await userEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(box).not.toBeChecked();
  });

  it("reports mixed and shows a dash when indeterminate", () => {
    render(<Checkbox aria-label="Some" indeterminate />);
    const box = screen.getByRole("checkbox", { name: "Some" });
    expect(box).toHaveAttribute("aria-checked", "mixed");
    const indicator = box.querySelector("[data-slot=checkbox-indicator]");
    expect(indicator?.querySelector(".lucide-minus")).not.toBeNull();
    expect(indicator?.querySelector(".lucide-check")).toBeNull();
  });

  it("shows a tick when checked", () => {
    render(<Checkbox aria-label="On" defaultChecked />);
    const indicator = screen
      .getByRole("checkbox", { name: "On" })
      .querySelector("[data-slot=checkbox-indicator]");
    expect(indicator?.querySelector(".lucide-check")).not.toBeNull();
  });

  it("checks every option from a parent checkbox, which is mixed while only some are", async () => {
    render(
      <CheckboxGroup aria-label="Toppings" allValues={["ham", "kale"]} defaultValue={["ham"]}>
        <Label>
          <Checkbox parent /> All toppings
        </Label>
        <Label>
          <Checkbox value="ham" /> Ham
        </Label>
        <Label>
          <Checkbox value="kale" /> Kale
        </Label>
      </CheckboxGroup>,
    );
    const all = screen.getByRole("checkbox", { name: "All toppings" });
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(all);
    expect(screen.getByRole("checkbox", { name: "Kale" })).toBeChecked();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Checkbox ref={ref} aria-label="Subscribe" className="border-red-500" />);
    const box = screen.getByRole("checkbox", { name: "Subscribe" });
    expect(ref.current).toBe(box);
    expect(box.className).toContain("border-red-500");
    expect(box.className).not.toMatch(/(^|\s)border-input(\s|$)/);
  });

  it("merges CheckboxGroup's className last and forwards its ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<CheckboxGroup ref={ref} aria-label="Toppings" className="gap-8" />);
    const group = screen.getByRole("group", { name: "Toppings" });
    expect(ref.current).toBe(group);
    expect(group).toHaveClass(holdHiddenInputs, "gap-8");
    expect(group).not.toHaveClass("gap-3");
  });

  it("puts data-slot on every part", () => {
    render(
      <CheckboxGroup aria-label="Group" data-testid="group">
        <Checkbox aria-label="One" defaultChecked />
      </CheckboxGroup>,
    );
    expect(screen.getByTestId("group")).toHaveAttribute("data-slot", "checkbox-group");
    const box = screen.getByRole("checkbox", { name: "One" });
    expect(box).toHaveAttribute("data-slot", "checkbox");
    expect(box.querySelector("[data-slot=checkbox-indicator]")).not.toBeNull();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Label>
          <Checkbox /> Email me about new components
        </Label>,
      ),
    ).not.toThrow();
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <Checkbox aria-label="Terms" name="terms" defaultChecked />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("terms")).toBe("on");
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <FieldLabel>
          <Checkbox /> Accept the terms
        </FieldLabel>
        <FieldDescription>You can leave at any time.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("checkbox", { name: "Accept the terms" })).toHaveAccessibleDescription(
      "You can leave at any time.",
    );
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Checkbox aria-label="Unchecked" />
        <Checkbox aria-label="Checked" defaultChecked />
        <Checkbox aria-label="Mixed" indeterminate />
        <Checkbox aria-label="Disabled" disabled />
        <Field>
          <Fieldset render={<CheckboxGroup allValues={["a", "b"]} />}>
            <FieldsetLegend>Notifications</FieldsetLegend>
            <FieldItem>
              <FieldLabel>
                <Checkbox parent /> All
              </FieldLabel>
            </FieldItem>
            <FieldItem>
              <FieldLabel>
                <Checkbox value="a" /> A
              </FieldLabel>
            </FieldItem>
            <FieldItem>
              <FieldLabel>
                <Checkbox value="b" /> B
              </FieldLabel>
            </FieldItem>
          </Fieldset>
        </Field>
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
