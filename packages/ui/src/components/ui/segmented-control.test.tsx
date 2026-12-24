import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  SegmentedControl,
  SegmentedControlItem,
  type SegmentedControlProps,
} from "./segmented-control.js";

const radio = (name: string) => screen.getByRole("radio", { name });

function Views(props: SegmentedControlProps<string>) {
  return (
    <SegmentedControl aria-label="View" {...props}>
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week" disabled>
        Week
      </SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
    </SegmentedControl>
  );
}

function Owned({ changed }: { changed: (value: string) => void }) {
  const [view, setView] = useState("day");
  return (
    <>
      <Views
        value={view}
        onValueChange={(next) => {
          changed(next);
          setView(next);
        }}
      />
      <button type="button" onClick={() => setView("month")}>
        Set
      </button>
    </>
  );
}

describe("SegmentedControl", () => {
  it("chooses one, and pressing it again doesn't clear it", async () => {
    const onValueChange = vi.fn();
    render(<Views defaultValue="day" onValueChange={onValueChange} />);
    expect(radio("Day")).toBeChecked();
    await userEvent.click(screen.getByText("Month"));
    expect(radio("Month")).toBeChecked();
    expect(radio("Day")).not.toBeChecked();
    await userEvent.click(screen.getByText("Month"));
    expect(radio("Month")).toBeChecked();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("may have none chosen", () => {
    render(<Views />);
    for (const each of screen.getAllByRole("radio")) expect(each).not.toBeChecked();
  });

  it("is one stop for Tab, and the arrow keys choose, past a disabled one", async () => {
    render(<Views defaultValue="day" />);
    await userEvent.tab();
    expect(radio("Day")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Month")).toHaveFocus();
    expect(radio("Month")).toBeChecked();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Day")).toBeChecked();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("sends its value, and goes back to its default when the form resets", async () => {
    const { container } = render(
      <form>
        <Views name="view" defaultValue="day" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(radio("Month"));
    expect([...new FormData(form)]).toEqual([["view", "month"]]);
    await act(async () => form.reset());
    expect(radio("Day")).toBeChecked();
    expect([...new FormData(form)]).toEqual([["view", "day"]]);
  });

  it("names the group by the Field and each segment by what is in it", async () => {
    const { container } = render(
      <Field invalid>
        <FieldLabel>Bill me</FieldLabel>
        <SegmentedControl name="period">
          <SegmentedControlItem value="month">Monthly</SegmentedControlItem>
          <SegmentedControlItem value="year" aria-label="Yearly">
            <svg aria-hidden="true" />
          </SegmentedControlItem>
        </SegmentedControl>
        <FieldDescription>You can change it later.</FieldDescription>
        <FieldError>Choose one.</FieldError>
      </Field>,
    );
    const group = screen.getByRole("radiogroup", { name: "Bill me" });
    expect(group).toHaveAccessibleDescription("You can change it later. Choose one.");
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(radio("Monthly")).toBeInTheDocument();
    expect(radio("Yearly")).toBeInTheDocument();
    const ids = [...container.querySelectorAll("[id]")].map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The label belongs to the question, not to its first answer.
    await userEvent.click(screen.getByText("Bill me"));
    expect(radio("Monthly")).not.toBeChecked();
    await expectNoA11yViolations(container);
  });

  it("holds a form back while it is required and nothing is chosen", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="view">
          <FieldLabel>View</FieldLabel>
          <Views aria-label={undefined} required />
          <FieldError match="valueMissing">Choose a view.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a view.")).toBeVisible();
    expect(radio("Day")).toHaveFocus();
    await userEvent.click(radio("Month"));
    await waitFor(() => expect(screen.queryByText("Choose a view.")).toBeNull());
    await userEvent.click(screen.getByRole("button"));
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ view: "month" });
  });

  it("changes nothing while disabled, in a disabled Field or read-only", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Views defaultValue="day" onValueChange={onValueChange} disabled />,
    );
    await userEvent.click(radio("Month"));
    rerender(<Views defaultValue="day" onValueChange={onValueChange} readOnly />);
    await userEvent.click(radio("Month"));
    rerender(
      <Field disabled>
        <Views defaultValue="day" onValueChange={onValueChange} />
      </Field>,
    );
    expect(radio("Month")).toHaveAttribute("data-disabled");
    await userEvent.click(radio("Month"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("slides only when somebody chooses", async () => {
    const slides = recordAnimate();
    const changed = vi.fn();
    render(<Owned changed={changed} />);
    expect(slides).toHaveLength(0);
    await userEvent.click(screen.getByRole("button"));
    expect(radio("Month")).toBeChecked();
    expect(slides).toHaveLength(0);
    await userEvent.click(radio("Day"));
    expect(changed).toHaveBeenCalledWith("day");
    expect(slides).toHaveLength(1);
    expect(radio("Day")).toContainElement(slides[0]?.target as HTMLElement);
  });

  it("doesn't slide with reduced motion, on a reset, or where its owner refuses", async () => {
    const slides = recordAnimate();
    const { container, rerender } = render(<Views value="day" />);
    await userEvent.click(radio("Month"));
    expect(radio("Day")).toBeChecked();
    expect(slides).toHaveLength(0);
    act(() => setReducedMotion(true));
    rerender(
      <form>
        <Views defaultValue="day" />
      </form>,
    );
    await userEvent.click(radio("Month"));
    expect(slides).toHaveLength(0);
    act(() => setReducedMotion(false));
    await act(async () => container.querySelector("form")?.reset());
    expect(radio("Day")).toBeChecked();
    expect(slides).toHaveLength(0);
  });

  it("doesn't slide later on to a value that nobody chose, after a choice that was refused", async () => {
    const slides = recordAnimate();
    const { rerender } = render(<Views value="day" />);
    await userEvent.click(radio("Month"));
    rerender(<Views value="week" />);
    expect(slides).toHaveLength(0);
  });

  it("slides to a choice that its owner takes over later", async () => {
    const slides = recordAnimate();
    const { rerender } = render(<Views value="day" />);
    await userEvent.click(radio("Month"));
    rerender(<Views value="month" />);
    expect(slides).toHaveLength(1);
  });

  it("marks each cell of an outline when the answer is wrong", () => {
    render(
      <Field invalid>
        <FieldLabel>View</FieldLabel>
        <Views aria-label={undefined} variant="outline" />
      </Field>,
    );
    expect(radio("Day").matches("[aria-invalid=true] > *")).toBe(true);
    expect(radio("Day")).toHaveClass("[[aria-invalid=true]>&]:border-destructive");
  });

  it("marks the chosen one in the server's markup", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Views defaultValue="month" />);
    const chosen = page.querySelectorAll("[data-slot=segmented-control-item][data-checked]");
    expect([...chosen].map((each) => each.textContent)).toEqual(["Month"]);
    expect(chosen[0]?.querySelector("[data-slot=segmented-control-highlight]")).not.toBeNull();
  });

  it("gives its owner the elements, the last word on classes and the type of the value", () => {
    const group = createRef<HTMLDivElement>();
    const item = createRef<HTMLElement>();
    render(
      <SegmentedControl
        ref={group}
        aria-label="Seats"
        defaultValue={2}
        className="bg-red-500"
        onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<number>()}
      >
        <SegmentedControlItem ref={item} value={2} className="px-9">
          Two
        </SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(group.current).toHaveAttribute("data-slot", "segmented-control");
    expect(group.current).toHaveClass("bg-red-500");
    expect(group.current).not.toHaveClass("bg-muted");
    expect(item.current).toHaveClass("px-9");
    expect(item.current).not.toHaveClass("px-3.5");
  });
});
