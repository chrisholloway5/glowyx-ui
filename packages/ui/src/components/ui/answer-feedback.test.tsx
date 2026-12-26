import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AnswerFeedback,
  type AnswerFeedbackAnswer,
  type AnswerFeedbackProps,
  type AnswerRating,
} from "./answer-feedback.js";
import { MessageActionRating, MessageActions } from "./message-actions.js";

const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const thumb = (name = "Bad answer") => screen.getByRole("button", { name });
const press = async (element: HTMLElement) => {
  act(() => element.focus());
  fireEvent.click(element, { detail: 1 });
  await pass(400);
};
const form = () => screen.queryByRole("form");
const chip = (name: string) => screen.getByRole("checkbox", { name });
const button = (name: string) => screen.getByRole("button", { name });
const box = () => screen.getByRole("textbox", { name: "Anything else? (optional)" });
const write = (text: string) => fireEvent.change(box(), { target: { value: text } });
const said = () =>
  [...document.querySelectorAll("[data-slot=answer-feedback-status]")]
    .map((element) => element.textContent)
    .join("");

const reasons = ["Not correct", { value: "long", label: "Too long" }];

function Rated({
  start = null,
  onSubmit = () => {},
  ...props
}: Partial<AnswerFeedbackProps> & { start?: AnswerRating | null }) {
  const [rating, setRating] = useState(start);
  return (
    <div>
      <MessageActions>
        <MessageActionRating value={rating} onValueChange={setRating} />
      </MessageActions>
      <AnswerFeedback rating={rating} reasons={reasons} onSubmit={onSubmit} {...props} />
      <textarea aria-label="Message" />
    </div>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AnswerFeedback", () => {
  it("opens after a thumb, with the focus on its title, and Escape gives it back", async () => {
    const onOpenChange = vi.fn();
    render(<Rated onOpenChange={onOpenChange} />);
    expect(form()).toBeNull();
    await press(thumb());
    expect(screen.getByRole("form", { name: "What was wrong?" })).toBeInTheDocument();
    expect(screen.getByText("What was wrong?")).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(true, { reason: "rating" });
    fireEvent.keyDown(screen.getByText("What was wrong?"), { key: "Escape" });
    await pass(400);
    expect(form()).toBeNull();
    expect(thumb()).toHaveFocus();
    expect(thumb()).toHaveAttribute("aria-pressed", "true");
    expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: "escape-key" });
  });

  it("calls nothing when it is closed without sending", async () => {
    const onSubmit = vi.fn();
    render(<Rated onSubmit={onSubmit} />);
    await press(thumb());
    fireEvent.click(chip("Too long"));
    await press(button("Close"));
    expect(form()).toBeNull();
    expect(thumb()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("closes when the thumb is taken back, and asks anew for the other one", async () => {
    render(<Rated />);
    await press(thumb());
    fireEvent.click(chip("Too long"));
    await press(thumb("Good answer"));
    expect(screen.getByRole("form", { name: "What was good?" })).toBeInTheDocument();
    expect(chip("Too long")).not.toBeChecked();
    await press(thumb("Good answer"));
    expect(form()).toBeNull();
  });

  it("doesn't open for a rating that was there at the start", async () => {
    render(<Rated start="down" />);
    await pass(400);
    expect(form()).toBeNull();
  });

  it("sends two reasons and the note together", async () => {
    const onSubmit = vi.fn<(answer: AnswerFeedbackAnswer) => void>();
    render(<Rated onSubmit={onSubmit} />);
    await press(thumb());
    expect(button("Send")).toBeDisabled();
    fireEvent.click(chip("Not correct"));
    fireEvent.click(chip("Too long"));
    expect(onSubmit).not.toHaveBeenCalled();
    write("  The date is off. ");
    await press(button("Send"));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      rating: "down",
      reasons: ["Not correct", "long"],
      note: "The date is off.",
    });
  });

  it("can send a note alone, with Ctrl and Enter", async () => {
    const onSubmit = vi.fn();
    render(<Rated onSubmit={onSubmit} />);
    await press(thumb());
    write("   ");
    fireEvent.keyDown(box(), { key: "Enter", ctrlKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
    write("Too vague");
    fireEvent.keyDown(box(), { key: "Enter", ctrlKey: true });
    await pass(0);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps the choices and the note when sending fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue();
    render(<Rated onSubmit={onSubmit} />);
    await press(thumb());
    fireEvent.click(chip("Too long"));
    write("Half of it");
    await press(button("Send"));
    expect(screen.getByText(/That didn't arrive/)).toBeInTheDocument();
    expect(chip("Too long")).toBeChecked();
    expect(box()).toHaveValue("Half of it");
    await press(button("Try again"));
    expect(screen.getByText("Thank you, that helps.")).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("says what a server answered", async () => {
    render(<Rated onSubmit={async () => ({ ok: false, message: "Too many at once." })} />);
    await press(thumb());
    fireEvent.click(chip("Too long"));
    await press(button("Send"));
    expect(screen.getByText("Too many at once.")).toBeInTheDocument();
  });

  it("thanks, keeps the focus, and goes after a while", async () => {
    const onOpenChange = vi.fn();
    render(<Rated onOpenChange={onOpenChange} />);
    await press(thumb());
    fireEvent.click(chip("Too long"));
    await press(button("Send"));
    const thanks = screen.getByRole("group", { name: "Thank you, that helps." });
    expect(thanks).toHaveFocus();
    // The focus has it read already.
    expect(said()).toBe("");
    await pass(4500);
    expect(form()).toBeNull();
    expect(thumb()).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: "sent" });
  });

  it("says the thanks once to somebody who has gone on, and leaves the focus there", async () => {
    let arrive = () => {};
    render(<Rated onSubmit={() => new Promise<void>((resolve) => (arrive = resolve))} />);
    await press(thumb());
    fireEvent.click(chip("Too long"));
    await press(button("Send"));
    act(() => screen.getByRole("textbox", { name: "Message" }).focus());
    await act(async () => arrive());
    expect(said()).toBe("Thank you, that helps.");
    await pass(4500);
    expect(form()).toBeNull();
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
  });

  it("takes nobody away from what they are writing", async () => {
    const { rerender } = render(<Rated open={false} />);
    act(() => screen.getByRole("textbox", { name: "Message" }).focus());
    rerender(<Rated start="down" open />);
    await pass(400);
    expect(form()).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
  });

  it("asks about one thumb only", async () => {
    render(<Rated reasons={{ down: reasons }} />);
    await press(thumb("Good answer"));
    expect(form()).toBeNull();
    await press(thumb());
    expect(chip("Not correct")).toBeInTheDocument();
    await press(thumb("Good answer"));
    expect(form()).toBeNull();
  });

  it("stands in a popover, and gives the focus back from there", async () => {
    render(<Rated layout="popover" />);
    await press(thumb());
    expect(screen.getByText("What was wrong?")).toHaveFocus();
    fireEvent.keyDown(screen.getByText("What was wrong?"), { key: "Escape" });
    await pass(400);
    expect(form()).toBeNull();
    expect(thumb()).toHaveFocus();
  });

  it("isn't part of a form around it", async () => {
    const outer = vi.fn();
    render(
      <div onSubmit={outer}>
        <Rated layout="popover" />
      </div>,
    );
    await press(thumb());
    fireEvent.click(chip("Too long"));
    await press(button("Send"));
    expect(outer).not.toHaveBeenCalled();
  });

  it("counts near the limit only, and leaves the text box out", async () => {
    const { rerender } = render(<Rated maxLength={10} />);
    await press(thumb());
    expect(document.querySelector("[data-slot=character-count]")).toBeNull();
    const box = screen.getByRole("textbox", { name: /Anything/ });
    expect(box).not.toHaveAttribute("aria-describedby");
    write("12345678");
    expect(document.querySelector("[data-slot=character-count]")).toBeInTheDocument();
    expect(box).toHaveAccessibleDescription();
    rerender(<Rated note={false} disclosure="The chat is sent along." />);
    expect(screen.queryByRole("textbox", { name: /Anything/ })).toBeNull();
    expect(screen.getByText("The chat is sent along.")).toBeInTheDocument();
  });

  it("takes other words, a ref, a class and props", async () => {
    const ref = createRef<HTMLElement>();
    render(
      <AnswerFeedback
        ref={ref}
        rating="down"
        defaultOpen
        id="why"
        className="extra"
        size="sm"
        labels={{ down: "Was fehlt?" }}
        onSubmit={() => {}}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("form", { name: "Was fehlt?" }));
    expect(ref.current).toHaveAttribute("id", "why");
    expect(ref.current).toHaveClass("extra");
    expect(ref.current).toHaveAttribute("data-rating", "down");
    expect(button("Send")).toBeInTheDocument();
  });

  it("renders on a server", () => {
    expect(renderToString(<AnswerFeedback rating="down" onSubmit={() => {}} />)).not.toContain(
      "<form",
    );
    expect(
      renderToString(<AnswerFeedback rating="down" defaultOpen onSubmit={() => {}} />),
    ).toContain("What was wrong?");
  });

  it("has no accessibility faults", async () => {
    vi.useRealTimers();
    const { container } = render(<Rated start="down" defaultOpen disclosure="With the chat." />);
    await expectNoA11yViolations(container);
  });
});
