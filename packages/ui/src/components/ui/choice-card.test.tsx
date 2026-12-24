import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { CheckboxGroup } from "./checkbox.js";
import {
  CheckboxCard,
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardMeta,
  ChoiceCardTitle,
  RadioCard,
  SwitchCard,
} from "./choice-card.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { RadioGroup, type RadioGroupProps } from "./radio-group.js";

const plans = [
  { value: "solo", title: "Solo", text: "For one person.", price: "€9" },
  { value: "team", title: "Team", text: "For up to ten.", price: "€29" },
  { value: "firm", title: "Firm", text: "For all of you.", price: "€99" },
];

function Plans(props: RadioGroupProps<string>) {
  return (
    <RadioGroup aria-label="Plan" {...props}>
      <ChoiceCardGroup columns={3}>
        {plans.map(({ value, title, text, price }) => (
          <RadioCard key={value} value={value} disabled={value === "firm"}>
            <ChoiceCardTitle>{title}</ChoiceCardTitle>
            <ChoiceCardDescription>{text}</ChoiceCardDescription>
            <ChoiceCardMeta>{price}</ChoiceCardMeta>
            <ChoiceCardMeta interactive>
              <a href={`#${value}`}>More on {title}</a>
            </ChoiceCardMeta>
          </RadioCard>
        ))}
      </ChoiceCardGroup>
    </RadioGroup>
  );
}

function SoldOut({ full }: { full: boolean }) {
  return (
    <RadioGroup aria-label="Plan">
      <RadioCard value="solo">
        <ChoiceCardTitle>Solo</ChoiceCardTitle>
        {full && <ChoiceCardDescription>Sold out.</ChoiceCardDescription>}
      </RadioCard>
    </RadioGroup>
  );
}

const radio = (name: string) => screen.getByRole("radio", { name });
const cardOf = (control: HTMLElement) => control.closest("[data-slot=choice-card]") as HTMLElement;

afterEach(() => document.getSelection()?.removeAllRanges());

describe("RadioCard", () => {
  it("is named by its title alone, and described by the rest", async () => {
    const { container } = render(<Plans defaultValue="solo" />);
    expect(radio("Solo")).toBeChecked();
    expect(radio("Solo")).toHaveAccessibleDescription("For one person. €9");
    await expectNoA11yViolations(container);
  });

  it("is chosen by a press anywhere on it, once", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Plans onValueChange={(value) => onValueChange(value)} />);
    await user.click(screen.getByText("For up to ten."));
    expect(radio("Team")).toBeChecked();
    expect(radio("Team")).toHaveFocus();
    await user.click(cardOf(radio("Solo")));
    expect(radio("Solo")).toBeChecked();
    await user.click(radio("Team"));
    expect(onValueChange.mock.calls).toEqual([["team"], ["solo"], ["team"]]);
  });

  it("is not chosen by a link in it, nor by the room around the link", async () => {
    const user = userEvent.setup();
    render(<Plans />);
    const link = screen.getByRole("link", { name: "More on Team" });
    await user.click(link);
    await user.click(link.parentElement as HTMLElement);
    expect(radio("Team")).not.toBeChecked();
  });

  it("is not chosen by marking a text in it", () => {
    render(<Plans />);
    const text = screen.getByText("For up to ten.");
    document.getSelection()?.selectAllChildren(text);
    fireEvent.click(text, { detail: 1 });
    expect(radio("Team")).not.toBeChecked();
    // A text marked in another card is no reason.
    fireEvent.click(screen.getByText("For one person."), { detail: 1 });
    expect(radio("Solo")).toBeChecked();
  });

  it("leaves a press alone that its owner has dealt with", () => {
    render(
      <RadioGroup aria-label="Plan">
        <RadioCard value="solo">
          <ChoiceCardTitle onClick={(event) => event.preventDefault()}>Solo</ChoiceCardTitle>
        </RadioCard>
      </RadioGroup>,
    );
    fireEvent.click(screen.getByText("Solo"));
    expect(radio("Solo")).not.toBeChecked();
  });

  it("does nothing while it is disabled or read-only", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Plans defaultValue="solo" />);
    await user.click(screen.getByText("For all of you."));
    expect(radio("Solo")).toBeChecked();
    rerender(<Plans defaultValue="solo" readOnly />);
    await user.click(screen.getByText("For up to ten."));
    expect(radio("Solo")).toBeChecked();
  });

  it("moves with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<Plans defaultValue="solo" />);
    await user.tab();
    expect(radio("Solo")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(radio("Team")).toHaveFocus();
    expect(radio("Team")).toBeChecked();
  });

  it("keeps its own name in a Field, and leaves the error to the group", async () => {
    const onFormSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field name="plan">
          <FieldLabel>Your plan</FieldLabel>
          <Plans aria-label={undefined} required />
          <FieldDescription>You can change it.</FieldDescription>
          <FieldError>Choose a plan.</FieldError>
        </Field>
        <button type="submit">Go on</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    expect(screen.getByRole("radiogroup")).toHaveAccessibleName("Your plan");
    expect(radio("Team")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Go on" }));
    expect(await screen.findByText("Choose a plan.")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup")).toBeInvalid();
    expect(radio("Team")).not.toHaveAttribute("data-invalid");
    await user.click(screen.getByText("For up to ten."));
    await user.click(screen.getByRole("button", { name: "Go on" }));
    expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ plan: "team" });
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(radio("Team")).not.toBeChecked());
  });

  it("can be named without a title, for a picture alone", () => {
    render(
      <RadioGroup aria-label="Layout">
        <RadioCard value="l" layout="stack" indicator="none" aria-label="L-shaped">
          <ChoiceCardMedia variant="picture">
            <img src="data:," alt="" />
          </ChoiceCardMedia>
        </RadioCard>
      </RadioGroup>,
    );
    expect(radio("L-shaped")).not.toHaveAttribute("aria-labelledby");
    expect(document.querySelector("[data-slot=choice-card-tick]")).toHaveAttribute("aria-hidden");
  });

  it("gives its ref the control and its classes the card", () => {
    const ref = createRef<HTMLElement>();
    render(
      <RadioGroup aria-label="Plan">
        <RadioCard ref={ref} value="solo" className="p-8" style={{ order: 2 }} data-testid="solo">
          <ChoiceCardTitle>Solo</ChoiceCardTitle>
        </RadioCard>
      </RadioGroup>,
    );
    expect(ref.current).toBe(radio("Solo"));
    expect(screen.getByTestId("solo")).toBe(ref.current);
    expect(cardOf(radio("Solo"))).toHaveClass("p-8");
    expect(cardOf(radio("Solo"))).not.toHaveClass("p-4");
    expect(cardOf(radio("Solo"))).toHaveStyle({ order: "2" });
  });

  it("forgets a description that goes away", () => {
    const { rerender } = render(<SoldOut full />);
    expect(radio("Solo")).toHaveAccessibleDescription("Sold out.");
    rerender(<SoldOut full={false} />);
    expect(radio("Solo")).not.toHaveAttribute("aria-describedby");
  });
});

