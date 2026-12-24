import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type FeedbackAnswer,
  FeedbackComment,
  FeedbackPrompt,
  FeedbackQuestion,
  FeedbackScale,
  FeedbackThanks,
  type FeedbackValue,
} from "./feedback-prompt.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const press = async (element: HTMLElement) => {
  // A press of a pointer says how often: a click without that comes from a key.
  fireEvent.click(element, { detail: 1 });
  await pass(0);
};
const radio = (name: string) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });
const box = () => screen.getByRole("textbox", { name: "What was missing?" });
const thanks = () => document.querySelector("[data-slot=feedback-thanks]");
/** What is said: the tags have a voice of their own. */
const voice = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((el) => el.textContent).join("");

const missing = (value: FeedbackValue) =>
  value === "down"
    ? {
        question: "What was missing?",
        tags: ["An example", { value: "old", label: "Out of date" }],
      }
    : null;

const Asked = () => <FeedbackPrompt rememberAs="help-install" />;

/** Answers that arrive when the test says so. */
function slow() {
  const calls: { answer: FeedbackAnswer; resolve: () => void; reject: () => void }[] = [];
  const onSubmit = (answer: FeedbackAnswer) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ answer, resolve, reject: () => reject(new Error("offline")) });
    });
  return { calls, onSubmit };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("FeedbackPrompt", () => {
  it("sends the first press at once, without a comment", async () => {
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <StrictMode>
        <FeedbackPrompt ref={ref} className="mt-8" {...{ onSubmit, onValueChange }} />
      </StrictMode>,
    );
    expect(ref.current).toHaveClass("mt-8");
    expect(screen.getByRole("radiogroup", { name: "Was this helpful?" })).toBeInTheDocument();
    expect(radio("Yes")).not.toBeChecked();
    expect(radio("No")).not.toBeChecked();
    expect(thanks()).toBeNull();

    await press(radio("Yes"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("up", expect.anything());
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      id: expect.stringMatching(/.{12,}/),
      value: "up",
      comment: "",
      tags: [],
    });
    expect(radio("Yes")).toBeChecked();
    // The buttons stay, so that the answer can be changed.
    expect(thanks()).toHaveTextContent("Thanks for your feedback.");
    await pass(600);
    expect(voice()).toBe("Thanks for your feedback.");
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("sends the comment as a second call with the same id, and thanks", async () => {
    const onSubmit = vi.fn();
    const { container } = render(<FeedbackPrompt followUp={missing} onSubmit={onSubmit} />);
    await press(radio("No"));
    expect(thanks()).toBeNull();
    // It is said, and the focus stays where it is.
    await pass(600);
    expect(voice()).toBe("What was missing?");
    expect(box()).not.toHaveFocus();
    fireEvent.change(box(), { target: { value: "  The price list.  " } });
    await press(screen.getByRole("checkbox", { name: "Out of date" }));
    button("Send").focus();
    await press(button("Send"));

    expect(onSubmit).toHaveBeenCalledTimes(2);
    const [[vote], [comment]] = onSubmit.mock.calls as [[FeedbackAnswer], [FeedbackAnswer]];
    expect(comment).toEqual({
      id: vote.id,
      value: "down",
      comment: "The price list.",
      tags: ["old"],
    });
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    // The button is gone, and the focus isn't lost with it.
    expect(thanks()).toHaveFocus();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("asks about the answer: nobody happy is asked what was missing", async () => {
    render(<FeedbackPrompt followUp={missing} />);
    await press(radio("No"));
    expect(box()).toBeInTheDocument();
    await press(radio("Yes"));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(thanks()).toBeInTheDocument();
  });

  it("changes the vote under the same id, and sends only the last of several", async () => {
    const { calls, onSubmit } = slow();
    render(<FeedbackPrompt onSubmit={onSubmit} />);
    await press(radio("Yes"));
    await press(radio("No"));
    await press(radio("Yes"));
    await press(radio("No"));
    expect(calls).toHaveLength(1);
    await act(async () => calls[0]?.resolve());
    expect(calls.map(({ answer }) => answer.value)).toEqual(["up", "down"]);
    expect(calls[1]?.answer.id).toBe(calls[0]?.answer.id);
    expect(thanks()).toBeNull();
    await act(async () => calls[1]?.resolve());
    expect(thanks()).toBeInTheDocument();
    // Another press on the same one is no other answer.
    await press(radio("No"));
    expect(calls).toHaveLength(2);
  });

  it("sends nothing more when somebody comes back to what is on its way", async () => {
    const { calls, onSubmit } = slow();
    render(<FeedbackPrompt onSubmit={onSubmit} />);
    await press(radio("Yes"));
    await press(radio("No"));
    await press(radio("Yes"));
    await act(async () => calls[0]?.resolve());
    expect(calls).toHaveLength(1);
    expect(thanks()).toBeInTheDocument();
  });

  it("keeps the vote after a failure, and tries again", async () => {
    const { calls, onSubmit } = slow();
    render(<FeedbackPrompt onSubmit={onSubmit} />);
    await press(radio("Yes"));
    await act(async () => calls[0]?.reject());
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't get through.");
    expect(radio("Yes")).toBeChecked();
    expect(thanks()).toBeNull();
    button("Try again").focus();
    await press(button("Try again"));
    expect(calls[1]?.answer).toEqual(calls[0]?.answer);
    // The one that was pressed is busy, and is still there.
    expect(button("Try again")).toHaveFocus();
    await act(async () => calls[1]?.resolve());
    expect(screen.queryByRole("button")).toBeNull();
    expect(radio("Yes")).toHaveFocus();
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    expect(thanks()).toBeInTheDocument();
  });

  it("keeps what was typed when the comment fails", async () => {
    const { calls, onSubmit } = slow();
    render(<FeedbackPrompt followUp={missing} onSubmit={onSubmit} />);
    await press(radio("No"));
    fireEvent.change(box(), { target: { value: "A picture." } });
    await press(screen.getByRole("checkbox", { name: "An example" }));
    // Before the vote has arrived: the comment waits for it.
    await press(button("Send"));
    expect(calls).toHaveLength(1);
    await act(async () => calls[0]?.resolve());
    expect(calls[1]?.answer).toMatchObject({ comment: "A picture.", tags: ["An example"] });
    // What is being sent stays as it is.
    await press(radio("Yes"));
    expect(radio("No")).toBeChecked();

    await act(async () => calls[1]?.reject());
    expect(box()).toHaveValue("A picture.");
    expect(screen.getByRole("checkbox", { name: "An example" })).toBeChecked();
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't get through.");
    fireEvent.change(box(), { target: { value: "A picture, please." } });
    await press(button("Try again"));
    expect(calls[2]?.answer).toMatchObject({ value: "down", comment: "A picture, please." });
    await act(async () => calls[2]?.resolve());
    expect(thanks()).toBeInTheDocument();
  });

  it("says nothing of a failure once a comment that failed is given up", async () => {
    const { calls, onSubmit } = slow();
    render(<FeedbackPrompt followUp={missing} onSubmit={onSubmit} />);
    await press(radio("No"));
    await act(async () => calls[0]?.resolve());
    fireEvent.change(box(), { target: { value: "A picture." } });
    await press(button("Send"));
    await act(async () => calls[1]?.reject());
    fireEvent.change(box(), { target: { value: "" } });
    await press(button("Try again"));
    expect(calls).toHaveLength(2);
    expect(thanks()).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("doesn't send an empty comment, and leaves the focus where the reader has gone", async () => {
    const onSubmit = vi.fn();
    render(
      <>
        <FeedbackPrompt followUp={missing} onSubmit={onSubmit} />
        <a href="#next">Next page</a>
      </>,
    );
    await press(radio("No"));
    screen.getByRole("link").focus();
    await press(button("Send"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(thanks()).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveFocus();
    await pass(600);
    expect(voice()).toBe("Thanks for your feedback.");
  });

  it("sends the comment with Ctrl and Enter, and not with Enter alone", async () => {
    const onSubmit = vi.fn();
    render(<FeedbackPrompt followUp={missing} onSubmit={onSubmit} />);
    await press(radio("No"));
    fireEvent.change(box(), { target: { value: "Dates" } });
    fireEvent.keyDown(box(), { key: "Enter" });
    await pass(0);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(box(), { key: "Enter", ctrlKey: true });
    await pass(0);
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("waits until the arrow keys have arrived, or the focus moves on", async () => {
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();
    const { unmount } = render(<FeedbackPrompt scale="faces" {...{ onSubmit, onValueChange }} />);
    expect(screen.getByRole("radiogroup", { name: "How was it?" })).toBeInTheDocument();
    const next = async (from: string) => {
      fireEvent.keyDown(radio(from), { key: "ArrowRight" });
      await pass(0);
    };
    act(() => radio("Very bad").focus());
    await next("Very bad");
    await next("Bad");
    await next("Okay");
    expect(onValueChange).toHaveBeenLastCalledWith(4, expect.anything());
    expect(onSubmit).not.toHaveBeenCalled();
    await pass(1000);
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: 4 }));

    await next("Good");
    fireEvent.blur(radio("Very good"));
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ value: 5 }));
    await pass(1000);
    expect(onSubmit).toHaveBeenCalledTimes(2);

    // A page that is left takes no answer with it.
    await next("Very good");
    unmount();
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ value: 1 }));
  });

  it("can be controlled, and an answer can be stopped", async () => {
    const onSubmit = vi.fn();
    const { rerender } = render(
      <FeedbackPrompt value={null} onSubmit={onSubmit} followUp={missing} />,
    );
    await press(radio("Yes"));
    expect(radio("Yes")).not.toBeChecked();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    rerender(<FeedbackPrompt value="down" onSubmit={onSubmit} followUp={missing} />);
    expect(radio("No")).toBeChecked();
    expect(box()).toBeInTheDocument();
    rerender(
      <FeedbackPrompt
        value="down"
        onSubmit={onSubmit}
        onValueChange={(_, details) => details.cancel()}
      />,
    );
    await press(radio("Yes"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("asks for a score from 0 to 10, with words for the ends", async () => {
    const onSubmit = vi.fn();
    const { container } = render(<FeedbackPrompt scale="score" onSubmit={onSubmit} />);
    const group = screen.getByRole("radiogroup", {
      name: "How likely are you to recommend us?",
    });
    expect(within(group).getAllByRole("radio")).toHaveLength(11);
    expect(within(group).queryByRole("radio", { checked: true })).toBeNull();
    expect(radio("10 Very likely")).toBeInTheDocument();
    await press(radio("0 Not likely"));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: 0 }));
    expect(thanks()).toBeInTheDocument();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("takes words in another language, and its parts in another order", async () => {
    render(
      <FeedbackPrompt
        question="War das hilfreich?"
        thanks="Danke!"
        labels={{ up: "Ja", down: "Nein", send: "Senden", placeholder: "Wenn Sie mögen" }}
        followUp={() => ({ question: "Was hat gefehlt?" })}
      >
        <FeedbackQuestion render={<h2 />} />
        <p>Wir lesen jede Antwort.</p>
        <FeedbackScale />
        <FeedbackComment className="max-w-sm" />
        <FeedbackThanks />
      </FeedbackPrompt>,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("War das hilfreich?");
    await press(radio("Nein"));
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "Wenn Sie mögen");
    await press(button("Senden"));
    expect(thanks()).toHaveTextContent("Danke!");
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Wir lesen jede Antwort.")).toBeInTheDocument();
  });

  it("still sends the answer when the scale has handlers of its own", async () => {
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();
    const onBlur = vi.fn();
    render(
      <FeedbackPrompt onSubmit={onSubmit}>
        <FeedbackQuestion />
        <FeedbackScale {...{ onValueChange, onBlur }} />
      </FeedbackPrompt>,
    );
    await press(radio("Yes"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("up", expect.anything());
    expect(onSubmit).toHaveBeenCalledTimes(1);

    act(() => radio("Yes").focus());
    fireEvent.keyDown(radio("Yes"), { key: "ArrowRight" });
    await pass(0);
    fireEvent.blur(radio("No"));
    expect(onBlur).toHaveBeenCalled();
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ value: "down" }));

    onValueChange.mockImplementation((_, details) => details.cancel());
    await press(radio("Yes"));
    expect(radio("No")).toBeChecked();
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("says so when a part stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<FeedbackQuestion />)).toThrow("must be inside a FeedbackPrompt");
  });
});

describe("FeedbackPrompt, remembered", () => {
  it("doesn't come back for 90 days after an answer", async () => {
    const first = render(<Asked />);
    await press(radio("Yes"));
    await pass(300);
    // It stays as long as the page does.
    expect(radio("Yes")).toBeChecked();
    first.unmount();

    const second = render(<Asked />);
    expect(screen.queryByRole("radio")).toBeNull();
    second.unmount();
    vi.setSystemTime(Date.now() + 91 * 86_400_000);
    render(<Asked />);
    expect(radio("Yes")).not.toBeChecked();
  });

  it("asks again when nothing got through", async () => {
    const first = render(
      <FeedbackPrompt rememberAs="help-install" onSubmit={() => Promise.reject(new Error())} />,
    );
    await press(radio("Yes"));
    await pass(300);
    first.unmount();
    render(<Asked />);
    expect(radio("Yes")).toBeInTheDocument();
  });

  it("holds its place on a server until it is known", () => {
    const html = renderToString(<Asked />);
    expect(html).toContain("Was this helpful?");
    expect(html).toMatch(/class="[^"]*\binvisible\b/);
    expect(renderToString(<FeedbackPrompt />)).not.toMatch(/\binvisible\b/);
  });
});

describe("FeedbackPrompt, floating", () => {
  const card = (name = "How was it?") => screen.queryByRole("region", { name });

  it("comes after its delay, and thanks before it goes", async () => {
    const onOpenChange = vi.fn();
    const { unmount } = render(
      <FeedbackPrompt
        layout="floating"
        scale="faces"
        delay={8}
        rememberAs="visit"
        onOpenChange={onOpenChange}
      />,
    );
    await pass(7000);
    expect(card()).toBeNull();
    await pass(2000);
    expect(card()).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "moment" }),
    );
    await press(radio("Good"));
    expect(card()).toContainElement(thanks() as HTMLElement);
    await pass(5500);
    expect(card()).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "answered" }),
    );
    unmount();
    render(<FeedbackPrompt layout="floating" scale="faces" delay={8} rememberAs="visit" />);
    await pass(20_000);
    expect(card()).toBeNull();
  });

  it("goes without a click, which would close what else is open", async () => {
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    render(<FeedbackPrompt layout="floating" defaultOpen onOpenChange={onOpenChange} />);
    await press(radio("Yes"));
    document.addEventListener("click", onClick, true);
    await pass(5500);
    document.removeEventListener("click", onClick, true);
    expect(card("Was this helpful?")).toBeNull();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, {
      reason: "answered",
      event: undefined,
    });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("takes closing for an answer", async () => {
    const onSubmit = vi.fn();
    const props = { layout: "floating", scale: "faces", rememberAs: "visit", onSubmit } as const;
    const { unmount } = render(<FeedbackPrompt {...props} defaultOpen />);
    await press(button("Close"));
    await pass(300);
    expect(card()).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
    unmount();
    render(<FeedbackPrompt {...props} defaultOpen />);
    await pass(300);
    expect(card()).toBeNull();
  });

  it("keeps its name when the question has given way to the thanks", async () => {
    const { container } = render(
      <FeedbackPrompt
        layout="floating"
        scale="faces"
        defaultOpen
        followUp={() => ({ question: "Why?" })}
      />,
    );
    await press(radio("Bad"));
    button("Send").focus();
    await press(button("Send"));
    expect(card("Thanks for your feedback.")).toBeInTheDocument();
    expect(thanks()).toHaveFocus();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});

describe("FeedbackScale", () => {
  it("is a form control with a name", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="helpful">
          <FieldLabel>Did the answer help?</FieldLabel>
          <FeedbackScale required />
          <FieldError match="valueMissing">Choose one.</FieldError>
        </Field>
        <Field name="mood">
          <FieldLabel>How do you feel?</FieldLabel>
          <FeedbackScale scale="faces" defaultValue={4} />
        </Field>
        <Field name="score">
          <FieldLabel>Would you come again?</FieldLabel>
          <FeedbackScale scale="score" defaultValue={0} />
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Start again</button>
      </Form>,
    );
    expect(screen.getByRole("radiogroup", { name: "Did the answer help?" })).toBeInTheDocument();
    // Each has its own name, and not the Field's.
    expect(radio("Yes")).toBeInTheDocument();
    await press(button("Save"));
    await pass(50);
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose one.")).toBeInTheDocument();

    await press(radio("No"));
    await press(radio("Very bad"));
    await press(button("Save"));
    await pass(50);
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ helpful: "down", mood: 1, score: 0 });

    await press(button("Start again"));
    await pass(50);
    expect(radio("No")).not.toBeChecked();
    expect(radio("Good")).toBeChecked();
  });

  it("can be looked at and not changed", async () => {
    const onValueChange = vi.fn();
    render(
      <>
        <FeedbackScale aria-label="One" readOnly defaultValue="up" onValueChange={onValueChange} />
        <FeedbackScale aria-label="Two" scale="faces" disabled onValueChange={onValueChange} />
      </>,
    );
    await press(radio("No"));
    await press(radio("Good"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(radio("Yes")).toBeChecked();
    expect(radio("Good")).toHaveAttribute("aria-disabled", "true");
  });

  it("can be controlled, and a change stopped", async () => {
    const onValueChange = vi.fn((_: FeedbackValue, details: { cancel: () => void }) =>
      details.cancel(),
    );
    const { rerender } = render(<FeedbackScale aria-label="One" onValueChange={onValueChange} />);
    await press(radio("Yes"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(radio("Yes")).not.toBeChecked();
    rerender(<FeedbackScale aria-label="One" value="down" />);
    expect(radio("No")).toBeChecked();
  });
});
