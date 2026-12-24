import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { OpinionScale, type OpinionScaleProps } from "./opinion-scale.js";

const radio = (name: string) => screen.getByRole("radio", { name });
const chosen = () =>
  screen
    .getAllByRole("radio")
    .filter((each) => each.getAttribute("aria-checked") === "true")
    .map((each) => each.getAttribute("data-value"));
const words = ["Never", "Rarely", "Sometimes", "Often", "Always"].map((label, i) => ({
  value: i + 1,
  label,
}));

afterEach(() => void vi.useRealTimers());

describe("OpinionScale", () => {
  it("has eleven steps, none of them chosen, and says what the ends mean", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <OpinionScale
        ref={ref}
        aria-label="Would you come back?"
        startLabel="Not likely"
        centerLabel="Perhaps"
        endLabel="Very likely"
      />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(11);
    expect(chosen()).toEqual([]);
    expect(radio("0 Not likely")).toBeInTheDocument();
    expect(radio("5 Perhaps")).toBeInTheDocument();
    expect(radio("10 Very likely")).toBeInTheDocument();
    expect(radio("7")).toBeInTheDocument();
    expect(ref.current).toHaveAttribute("role", "radiogroup");
    await expectNoA11yViolations(container);
  });

  it("chooses with a press, and keeps the step at another one", async () => {
    const onValueChange = vi.fn();
    render(<OpinionScale aria-label="Score" onValueChange={onValueChange} />);
    await userEvent.click(radio("7"));
    await userEvent.click(radio("7"));
    expect(chosen()).toEqual(["7"]);
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange.mock.lastCall).toMatchObject([7, { reason: "choose" }]);
  });

  it("can be taken back when it is clearable: by a press, and by keys", async () => {
    const onValueChange = vi.fn();
    render(<OpinionScale aria-label="Score" clearable onValueChange={onValueChange} />);
    await userEvent.click(radio("7"));
    await userEvent.click(radio("7"));
    expect(chosen()).toEqual([]);
    await userEvent.click(radio("3"));
    await userEvent.keyboard(" ");
    expect(chosen()).toEqual(["3"]);
    await userEvent.keyboard("{Backspace}");
    expect(chosen()).toEqual([]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([7, null, 3, null]);
  });

  it("goes along the scale with the arrow keys, and on to no opinion", async () => {
    render(<OpinionScale aria-label="Score" min={1} max={3} allowNone />);
    await userEvent.tab();
    expect(radio("1")).toHaveFocus();
    expect(chosen()).toEqual([]);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(chosen()).toEqual(["3"]);
    await userEvent.keyboard("{ArrowRight}");
    expect(chosen()).toEqual(["none"]);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  describe("digits", () => {
    const type = (key: string) =>
      act(async () => void fireEvent.keyDown(document.activeElement as Element, { key }));
    const pass = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
    const draw = (props?: OpinionScaleProps) => {
      vi.useFakeTimers();
      const onValueChange = vi.fn();
      render(<OpinionScale aria-label="Score" onValueChange={onValueChange} {...props} />);
      act(() => screen.getAllByRole("radio")[0]?.focus());
      return () => onValueChange.mock.calls.map(([value]) => value);
    };

    it("choose a step at once, and a 1 waits for a 0", async () => {
      const values = draw();
      await type("7");
      expect(values()).toEqual([7]);
      expect(radio("7")).toHaveFocus();
      await type("1");
      expect(radio("1")).toHaveFocus();
      expect(values()).toEqual([7]);
      await type("0");
      expect(values()).toEqual([7, 10]);
      await type("1");
      await pass(800);
      expect(values()).toEqual([7, 10, 1]);
      // A digit that can't follow begins anew.
      await type("1");
      await type("4");
      expect(values()).toEqual([7, 10, 1, 4]);
    });

    it("don't wait where nothing can follow, and leave what isn't on the scale", async () => {
      const values = draw({ min: 1, max: 5 });
      await type("9");
      expect(values()).toEqual([]);
      await type("1");
      expect(values()).toEqual([1]);
    });

    it("count when the focus leaves before the wait is over", async () => {
      const values = draw();
      await type("1");
      act(() => (document.activeElement as HTMLElement).blur());
      expect(values()).toEqual([1]);
    });

    it("do nothing while it is read-only", async () => {
      const values = draw({ readOnly: true, defaultValue: 3 });
      await type("7");
      await pass(800);
      expect(values()).toEqual([]);
      expect(chosen()).toEqual(["3"]);
    });
  });

  it("tells no opinion from no answer in a form", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="score">
          <FieldLabel>How was it?</FieldLabel>
          <OpinionScale required allowNone startLabel="Bad" />
          <FieldDescription>Only we see it.</FieldDescription>
          <FieldError match="valueMissing">Choose a number, or No opinion.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(screen.getByRole("radiogroup", { name: "How was it?" })).toHaveAccessibleDescription(
      "Only we see it.",
    );
    expect(radio("0 Bad")).toBeInTheDocument();
    const send = () => userEvent.click(screen.getByRole("button"));
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a number, or No opinion.")).toBeVisible();
    await userEvent.click(radio("No opinion"));
    await send();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ score: "none" });
    await userEvent.click(radio("0 Bad"));
    await send();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ score: 0 });
  });

  it("sends its number, and goes back to its default on reset", async () => {
    const { container } = render(
      <form>
        <OpinionScale aria-label="Score" name="score" defaultValue={4} />
        <OpinionScale aria-label="Other" name="other" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([["score", "4"]]);
    await userEvent.click(screen.getAllByRole("radio", { name: "9" })[0] as Element);
    expect([...new FormData(form)]).toEqual([["score", "9"]]);
    await act(async () => form.reset());
    expect(chosen()).toEqual(["4"]);
  });

  it("puts words in place of the numbers, and never in circles", async () => {
    const { container } = render(
      <OpinionScale aria-label="How often?" points={words} shape="circle" defaultValue={2} />,
    );
    expect(screen.getAllByRole("radio").map((each) => each.textContent)).toEqual(
      words.map(({ label }) => label),
    );
    expect(chosen()).toEqual(["2"]);
    expect(screen.getByRole("radiogroup")).toHaveAttribute("data-shape", "box");
    await expectNoA11yViolations(container);
  });

  it("keeps what its owner says, and an answer that is cancelled", async () => {
    const { rerender } = render(<OpinionScale aria-label="Score" value={2} />);
    await userEvent.click(radio("7"));
    expect(chosen()).toEqual(["2"]);
    rerender(<OpinionScale aria-label="Score" value={null} />);
    expect(chosen()).toEqual([]);
    rerender(
      <OpinionScale
        key="other"
        aria-label="Score"
        onValueChange={(_, details) => details.cancel()}
      />,
    );
    await userEvent.click(radio("7"));
    expect(chosen()).toEqual([]);
  });

  it("keeps its answer in a disabled Field, for the keys too", async () => {
    const onValueChange = vi.fn();
    render(
      <Field disabled>
        <OpinionScale aria-label="Score" clearable defaultValue={3} onValueChange={onValueChange} />
      </Field>,
    );
    await userEvent.click(radio("3"));
    act(() => radio("3").focus());
    fireEvent.keyDown(radio("3"), { key: "Backspace" });
    fireEvent.keyDown(radio("3"), { key: "7" });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(chosen()).toEqual(["3"]);
  });

  it("changes nothing while disabled, and draws on a server", async () => {
    const onValueChange = vi.fn();
    render(<OpinionScale aria-label="Score" disabled clearable onValueChange={onValueChange} />);
    await userEvent.click(radio("7"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(renderToString(<OpinionScale aria-label="Score" />)).toContain("radiogroup");
  });
});
