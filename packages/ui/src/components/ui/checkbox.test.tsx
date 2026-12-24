import { Form } from "@base-ui/react/form";
import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { Checkbox, CheckboxGroup } from "./checkbox.js";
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

function Owned() {
  const [checked, setChecked] = useState(true);
  return (
    <Checkbox aria-label="Terms" name="terms" checked={checked} onCheckedChange={setChecked} />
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
      {open && <Checkbox aria-label="Jobs" name="topic" value="jobs" />}
    </>
  );
}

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

  it("starts again from its default when its form resets, and submits what it shows", async () => {
    const { container } = render(
      <form>
        <Checkbox aria-label="On" name="on" defaultChecked />
        <Checkbox aria-label="Off" name="off" />
        <Checkbox aria-label="Mixed" name="mixed" indeterminate />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const box = (name: string) => screen.getByRole("checkbox", { name });
    for (const name of ["On", "Off", "Mixed"]) await userEvent.click(box(name));
    expect([...new FormData(form).keys()]).toEqual(["off", "mixed"]);
    await act(async () => form.reset());
    expect(box("On")).toBeChecked();
    expect(box("Off")).not.toBeChecked();
    expect(box("Mixed")).toHaveAttribute("aria-checked", "mixed");
    expect([...new FormData(form).keys()]).toEqual(["on"]);
    expect(box("Mixed")).toHaveFocus();
  });

  it("stays as its owner has it when its form resets, and submits that", async () => {
    const { container } = render(
      <form>
        <Owned />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(screen.getByRole("checkbox"));
    await act(async () => form.reset());
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(new FormData(form).has("terms")).toBe(false);
  });

  it("starts a CheckboxGroup again when its form resets, and keeps the focus in it", async () => {
    const { container } = render(
      <form>
        <CheckboxGroup aria-label="Toppings" allValues={["ham", "kale"]} defaultValue={["ham"]}>
          <Checkbox aria-label="All" parent />
          <Checkbox aria-label="Ham" name="topping" value="ham" />
          <Checkbox aria-label="Kale" name="topping" value="kale" />
        </CheckboxGroup>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const box = (name: string) => screen.getByRole("checkbox", { name });
    await userEvent.click(box("Ham"));
    await userEvent.click(box("Kale"));
    expect(new FormData(form).getAll("topping")).toEqual(["kale"]);
    await act(async () => form.reset());
    expect(box("Ham")).toBeChecked();
    expect(box("Kale")).not.toBeChecked();
    expect(box("All")).toHaveAttribute("aria-checked", "mixed");
    expect(new FormData(form).getAll("topping")).toEqual(["ham"]);
    expect(box("Kale")).toHaveFocus();
  });

  it("starts a CheckboxGroup again when its options are linked to a form and its parent box isn't", async () => {
    render(
      <>
        <form id="order" data-testid="order" />
        <CheckboxGroup aria-label="Toppings" allValues={["ham", "kale"]} defaultValue={["ham"]}>
          <Checkbox aria-label="All" parent />
          <Checkbox aria-label="Ham" name="topping" value="ham" form="order" />
          <Checkbox aria-label="Kale" name="topping" value="kale" form="order" />
        </CheckboxGroup>
      </>,
    );
    const form = screen.getByTestId<HTMLFormElement>("order");
    const box = (name: string) => screen.getByRole("checkbox", { name });
    await userEvent.click(box("Ham"));
    await userEvent.click(box("Kale"));
    await act(async () => form.reset());
    expect(box("Ham")).toBeChecked();
    expect(box("Kale")).not.toBeChecked();
    expect(new FormData(form).getAll("topping")).toEqual(["ham"]);
  });

  it("keeps the state of what is in a CheckboxGroup when its form resets", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <CheckboxGroup aria-label="Topics" defaultValue={["jobs"]} onValueChange={onValueChange}>
          <Checkbox aria-label="News" name="topic" value="news" />
          <More />
        </CheckboxGroup>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(screen.getByRole("button", { name: "Show more" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Jobs" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "News" }));
    expect(new FormData(form).getAll("topic")).toEqual(["news"]);
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await act(async () => form.reset());
    expect(screen.getByRole("checkbox", { name: "Jobs" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "News" })).not.toBeChecked();
    expect(new FormData(form).getAll("topic")).toEqual(["jobs"]);
    // Nobody changed anything, so nobody is told.
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("keeps a server's error on a CheckboxGroup that its form's reset doesn't change", async () => {
    const errors = { topics: "Choose a topic.", toppings: "Out of kale." };
    const form = () => (
      <Form errors={errors}>
        <Field name="topics">
          <CheckboxGroup aria-label="Topics">
            <Checkbox aria-label="News" value="news" />
          </CheckboxGroup>
          <FieldError />
        </Field>
        <Field name="toppings">
          {/* A new list each time it renders, as most people write it. */}
          <CheckboxGroup aria-label="Toppings" defaultValue={["ham", "kale"]}>
            <Checkbox aria-label="Ham" value="ham" />
            <Checkbox aria-label="Kale" value="kale" />
          </CheckboxGroup>
          <FieldError />
        </Field>
      </Form>
    );
    const { container, rerender } = render(form());
    rerender(form());
    await act(async () => container.querySelector("form")?.reset());
    expect(screen.getByText("Choose a topic.")).toBeInTheDocument();
    expect(screen.getByText("Out of kale.")).toBeInTheDocument();
  });

  it("leaves a CheckboxGroup as it is when onValueChange cancels the change", async () => {
    render(
      <CheckboxGroup aria-label="Topics" onValueChange={(_, details) => details.cancel()}>
        <Checkbox aria-label="News" value="news" />
      </CheckboxGroup>,
    );
    await userEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).not.toBeChecked();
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

  it("takes no children: its text goes in a label", () => {
    // @ts-expect-error The box draws only its own mark, so the text would be lost.
    render(<Checkbox aria-label="Terms">Accept</Checkbox>);
    expect(screen.getByRole("checkbox")).toHaveTextContent("");
  });
});
