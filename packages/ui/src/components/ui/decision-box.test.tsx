import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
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

/** A control such as a picker, which keeps for itself who was chosen. */
function People({ choose }: { choose: (id: string | null) => void }) {
  const [name, setName] = useState("Nobody");
  return (
    <button
      type="button"
      onClick={() => {
        setName("Ben");
        choose("ben");
      }}
    >
      {name}
    </button>
  );
}
const people = (choose: (id: string | null) => void) => (
  <div>
    <People choose={choose} />
  </div>
);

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

  it("doesn't say twice what the focus is on", async () => {
    render(<DecisionBox subject={subject} />);
    await userEvent.click(approve());
    expect(screen.getByText(`You approved ${subject}`).closest("p")).toHaveFocus();
    await new Promise((done) => setTimeout(done, 700));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("closes an open reason when the answer is yes after all", async () => {
    const answer = later();
    render(<DecisionBox subject={subject} onDecide={() => answer.promise} />);
    await userEvent.click(refuse());
    await userEvent.click(approve());
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(approve()).toHaveAttribute("aria-busy", "true");
  });

  it("has buttons under each other, of the size that is asked for", () => {
    render(<DecisionBox subject={subject} layout="stack" size="lg" />);
    expect(approve().parentElement).toHaveClass("flex-col");
    for (const name of ["Approve", "Refuse", "Send back"])
      expect(button(`${name} ${subject}`)).toHaveAttribute("data-size", "lg");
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

  it("closes the reason with Escape, not what is around it, and gives the focus back", async () => {
    const around = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={around}>
        <DecisionBox subject={subject} />
      </div>,
    );
    await userEvent.click(refuse());
    around.mockClear();
    await userEvent.keyboard("{Escape}");
    expect(around).not.toHaveBeenCalled();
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

  it("has words of its own when the server refuses without a reason", async () => {
    render(<DecisionBox subject={subject} onDecide={() => Promise.reject()} />);
    await userEvent.click(approve());
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("sends a note with a yes, and starts with the one that is given", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} defaultNote="Enjoy" onDecide={onDecide} />);
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("Enjoy");
    await userEvent.click(approve());
    expect(onDecide).toHaveBeenCalledWith("yes", { note: "Enjoy" });
  });

  it("opens a note field on request, with the focus in it", async () => {
    render(<DecisionBox subject={subject} />);
    await userEvent.click(button("Add a note"));
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveFocus();
  });

  it("sends nothing with a yes that was written for a no", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} onDecide={onDecide} />);
    await userEvent.click(refuse());
    await userEvent.type(field(), "No cover");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(refuse());
    expect(field()).toHaveValue("No cover");
    await userEvent.click(approve());
    expect(onDecide).toHaveBeenCalledExactlyOnceWith("yes", { note: "" });
  });

  it("takes a note that was written before as the start of a reason", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} onDecide={onDecide} />);
    await userEvent.click(button("Add a note"));
    await userEvent.keyboard("No cover");
    await userEvent.click(refuse());
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(onDecide).toHaveBeenCalledWith("no", { note: "No cover" });
  });

  it("does not send a ready reason that is offered no more", async () => {
    const onDecide = vi.fn();
    const props = { subject, onDecide };
    const { rerender } = render(<DecisionBox {...props} reasons={reasons} />);
    await userEvent.click(refuse());
    await userEvent.click(screen.getByRole("radio", { name: "The dates clash" }));
    rerender(<DecisionBox {...props} reasons={[{ id: "cover", label: "No cover" }]} />);
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(onDecide).not.toHaveBeenCalled();
    expect(field()).toHaveAttribute("aria-invalid", "true");
  });

  it("keeps the fields as they are while it sends", async () => {
    const wait = later();
    render(<DecisionBox subject={subject} reasons={reasons} onDecide={() => wait.promise} />);
    await userEvent.click(refuse());
    await userEvent.type(field(), "No cover");
    await userEvent.click(button(`Refuse ${subject}: Send`));
    await userEvent.type(field(), " at all");
    await userEvent.click(screen.getByRole("radio", { name: "The dates clash" }));
    expect(field()).toHaveValue("No cover");
    expect(screen.getByRole("radio", { name: "The dates clash" })).not.toBeChecked();
    await userEvent.keyboard("{Escape}");
    expect(field()).toBeVisible();
    await act(async () => wait.resolve());
  });

  it("forgets the server's words when the reason is closed", async () => {
    const onDecide = () => Promise.reject(new Error("The list is closed."));
    render(<DecisionBox subject={subject} onDecide={onDecide} />);
    await userEvent.click(refuse());
    await userEvent.type(field(), "No cover");
    await userEvent.click(button(`Refuse ${subject}: Send`));
    expect(screen.getByRole("alert")).toBeVisible();
    await userEvent.click(button("Cancel"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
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
    render(<DecisionBox subject={subject} onHandOver={onHandOver} people={people} />);
    await userEvent.click(button(`Hand over ${subject}`));
    expect(button("Nobody")).toHaveFocus();
    await userEvent.click(button(`Hand over ${subject}: Send`));
    expect(onHandOver).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a person.")).toBeVisible();
    expect(button("Nobody")).toHaveFocus();
    await userEvent.click(button("Nobody"));
    await userEvent.click(button(`Hand over ${subject}: Send`));
    expect(onHandOver).toHaveBeenCalledWith("ben", "");
    expect(screen.getByText(`You handed over ${subject}`)).toBeVisible();
  });

  it("forgets the person when it is closed, as the control does", async () => {
    const onHandOver = vi.fn();
    render(<DecisionBox subject={subject} onHandOver={onHandOver} people={people} />);
    await userEvent.click(button(`Hand over ${subject}`));
    await userEvent.click(button("Nobody"));
    await userEvent.click(button("Cancel"));
    await userEvent.click(button(`Hand over ${subject}`));
    expect(button("Nobody")).toBeVisible();
    await userEvent.click(button(`Hand over ${subject}: Send`));
    expect(onHandOver).not.toHaveBeenCalled();
  });

  it("rests while it is disabled", async () => {
    const onDecide = vi.fn();
    render(<DecisionBox subject={subject} disabled onDecide={onDecide} />);
    await userEvent.click(approve());
    expect(approve()).toHaveAttribute("aria-disabled", "true");
    expect(onDecide).not.toHaveBeenCalled();
  });

  it("keeps the focus when it is blocked while somebody writes a reason", async () => {
    const { rerender } = render(<DecisionBox subject={subject} />);
    await userEvent.click(refuse());
    rerender(<DecisionBox subject={subject} disabledReason="Cleo has decided." />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(refuse()).toHaveAttribute("aria-expanded", "false");
    expect(approve()).toHaveFocus();
    expect(approve()).toHaveAccessibleDescription("Cleo has decided.");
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

  it("takes the focus along to another matter, but on none of its buttons", async () => {
    const { rerender } = render(<DecisionBox subject={subject} />);
    await userEvent.click(approve());
    rerender(<DecisionBox subject="the holiday of Ben" />);
    // A second Enter must not decide about Ben.
    expect(screen.getByRole("group", { name: "Decision on the holiday of Ben" })).toHaveFocus();
  });

  it("leaves the focus elsewhere when another matter comes", () => {
    const { rerender } = render(<DecisionBox subject={subject} />);
    rerender(<DecisionBox subject="the holiday of Ben" />);
    expect(document.body).toHaveFocus();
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
