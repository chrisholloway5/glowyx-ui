import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { Field, FieldLabel } from "./field.js";
import {
  FieldMark,
  FormActions,
  FormGrid,
  FormGridItem,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
} from "./form-layout.js";
import { Input } from "./input.js";

function Name({ label = "Name" }) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Input />
    </Field>
  );
}

describe("FormSection", () => {
  it("is named by its title and described by its explanation", async () => {
    const { container } = render(
      <FormSection>
        <FormSectionHeader>
          <FormSectionTitle render={<h2 />}>About you</FormSectionTitle>
          <FormSectionDescription>Shown on your page.</FormSectionDescription>
        </FormSectionHeader>
        <FormSectionContent>
          <Name />
        </FormSectionContent>
      </FormSection>,
    );
    const section = screen.getByRole("region", { name: "About you" });
    expect(section).toHaveAccessibleDescription("Shown on your page.");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("About you");
    await expectNoA11yViolations(container);
  });

  it("points at no title that isn't there, and at the id a title has", () => {
    const { container, rerender } = render(<FormSection>Fields</FormSection>);
    const section = container.firstElementChild;
    expect(section).not.toHaveAttribute("aria-labelledby");
    expect(section).not.toHaveAttribute("aria-describedby");
    rerender(
      <FormSection>
        <FormSectionTitle id="mine">Address</FormSectionTitle>
      </FormSection>,
    );
    expect(section).toHaveAttribute("aria-labelledby", "mine");
    rerender(<FormSection aria-label="Where you live">Fields</FormSection>);
    expect(screen.getByRole("region", { name: "Where you live" })).toBe(section);
  });

  it("is a real group as a fieldset, which disables what is in it", () => {
    const ref = createRef<HTMLElement>();
    render(
      <FormSection ref={ref} render={<fieldset disabled />} className="mt-0" layout="card">
        <FormSectionTitle>Delivery</FormSectionTitle>
        <input aria-label="Note" />
      </FormSection>,
    );
    const group = screen.getByRole("group", { name: "Delivery" });
    expect(group).toBe(ref.current);
    expect(group).toHaveClass("mt-0");
    expect(group).toHaveAttribute("data-layout", "card");
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("keeps the names of two sections apart", () => {
    render(
      <>
        <FormSection>
          <FormSectionTitle>First</FormSectionTitle>
        </FormSection>
        <FormSection>
          <FormSectionTitle>Second</FormSectionTitle>
        </FormSection>
      </>,
    );
    expect(screen.getAllByRole("region").map((el) => el.getAttribute("aria-labelledby"))).toEqual(
      ["First", "Second"].map((text) => screen.getByText(text).id),
    );
  });
});

describe("FormGrid", () => {
  it("asks for columns by the width of a field and a gap", () => {
    const { container, rerender } = render(<FormGrid />);
    const grid = container.firstElementChild as HTMLElement;
    expect(grid.style.fontSize).toBe("calc(12rem)");
    rerender(<FormGrid minField="200px" gap="lg" style={{ color: "red" }} />);
    expect(grid.style.fontSize).toBe("calc(200px + 1.5rem)");
    expect(grid.style.color).toBe("red");
  });

  it("gives a span as many columns as there are, and the whole row beyond that", () => {
    render(
      <FormGrid columns={4}>
        <FormGridItem data-testid="two" span={2} />
        <FormGridItem data-testid="four" span={4} />
        <FormGridItem data-testid="nine" span={9} />
        <FormGridItem data-testid="full" span="full" />
      </FormGrid>,
    );
    expect(screen.getByTestId("two")).toHaveClass("@min-[2em]/form-grid:col-span-2");
    for (const id of ["two", "four", "nine", "full"]) {
      expect(screen.getByTestId(id)).toHaveClass("col-span-full");
    }
    for (const id of ["four", "nine", "full"]) {
      expect(screen.getByTestId(id).className).not.toContain("/form-grid:col-span");
    }
  });

  it("keeps the order of Tab", async () => {
    render(
      <FormGrid columns={3}>
        <Name label="One" />
        <FormGridItem span={2}>
          <Name label="Two" />
        </FormGridItem>
        <Name label="Three" />
      </FormGrid>,
    );
    for (const name of ["One", "Two", "Three"]) {
      await userEvent.tab();
      expect(screen.getByRole("textbox", { name })).toHaveFocus();
    }
  });
});

describe("FormActions", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps the buttons in the order they are written", () => {
    render(
      <FormActions align="between">
        <Button>Delete</Button>
        <Button>Cancel</Button>
        <Button>Save</Button>
      </FormActions>,
    );
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Delete",
      "Cancel",
      "Save",
    ]);
  });

  it("stacks on a phone, but not while it sticks unless you ask", () => {
    const { container, rerender } = render(<FormActions />);
    const bar = container.firstElementChild;
    expect(bar).toHaveClass("max-sm:flex-col");
    expect(bar).not.toHaveAttribute("data-sticky");
    rerender(<FormActions sticky />);
    expect(bar).toHaveAttribute("data-sticky");
    expect(bar).not.toHaveClass("max-sm:flex-col");
    rerender(<FormActions sticky stackOnPhone />);
    expect(bar).toHaveClass("max-sm:flex-col");
    rerender(<FormActions stackOnPhone={false} />);
    expect(bar).not.toHaveClass("max-sm:flex-col");
  });

  it("scrolls a field out from under it when it sticks, and leaves the others alone", async () => {
    const ref = createRef<HTMLElement>();
    const form = (sticky: boolean) => (
      <form>
        <input aria-label="Covered" />
        <input aria-label="Clear" />
        <FormActions ref={ref} sticky={sticky}>
          <button type="submit">Save</button>
        </FormActions>
      </form>
    );
    const { rerender } = render(form(false));
    const place = (el: HTMLElement, top: number, bottom: number) =>
      vi
        .spyOn(el, "getBoundingClientRect")
        .mockReturnValue({ top, bottom, height: bottom - top } as DOMRect);
    const covered = screen.getByRole("textbox", { name: "Covered" });
    const clear = screen.getByRole("textbox", { name: "Clear" });
    const bar = ref.current as HTMLElement;
    place(covered, 480, 520);
    place(clear, 400, 440);
    place(bar, 500, 560);
    const scrolled = vi.fn();
    for (const el of [covered, clear]) {
      el.scrollIntoView = () => scrolled(el, el.style.scrollMarginBottom);
    }
    const focus = async (el: HTMLElement) => {
      act(() => el.focus());
      await act(() => new Promise((done) => requestAnimationFrame(() => done(undefined))));
      act(() => el.blur());
    };
    await focus(covered);
    expect(scrolled).not.toHaveBeenCalled();
    rerender(form(true));
    await focus(clear);
    expect(scrolled).not.toHaveBeenCalled();
    await focus(covered);
    expect(scrolled.mock.calls).toEqual([[covered, "68px"]]);
    expect(covered.style.scrollMarginBottom).toBe("");
    // Under a pointer it stays, or the click would miss it.
    fireEvent.mouseDown(covered);
    await focus(covered);
    expect(scrolled).toHaveBeenCalledTimes(1);
    rerender(form(false));
    await focus(covered);
    expect(scrolled).toHaveBeenCalledTimes(1);
  });
});

describe("FieldMark", () => {
  it("says optional in words and required to a screen reader", () => {
    render(
      <>
        <Field>
          <FieldLabel>
            Company <FieldMark />
          </FieldLabel>
          <Input />
        </Field>
        <Field>
          <FieldLabel>
            Email <FieldMark kind="required" />
          </FieldLabel>
          <Input />
        </Field>
        <Field>
          <FieldLabel>
            Firma <FieldMark label="(freiwillig)" />
          </FieldLabel>
          <Input />
        </Field>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Company (optional)" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email required" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Firma (freiwillig)" })).toBeInTheDocument();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("works its control when it is pressed", async () => {
    render(
      <Field>
        <FieldLabel>
          Company <FieldMark />
        </FieldLabel>
        <Input />
      </Field>,
    );
    await userEvent.click(screen.getByText("(optional)"));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });
});

it("renders on a server", () => {
  const html = renderToString(
    <FormSection layout="aside">
      <FormSectionTitle>About you</FormSectionTitle>
      <FormGrid columns={2}>
        <Name />
      </FormGrid>
      <FormActions sticky>
        <Button type="submit">Save</Button>
      </FormActions>
    </FormSection>,
  );
  expect(html).toContain("About you");
  expect(html).toContain("Save");
});