describe("CheckboxCard", () => {
  it("adds its value to a group's, once for each press", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <CheckboxGroup aria-label="Extras" onValueChange={(value) => onValueChange(value)}>
        {["Breakfast", "Parking"].map((extra) => (
          <CheckboxCard key={extra} value={extra}>
            <ChoiceCardTitle>{extra}</ChoiceCardTitle>
          </CheckboxCard>
        ))}
      </CheckboxGroup>,
    );
    await user.click(screen.getByText("Breakfast"));
    await user.click(cardOf(screen.getByRole("checkbox", { name: "Parking" })));
    await user.click(screen.getByText("Breakfast"));
    expect(onValueChange.mock.calls).toEqual([
      [["Breakfast"]],
      [["Breakfast", "Parking"]],
      [["Parking"]],
    ]);
  });

  it("stands alone, is sent with a form, and shows an error itself", async () => {
    const onFormSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field name="terms">
          <CheckboxCard required>
            <ChoiceCardTitle>I have read the terms</ChoiceCardTitle>
          </CheckboxCard>
          <FieldError>Please read them.</FieldError>
        </Field>
        <button type="submit">Go on</button>
      </Form>,
    );
    const box = screen.getByRole("checkbox", { name: "I have read the terms" });
    await user.click(screen.getByRole("button"));
    await waitFor(() => expect(box).toHaveAttribute("data-invalid"));
    expect(box).toHaveFocus();
    await user.click(screen.getByText("I have read the terms"));
    expect(box).not.toHaveAttribute("data-invalid");
    await user.click(screen.getByRole("button"));
    expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ terms: true });
  });
});

describe("SwitchCard", () => {
  it("has its switch at the end, also when the prop is passed on without a value", () => {
    render(
      <>
        <SwitchCard aria-label="One" />
        <SwitchCard aria-label="Two" indicator={undefined} />
        <SwitchCard aria-label="Three" indicator="start" />
      </>,
    );
    const [one, two, three] = screen.getAllByRole("switch").map((each) => each.className);
    expect(two).toBe(one);
    expect(three).not.toBe(one);
  });

  it("is a switch, named and described as the others", async () => {
    const onCheckedChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SwitchCard onCheckedChange={(checked) => onCheckedChange(checked)}>
        <ChoiceCardTitle>Comments</ChoiceCardTitle>
        <ChoiceCardDescription>People can write below a page.</ChoiceCardDescription>
      </SwitchCard>,
    );
    const control = screen.getByRole("switch", { name: "Comments" });
    expect(control).toHaveAccessibleDescription("People can write below a page.");
    await user.click(screen.getByText("People can write below a page."));
    expect(control).toBeChecked();
    act(() => control.focus());
    await user.keyboard(" ");
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
    await expectNoA11yViolations(container);
  });
});

it("renders on a server without a word", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(renderToString(<Plans defaultValue="team" />)).toContain("For up to ten.");
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});
