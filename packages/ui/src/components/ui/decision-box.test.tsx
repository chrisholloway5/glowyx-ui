import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DecisionBox } from "./decision-box.js";
import { Form } from "./form.js";

const subject = "the holiday of Ana";
const button = (name: string) => screen.getByRole("button", { name });
const approve = () => button(`Approve ${subject}`);
const refuse = () => button(`Refuse ${subject}`);
const field = () => screen.getByRole("textbox", { name: "Reason" });
const reasons = [{ id: "dates", label: "The dates clash" }];

/** A control such as a picker, which says who was chosen. */
function People({ onValueChange }: { onValueChange?: (value: unknown) => void }) {
  return (
    <button type="button" onClick={() => onValueChange?.({ id: "ben", label: "Ben" })}>
      Ben
    </button>
  );
}

function later() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe("DecisionBox", () => {
  it("is a group named by the matter, and each button says what it decides", () => {
    render(<DecisionBox subject={subject} />);
    expect(screen.getByRole("group", { name: `Decision on ${subject}` })).toBeInTheDocument();
    expect(approve()).toHaveTextContent("Approve");
    expect(refuse()).toHaveTextContent("Refuse");
    expect(button(`Send back ${subject}`)).toHaveTextContent("Send back");
    expect(screen.queryByRole("button", { name: /^Hand over/ })).not.toBeInTheDocument();
  });

  it("approves at once, and sends one decision for two presses", async () => {
    const wait = later();
    const onDecide = vi.fn(() => wait.promise);
    render(<DecisionBox subject={subject} onDecide={onDecide} />);
    await userEvent.click(approve());
    await userEvent.click(approve());
    await userEvent.click(refuse());
    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(onDecide).toHaveBeenCalledWith("yes", { note: "" });
    expect(approve()).toHaveAttribute("aria-busy", "true");
    expect(refuse()).toHaveAttribute("aria-disabled", "true");
    await act(async () => wait.resolve());
    expect(screen.getByText(`You approved ${subject}`)).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("gives the focus to what stands there once it is done", async () => {
    render(<DecisionBox subject={subject} />);
    await userEvent.click(approve());
    expect(screen.getByText(`You approved ${subject}`).closest("p")).toHaveFocus();
  });

  it("says it, when the focus is somewhere else by then", async () => {
    const wait = later();
    render(
      <>
        <input aria-label="Other" />
        <DecisionBox subject={subject} onDecide={() => wait.promise} />
      </>,
    );
    await userEvent.click(approve());
    await userEvent.click(screen.getByRole("textbox", { name: "Other" }));
    await act(async () => wait.resolve());
    expect(screen.getByRole("textbox", { name: "Other" })).toHaveFocus();
    await vi.waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(`You approved ${subject}`),
    );
  });

  it("asks for a reason to refuse, and shows that it is missing in the field", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} onDecide={onDecide} />);
    await userEvent.click(refuse());
    expect(field()).toHaveFocus();
    expect(refuse()).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(onDecide).not.toHaveBeenCalled();
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription("Choose a reason or write one.");
    await userEvent.type(field(), "Too late  ");
    expect(field()).not.toHaveAttribute("aria-invalid");
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(onDecide).toHaveBeenCalledWith("no", { note: "Too late" });
  });

  it("takes one of the ready reasons as enough", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} reasons={reasons} onDecide={onDecide} />);
    await userEvent.click(refuse());
    expect(screen.getByRole("radio", { name: "The dates clash" })).toHaveFocus();
    await userEvent.click(screen.getByRole("radio", { name: "The dates clash" }));
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(onDecide).toHaveBeenCalledWith("no", { reason: "dates", note: "" });
  });

  it("closes the reason with Escape and gives the focus back", async () => {
    render(<DecisionBox subject={subject} />);
    await userEvent.click(refuse());
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(refuse()).toHaveFocus();
  });

  it("keeps the note when the server refuses, shows its words and gives the buttons back", async () => {
    const onDecide = vi.fn(() => Promise.reject(new Error("The list is closed.")));
    render(<DecisionBox subject={subject} onDecide={onDecide} />);
    await userEvent.click(refuse());
    await userEvent.type(field(), "No cover");
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(screen.getByRole("alert")).toHaveTextContent("The list is closed.");
    expect(field()).toHaveValue("No cover");
    expect(button(`Refuse ${subject}: Send`)).toHaveFocus();
    expect(approve()).not.toHaveAttribute("aria-disabled", "true");
  });

  it("sends a note with a yes, and starts with the one that is given", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} defaultNote="Enjoy" onDecide={onDecide} />);
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("Enjoy");
    await userEvent.click(approve());
    expect(onDecide).toHaveBeenCalledWith("yes", { note: "Enjoy" });
  });

  it("opens a note field on request", async () => {
    render(<DecisionBox subject={subject} />);
    await userEvent.click(button("Add a note"));
    expect(screen.getByRole("textbox", { name: "Note" })).toBeInTheDocument();
  });

  it("has only the buttons that are asked for, and asks a reason only where it is wanted", async () => {
    const onDecide = vi.fn();
    render(
      <DecisionBox
        subject={subject}
        decisions={["yes", "no"]}
        reasonNeeded={[]}
        onDecide={onDecide}
      />,
    );
    expect(screen.queryByRole("button", { name: /^Send back/ })).not.toBeInTheDocument();
    await userEvent.click(refuse());
    expect(onDecide).toHaveBeenCalledWith("no", { note: "" });
  });

  it("does not submit the form around it", async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <DecisionBox subject={subject} />
      </Form>,
    );
    await userEvent.click(refuse());
    await userEvent.click(button(`Refuse ${subject}: Send`));
    await userEvent.click(button("Cancel"));
    await userEvent.click(approve());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("hands over to the person that was chosen", async () => {
    const onHandOver = vi.fn(() => Promise.resolve());
    render(<DecisionBox subject={subject} onHandOver={onHandOver} people={<People />} />);
    await userEvent.click(button(`Hand over ${subject}`));
    await userEvent.click(button(`Hand over ${subject}: Send`));
    expect(onHandOver).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a person.")).toBeVisible();
    await userEvent.click(button("Ben"));
    await userEvent.click(button(`Hand over ${subject}: Send`));
    expect(onHandOver).toHaveBeenCalledWith("ben", "");
    expect(screen.getByText(`You handed over ${subject}`)).toBeVisible();
  });

  it("says in words why somebody may not decide, and decides nothing", async () => {
    const onDecide = vi.fn();
    render(
      <DecisionBox
        subject={subject}
        disabledReason="It is your own request."
        onDecide={onDecide}
      />,
    );
    expect(screen.getByText("It is your own request.")).toBeVisible();
    expect(approve()).toHaveAccessibleDescription("It is your own request.");
    expect(approve()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(approve());
    expect(onDecide).not.toHaveBeenCalled();
  });

  it("begins anew for another matter, and drops the late answer about the last", async () => {
    const wait = later();
    const { rerender } = render(<DecisionBox subject={subject} onDecide={() => wait.promise} />);
    await userEvent.click(approve());
    rerender(<DecisionBox subject="the holiday of Ben" onDecide={() => wait.promise} />);
    await act(async () => wait.resolve());
    expect(button("Approve the holiday of Ben")).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText(/^You approved/)).not.toBeInTheDocument();
  });

  it("speaks the language of its labels", () => {
    render(
      <DecisionBox
        subject="den Urlaub"
        labels={{ yes: "Zustimmen", action: (word, of) => `${of} ${word}` }}
      />,
    );
    expect(button("den Urlaub Zustimmen")).toBeInTheDocument();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <DecisionBox ref={ref} subject={subject} className="opacity-50" />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<DecisionBox subject={subject} />)).toContain("Approve");
  });

  it("has no axe violations", async () => {
    render(<DecisionBox subject={subject} reasons={reasons} />);
    await userEvent.click(refuse());
    await expectNoA11yViolations(document.body);
  });
});
