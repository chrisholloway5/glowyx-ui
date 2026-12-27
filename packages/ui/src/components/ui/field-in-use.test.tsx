import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { FieldInUse, type FieldInUseProps } from "./field-in-use.js";
import { Input } from "./input.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Textarea } from "./textarea.js";

const ben = { id: "ben", name: "Ben" };
const cleo = { id: "cleo", name: "Cleo" };

type Props = Partial<FieldInUseProps> & {
  text?: string;
  area?: boolean;
};

function App({ text, area, ...props }: Props) {
  const [own, setOwn] = useState("");
  const Control = area ? Textarea : Input;
  return (
    <>
      <FieldInUse {...props}>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Control value={text ?? own} onChange={(event) => setOwn(event.target.value)} />
          <FieldDescription>Shown in the list</FieldDescription>
        </Field>
      </FieldInUse>
      <button type="button">Elsewhere</button>
    </>
  );
}

/** What was refused, the app takes out of the field again. */
function Resets({ answer }: { answer: () => boolean }) {
  const [value, setValue] = useState("40");
  return (
    <FieldInUse
      onClaim={async () => {
        await new Promise((done) => setTimeout(done, 5));
        const yes = answer();
        if (!yes) {
          setValue("40");
          // The field may be back before the answer is.
          await new Promise((done) => setTimeout(done, 5));
        }
        return yes;
      }}
    >
      <Input aria-label="Title" value={value} onChange={(event) => setValue(event.target.value)} />
    </FieldInUse>
  );
}

/** Sending takes back what was switched on. */
function Sent({ onClaim }: { onClaim: () => void }) {
  const [isOn, setIsOn] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setIsOn(false);
      }}
    >
      <FieldInUse onClaim={onClaim}>
        <button type="submit" role="switch" aria-checked={isOn} onFocus={() => setIsOn(true)}>
          On
        </button>
      </FieldInUse>
    </form>
  );
}

const box = () => screen.getByRole("textbox", { name: "Title" }) as HTMLInputElement;
const root = () => document.querySelector("[data-slot=field-in-use]") as HTMLElement;
const said = () => root().querySelector("[data-slot=announcer]")?.textContent;

afterEach(() => vi.useRealTimers());

describe("FieldInUse", () => {
  it("claims once for ten keys and releases after a pause", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClaim = vi.fn();
    const onRelease = vi.fn();
    render(<App onClaim={onClaim} onRelease={onRelease} />);
    await user.type(box(), "Summer plan");
    expect(onClaim).toHaveBeenCalledTimes(1);
    expect(root()).toHaveAttribute("data-state", "mine");
    await passTime(19_000, 1000);
    await user.type(box(), "s");
    await passTime(19_000, 1000);
    expect(onRelease).not.toHaveBeenCalled();
    await passTime(2000, 500);
    expect(onRelease.mock.calls).toEqual([["pause"]]);
    expect(root()).toHaveAttribute("data-state", "free");
    await user.type(box(), "x");
    expect(onClaim).toHaveBeenCalledTimes(2);
  });

  it("takes its pause from releaseAfter", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onRelease = vi.fn();
    render(<App releaseAfter={500} onRelease={onRelease} />);
    await user.type(box(), "a");
    await passTime(600);
    expect(onRelease).toHaveBeenCalledWith("pause");
  });

  it("releases on leaving, and not for a window that loses the focus", async () => {
    const user = userEvent.setup();
    const onRelease = vi.fn();
    render(<App onRelease={onRelease} />);
    await user.click(box());
    await user.tab();
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(onRelease).not.toHaveBeenCalled();
    await user.click(box());
    await user.keyboard("a");
    // The window is left: the control is still the active element.
    fireEvent.focusOut(box());
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(onRelease).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    await waitFor(() => expect(onRelease.mock.calls).toEqual([["blur"]]));
  });

  it("releases on submit", async () => {
    const user = userEvent.setup();
    const onRelease = vi.fn();
    render(
      <form onSubmit={(event) => event.preventDefault()}>
        <App onRelease={onRelease} />
      </form>,
    );
    await user.type(box(), "a{Enter}");
    expect(onRelease.mock.calls[0]).toEqual(["submit"]);
  });

  it("releases on unmount once, also in strict mode, and not without a claim", async () => {
    const user = userEvent.setup();
    const onRelease = vi.fn();
    const first = render(
      <StrictMode>
        <App onRelease={onRelease} />
      </StrictMode>,
    );
    first.unmount();
    expect(onRelease).not.toHaveBeenCalled();
    const second = render(
      <StrictMode>
        <App onRelease={onRelease} />
      </StrictMode>,
    );
    await user.type(box(), "a");
    second.unmount();
    expect(onRelease.mock.calls).toEqual([["unmount"]]);
  });

  it("refused keeps the typed text and puts it back", async () => {
    const user = userEvent.setup();
    let answer: (yes: boolean) => void = () => {};
    const onClaim = vi.fn(() => new Promise<boolean>((done) => (answer = done)));
    const { rerender } = render(<App onClaim={onClaim} />);
    await user.type(box(), "Mine");
    expect(root()).toHaveAttribute("data-state", "claiming");
    await act(async () => answer(false));
    rerender(<App onClaim={onClaim} by={ben} text="Theirs" />);
    expect(box()).toHaveValue("Theirs");
    expect(root()).toHaveTextContent("What you typed: Mine");
    // Nothing to put it into while it is theirs.
    expect(screen.queryByRole("button", { name: "Put it back in" })).toBeNull();
    rerender(<App onClaim={onClaim} />);
    await user.click(screen.getByRole("button", { name: "Put it back in" }));
    expect(box()).toHaveValue("Mine");
    expect(box()).toHaveFocus();
    expect(onClaim).toHaveBeenCalledTimes(2);
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("keeps the text when the field becomes theirs while one types", async () => {
    const user = userEvent.setup();
    const onRelease = vi.fn();
    const { rerender } = render(<App onRelease={onRelease} />);
    await user.type(box(), "Mine");
    rerender(<App onRelease={onRelease} by={ben} text="Theirs" />);
    expect(root()).toHaveTextContent("What you typed: Mine");
    expect(onRelease).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Let it go" }));
    expect(root()).not.toHaveTextContent("What you typed:");
    expect(box()).toHaveFocus();
  });

  it("putting it back leads to the field, also where a press doesn't focus a button", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App />);
    await user.type(box(), "Mine");
    rerender(<App by={ben} text="Theirs" />);
    rerender(<App />);
    fireEvent.change(box(), { target: { value: "" } });
    act(() => box().blur());
    fireEvent.click(screen.getByRole("button", { name: "Put it back in" }));
    expect(box()).toHaveValue("Mine");
    expect(box()).toHaveFocus();
  });

  it("a late answer to an old claim refuses nothing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const answers: ((yes: boolean) => void)[] = [];
    const onClaim = () => new Promise<boolean>((done) => answers.push(done));
    render(<App onClaim={onClaim} releaseAfter={100} />);
    await user.type(box(), "a");
    await passTime(200);
    await user.type(box(), "b");
    await act(async () => answers[1]?.(true));
    await act(async () => answers[0]?.(false));
    expect(root()).not.toHaveTextContent("What you typed:");
    expect(root()).toHaveAttribute("data-state", "mine");
  });

  it("a claim that fails keeps the text", async () => {
    const user = userEvent.setup();
    render(<App onClaim={() => Promise.reject(new Error("offline"))} />);
    await user.type(box(), "a");
    await waitFor(() => expect(root()).toHaveTextContent("What you typed: a"));
    expect(root()).toHaveAttribute("data-state", "refused");
  });

  it("theirs is read-only, described, and keeps the focus", async () => {
    const user = userEvent.setup();
    const onClaim = vi.fn();
    const { rerender } = render(<App onClaim={onClaim} text="Plan" />);
    act(() => box().focus());
    rerender(<App onClaim={onClaim} text="Plan" by={ben} />);
    expect(box()).toHaveFocus();
    expect(box()).toHaveAttribute("aria-readonly", "true");
    expect(box()).toHaveAttribute("readonly");
    expect(box()).not.toBeDisabled();
    expect(box()).toHaveAccessibleDescription("Shown in the list Ben is editing this");
    await user.type(box(), "x");
    expect(box()).toHaveValue("Plan");
    expect(onClaim).not.toHaveBeenCalled();
    rerender(<App onClaim={onClaim} text="Plan" />);
    expect(box()).not.toHaveAttribute("aria-readonly");
    expect(box()).not.toHaveAttribute("readonly");
    expect(box()).toHaveAccessibleDescription("Shown in the list");
  });

  it("leaves a readOnly of the app as it was", () => {
    const draw = (by?: typeof ben) => (
      <FieldInUse by={by}>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input readOnly value="x" />
        </Field>
      </FieldInUse>
    );
    const { rerender } = render(draw(ben));
    rerender(draw());
    expect(box()).toHaveAttribute("readonly");
  });

  it("becoming free is said only when the focus is in the field", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<App by={ben} />);
    rerender(<App />);
    await passTime(1000);
    expect(said()).toBe("");
    rerender(<App by={ben} />);
    act(() => box().focus());
    rerender(<App />);
    await passTime(600);
    expect(said()).toBe("Ben is done, you can type");
    rerender(<App by={cleo} />);
    await passTime(600);
    expect(said()).toBe("Cleo is editing this");
  });

  it("asks for it once, and the focus goes to the field when the button goes", async () => {
    const user = userEvent.setup();
    const onAsk = vi.fn();
    const { rerender } = render(<App by={ben} onAsk={onAsk} />);
    await user.click(screen.getByRole("button", { name: "Ask for it" }));
    const asked = screen.getByRole("button", { name: "Asked" });
    expect(asked).toHaveFocus();
    await user.click(asked);
    expect(onAsk).toHaveBeenCalledTimes(1);
    // Another person has it now: they have not been asked.
    rerender(<App by={cleo} onAsk={onAsk} />);
    screen.getByRole("button", { name: "Ask for it" }).focus();
    rerender(<App onAsk={onAsk} />);
    expect(box()).toHaveFocus();
  });

  it("has no button to ask without onAsk", () => {
    render(<App by={ben} />);
    expect(screen.queryByRole("button", { name: "Ask for it" })).toBeNull();
  });

  it("says when theirs has been silent for a minute, and typing of theirs starts it anew", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<App by={ben} text="P" />);
    await passTime(50_000, 1000);
    rerender(<App by={ben} text="Pl" />);
    await passTime(50_000, 1000);
    expect(root()).toHaveTextContent("Ben is editing this");
    await passTime(11_000, 1000);
    expect(root()).toHaveTextContent("Ben has it but hasn’t typed for a minute");
    rerender(<App by={cleo} text="Pl" />);
    expect(root()).toHaveTextContent("Cleo is editing this");
  });

  it("the caret does not jump when their value comes", () => {
    const { rerender } = render(<App by={ben} text="Summer" />);
    act(() => box().focus());
    box().setSelectionRange(2, 4);
    fireEvent.keyUp(box(), { key: "ArrowRight" });
    rerender(<App by={ben} text="Summer plan" />);
    expect([box().selectionStart, box().selectionEnd]).toEqual([2, 4]);
    rerender(<App by={ben} text="S" />);
    expect([box().selectionStart, box().selectionEnd]).toEqual([1, 1]);
  });

  it("works with a Textarea", async () => {
    const user = userEvent.setup();
    const onClaim = vi.fn();
    const { rerender } = render(<App area onClaim={onClaim} />);
    await user.type(box(), "ab");
    expect(onClaim).toHaveBeenCalledTimes(1);
    rerender(<App area onClaim={onClaim} by={ben} />);
    expect(box()).toHaveAttribute("readonly");
  });

  it("works with a Select: claims on a change, and theirs does not open", async () => {
    const user = userEvent.setup();
    const onClaim = vi.fn();
    const onValueChange = vi.fn();
    const draw = (by?: typeof ben) => (
      <FieldInUse by={by} onClaim={onClaim}>
        <Field>
          <FieldLabel nativeLabel={false} render={<div />}>
            Size
          </FieldLabel>
          <Select defaultValue="s" onValueChange={onValueChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="s">Small</SelectItem>
              <SelectItem value="l">Large</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </FieldInUse>
    );
    const { rerender } = render(draw(ben));
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("aria-readonly", "true");
    await user.click(trigger);
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}{ArrowDown} ");
    expect(screen.queryByRole("listbox")).toBeNull();
    await user.keyboard("l");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onClaim).not.toHaveBeenCalled();
    await user.tab();
    expect(trigger).not.toHaveFocus();
    rerender(draw());
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Large" }));
    expect(onClaim).toHaveBeenCalledTimes(1);
  });

  it("keeps the app's own handlers and name", async () => {
    const user = userEvent.setup();
    const heard = {
      onFocus: vi.fn(),
      onKeyDown: vi.fn(),
      onBlur: vi.fn(),
      onClickCapture: vi.fn(),
    };
    const onClaim = vi.fn();
    render(<App {...heard} onInput={onClaim} aria-label="The title" />);
    await user.type(box(), "a");
    await user.tab();
    for (const handler of Object.values(heard)) expect(handler).toHaveBeenCalled();
    expect(onClaim).toHaveBeenCalled();
    expect(root()).toHaveAttribute("aria-label", "The title");
  });

  it("a check box that is theirs is not ticked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <FieldInUse by={ben}>
        <label>
          <input type="checkbox" onChange={onChange} />
          Sent
        </label>
      </FieldInUse>,
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByText("Sent"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a yes that comes after the field was let go claims nothing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    let answer: (yes: boolean) => void = () => {};
    const onClaim = () => new Promise<boolean>((done) => (answer = done));
    render(<App onClaim={onClaim} releaseAfter={100} />);
    await user.type(box(), "a");
    await passTime(200);
    await act(async () => answer(true));
    expect(root()).toHaveAttribute("data-state", "free");
  });

  it("keeps no text of what was accepted and let go before they came", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App />);
    await user.type(box(), "Mine");
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    await act(() => new Promise((done) => setTimeout(done, 20)));
    rerender(<App by={ben} />);
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("an open Select keeps the claim, and a refused one has nothing to put back", async () => {
    const user = userEvent.setup();
    let answer: (yes: boolean) => void = () => {};
    const onRelease = vi.fn();
    const draw = (by?: typeof ben) => (
      <FieldInUse
        by={by}
        onRelease={onRelease}
        onClaim={() => new Promise<boolean>((done) => (answer = done))}
      >
        <Field>
          <Select defaultValue="s">
            <SelectTrigger aria-label="Size">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="s">Small</SelectItem>
              <SelectItem value="l">Large</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </FieldInUse>
    );
    const { rerender } = render(draw());
    act(() => screen.getByRole("combobox").focus());
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(onRelease).not.toHaveBeenCalled();
    await act(async () => answer(false));
    expect(root()).toHaveAttribute("data-state", "free");
    expect(root()).not.toHaveTextContent("What you typed:");
    await user.keyboard("{Escape}");
    rerender(draw(ben));
    rerender(draw());
    expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-readonly");
  });

  it("describes a control whose description comes later", async () => {
    const draw = (hint: boolean) => (
      <FieldInUse by={ben}>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input value="" readOnly />
          {hint && <FieldDescription>Late hint</FieldDescription>}
        </Field>
      </FieldInUse>
    );
    const { rerender } = render(draw(false));
    rerender(draw(true));
    await waitFor(() => expect(box()).toHaveAccessibleDescription("Late hint Ben is editing this"));
  });

  it("leaves the caret of a field without the focus alone, and is editing again after silence", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<App by={ben} text="Summer" />);
    box().setSelectionRange(2, 4);
    fireEvent.keyUp(box());
    rerender(<App by={ben} text="Summer plan" />);
    expect(box().selectionStart).toBe(11);
    await passTime(61_000, 1000);
    expect(root()).toHaveTextContent("hasn’t typed");
    rerender(<App by={ben} text="Summer plans" />);
    expect(root()).toHaveTextContent("Ben is editing this");
  });

  it("says who became free by the name they had", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<App by={ben} />);
    act(() => box().focus());
    rerender(<App by={cleo} />);
    await passTime(600);
    rerender(<App />);
    await passTime(600);
    expect(said()).toBe("Cleo is done, you can type");
  });

  it("takes no text that comes past the lock, and keeps it beside", async () => {
    const user = userEvent.setup();
    const onClaim = vi.fn();
    const changed = vi.fn();
    const draw = (by?: typeof ben, uncontrolled = false, isTold = false) => {
      const field = (
        <Input
          aria-label="Title"
          {...(uncontrolled ? { defaultValue: "Plan" } : { value: "Plan" })}
          onChange={changed}
          onInput={changed}
        />
      );
      return (
        <FieldInUse by={by} onClaim={onClaim}>
          {isTold ? () => field : field}
        </FieldInUse>
      );
    };
    // The end of a word of an input method, dictation, a password manager.
    const dictate = (text: string) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      set?.call(box(), text);
      fireEvent.input(box(), { inputType: "insertCompositionText" });
    };
    for (const [uncontrolled, isTold] of [
      [false, false],
      [true, false],
      [true, true],
    ]) {
      const view = render(draw(ben, uncontrolled, isTold));
      dictate("Planning");
      expect(box()).toHaveValue("Plan");
      expect(changed).not.toHaveBeenCalled();
      expect(onClaim).not.toHaveBeenCalled();
      expect(root()).toHaveTextContent("What you typed: Planning");
      const rows = () => root().querySelectorAll("[data-slot=field-in-use-kept]");
      // The next words of the same, and then other ones.
      dictate("Planning it");
      expect(rows()).toHaveLength(1);
      dictate("Planted");
      expect(rows()).toHaveLength(2);
      expect(root()).toHaveTextContent("What you typed: Planning it");
      for (let left = 2; left > 0; left -= 1) {
        await user.click(screen.getAllByRole("button", { name: "Let it go" })[0] as HTMLElement);
      }
      expect(rows()).toHaveLength(0);
      view.unmount();
    }
  });

  it("takes back a step that comes past the lock, as from a screen reader", () => {
    const changed = vi.fn();
    render(
      <FieldInUse by={ben}>
        <input type="range" aria-label="Volume" defaultValue={5} max={10} onInput={changed} />
      </FieldInUse>,
    );
    const slider = screen.getByRole("slider") as HTMLInputElement;
    slider.value = "9";
    fireEvent.input(slider);
    expect(slider).toHaveValue("5");
    expect(changed).not.toHaveBeenCalled();
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("says a false that comes at once is a refusal, and no answer is none", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App onClaim={() => false} />);
    await user.type(box(), "a");
    expect(root()).toHaveTextContent("What you typed: a");
    unmount();
    render(<App onClaim={async () => {}} />);
    await user.type(box(), "b");
    await act(async () => {});
    expect(root()).toHaveAttribute("data-state", "mine");
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("what was let go doesn't come back with a late refusal", async () => {
    const user = userEvent.setup();
    let answer: (yes: boolean) => void = () => {};
    const onClaim = () => new Promise<boolean>((done) => (answer = done));
    const { rerender } = render(<App onClaim={onClaim} />);
    await user.type(box(), "Mine");
    rerender(<App onClaim={onClaim} by={ben} />);
    await user.click(screen.getByRole("button", { name: "Let it go" }));
    await act(async () => answer(false));
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("keeps what was typed without an answer, also when it was let go before they came", async () => {
    const user = userEvent.setup();
    const onClaim = () => new Promise<boolean>(() => {});
    const { rerender } = render(<App onClaim={onClaim} />);
    await user.type(box(), "Mine");
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    await act(() => new Promise((done) => setTimeout(done, 20)));
    rerender(<App onClaim={onClaim} by={ben} text="Theirs" />);
    expect(root()).toHaveTextContent("What you typed: Mine");
  });

  it("a second refusal doesn't take the place of the first", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App onClaim={() => Promise.resolve(false)} />);
    await user.type(box(), "Mine");
    await waitFor(() => expect(root()).toHaveTextContent("What you typed: Mine"));
    await user.clear(box());
    await user.type(box(), "Other");
    await waitFor(() => expect(root()).toHaveTextContent("Other"));
    expect(root()).toHaveTextContent("Mine");
    rerender(<App />);
    const [first, second] = screen.getAllByRole("button", { name: "Put it back in" });
    expect(first).toHaveAccessibleDescription("What you typed: Mine");
    expect(second).toHaveAccessibleDescription(/Other/);
    await user.click(first as HTMLElement);
    expect(box()).toHaveValue("Mine");
    // What stood there was typed too.
    expect(root()).toHaveTextContent("Other");
  });

  it("a text that is typed on is kept once, as it is in the end", async () => {
    const user = userEvent.setup();
    render(<App onClaim={() => Promise.resolve(false)} />);
    await user.type(box(), "Mine and more");
    await waitFor(() => expect(root()).toHaveTextContent("What you typed: Mine and more"));
    expect(screen.getAllByRole("button", { name: "Let it go" })).toHaveLength(1);
  });

  it("an accepted text doesn't take away one that was refused before it", async () => {
    const user = userEvent.setup();
    const answers = [false, true];
    render(<Resets answer={() => answers.shift() ?? true} />);
    await user.type(box(), "7");
    await waitFor(() => expect(root()).toHaveTextContent("What you typed: 407"));
    expect(box()).toHaveValue("40");
    await user.type(box(), "9");
    await waitFor(() => expect(root()).toHaveAttribute("data-state", "refused"));
    expect(box()).toHaveValue("409");
    expect(root()).toHaveTextContent("What you typed: 407");
  });

  it("what is written into the search of a popup is not a text of the field", () => {
    const onClaim = vi.fn();
    const draw = (by?: typeof ben) => (
      <FieldInUse by={by} onClaim={onClaim}>
        <div>
          <Input aria-label="Title" defaultValue="Plan" />
          {createPortal(<input aria-label="Search" />, document.body)}
        </div>
      </FieldInUse>
    );
    const { rerender } = render(draw());
    const search = screen.getByRole("textbox", { name: "Search" });
    fireEvent.input(search, { target: { value: "ap" } });
    expect(onClaim).not.toHaveBeenCalled();
    rerender(draw(ben));
    fireEvent.input(search, { target: { value: "app" } });
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("says that the text is kept, to somebody who can't see it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { rerender } = render(<App />);
    await user.type(box(), "Mine");
    rerender(<App by={ben} text="Theirs" />);
    await passTime(300);
    expect(said()).toBe("Ben is editing this. What you typed is kept below the field");
  });

  it("the caret stays when their last value comes with the field", () => {
    const { rerender } = render(<App by={ben} text="Summer" />);
    act(() => box().focus());
    box().setSelectionRange(2, 2);
    fireEvent.keyUp(box());
    rerender(<App text="Summer plan" />);
    expect(box().selectionStart).toBe(2);
  });

  it("gives back a readOnly and an aria-readonly that the app has set meanwhile", async () => {
    const draw = (by: typeof ben | undefined, readOnly: boolean) => (
      <FieldInUse by={by}>
        <Input aria-label="Title" value="x" readOnly={readOnly} onChange={() => {}} />
      </FieldInUse>
    );
    const { rerender } = render(draw(ben, false));
    rerender(draw(ben, true));
    await act(async () => {});
    rerender(draw(undefined, true));
    expect(box()).toHaveAttribute("readonly");
    rerender(draw(ben, true));
    rerender(draw(undefined, true));
    rerender(draw(undefined, false));
    await act(async () => {});
    expect(box()).not.toHaveAttribute("readonly");
    expect(box()).not.toHaveAttribute("aria-readonly");
  });

  it("holds without an end when it is told to", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onRelease = vi.fn();
    render(<App releaseAfter={Number.POSITIVE_INFINITY} onRelease={onRelease} />);
    await user.type(box(), "a");
    await passTime(60_000, 10_000);
    expect(onRelease).not.toHaveBeenCalled();
  });

  it("a control that knows readOnly itself is told so, and is left alone otherwise", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onClaim = vi.fn();
    const draw = (by?: typeof ben) => (
      <FieldInUse by={by} onClaim={onClaim}>
        {({ readOnly }) => (
          <Field>
            <Select readOnly={readOnly} defaultValue="s" onValueChange={onValueChange}>
              <SelectTrigger aria-label="Size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="s">Small</SelectItem>
                <SelectItem value="l">Large</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        )}
      </FieldInUse>
    );
    const { rerender } = render(draw(ben));
    const size = screen.getByRole("combobox");
    expect(size).toHaveAttribute("aria-readonly", "true");
    expect(size).toHaveAccessibleDescription("Ben is editing this");
    // It may be opened, to see what there is to choose, and nothing can be chosen.
    await user.click(size);
    await user.click(await screen.findByRole("option", { name: "Large" }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    rerender(draw());
    expect(size).not.toHaveAttribute("aria-readonly", "true");
    act(() => size.focus());
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    expect(onClaim).not.toHaveBeenCalled();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange.mock.calls.map(([next]) => next)).toEqual(["l"]);
    expect(onClaim).toHaveBeenCalledTimes(1);
  });

  it("a key that types does nothing else in a text that takes none", () => {
    for (const isTold of [false, true]) {
      const field = <Input aria-label="Title" defaultValue="Plan" />;
      const { unmount } = render(<FieldInUse by={ben}>{isTold ? () => field : field}</FieldInUse>);
      // Some browsers go back a page, or scroll it, for these.
      for (const key of ["Backspace", " ", "a"]) {
        expect(fireEvent.keyDown(box(), { key })).toBe(false);
      }
      for (const key of ["ArrowLeft", "End", "Enter"]) {
        expect(fireEvent.keyDown(box(), { key })).toBe(true);
      }
      expect(fireEvent.keyDown(box(), { key: "c", ctrlKey: true })).toBe(true);
      unmount();
    }
  });

  it("leaves the keys of the browser and a link in the field alone", async () => {
    const user = userEvent.setup();
    const pressed = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <FieldInUse by={ben}>
        <div>
          <input type="checkbox" aria-label="Sent" />
          <a href="/help" onClick={pressed}>
            Help
          </a>
        </div>
      </FieldInUse>,
    );
    await user.click(screen.getByRole("link"));
    expect(pressed).toHaveBeenCalledTimes(1);
    const box = screen.getByRole("checkbox");
    for (const key of ["F5", "Tab", "Escape", "ContextMenu"]) {
      expect(fireEvent.keyDown(box, { key })).toBe(true);
    }
    expect(fireEvent.keyDown(box, { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(fireEvent.keyDown(box, { key: "s", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(box, { key: " " })).toBe(false);
    expect(fireEvent.keyDown(box, { key: "ArrowDown", altKey: true })).toBe(false);
  });

  it("a refused tick keeps no text, and what the app then resets claims nothing", async () => {
    const onClaim = vi.fn(() => false);
    render(
      <FieldInUse onClaim={onClaim}>
        <input type="checkbox" aria-label="Sent" />
      </FieldInUse>,
    );
    await userEvent.setup().click(screen.getByRole("checkbox"));
    await waitFor(() => expect(onClaim).toHaveBeenCalledTimes(1));
    expect(document.querySelector("[data-slot=field-in-use-kept]")).toBeNull();
  });

  it("a value that the app sets anew after sending is no change of one's own", async () => {
    const user = userEvent.setup();
    const onClaim = vi.fn();
    render(<Sent onClaim={onClaim} />);
    await user.click(screen.getByRole("switch"));
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
    expect(onClaim).toHaveBeenCalledTimes(1);
  });

  it("without an answer the text is kept once, for the first who comes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App onClaim={() => new Promise(() => {})} />);
    await user.type(box(), "Mine");
    rerender(<App by={ben} text="Theirs" />);
    await user.click(screen.getByRole("button", { name: "Let it go" }));
    rerender(<App text="Theirs" />);
    expect(root()).toHaveAttribute("data-state", "free");
    rerender(<App by={{ id: "cem", name: "Cem" }} text="Theirs" />);
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("a refused text that is typed on and then taken is kept no longer", async () => {
    const user = userEvent.setup();
    const answers = [false, true];
    render(<App onClaim={() => answers.shift()} />);
    await user.type(box(), "a");
    expect(root()).toHaveTextContent("What you typed: a");
    await user.type(box(), "b");
    expect(box()).toHaveValue("ab");
    expect(root()).not.toHaveTextContent("What you typed:");
  });

  it("a text of an earlier turn stays, though one goes on from the same words", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App onClaim={() => new Promise(() => {})} />);
    await user.type(box(), "Mine");
    rerender(<App by={ben} onClaim={() => false} />);
    rerender(<App onClaim={() => false} />);
    await user.type(box(), "{Backspace}");
    const rows = () => [...root().querySelectorAll("bdi")].map((row) => row.textContent);
    await waitFor(() => expect(rows()).toEqual(["Mine", "Min"]));
  });

  it("a drag that lasts is one's own, but not while the field is somebody else's", async () => {
    const onClaim = vi.fn();
    const draw = (now: number, by?: typeof ben) => (
      <FieldInUse by={by} onClaim={onClaim}>
        {/* biome-ignore lint/a11y/useFocusableInteractive: only its value counts here */}
        <span role="slider" aria-label="Volume" aria-valuenow={now} />
      </FieldInUse>
    );
    const { rerender } = render(draw(1, ben));
    vi.spyOn(root(), "matches").mockImplementation((selector) => selector === ":active");
    rerender(draw(2, ben));
    await act(async () => {});
    expect(onClaim).not.toHaveBeenCalled();
    rerender(draw(2));
    rerender(draw(3));
    await waitFor(() => expect(onClaim).toHaveBeenCalledTimes(1));
  });

  it("their value moves no caret of a text, and asks none of what has none", () => {
    const { rerender } = render(<App />);
    fireEvent.change(box(), { target: { value: "Sum" } });
    act(() => box().focus());
    box().setSelectionRange(1, 1);
    fireEvent.keyUp(box());
    rerender(<App by={ben} text="Summer" />);
    expect(box().selectionStart).toBe(1);
    // On its way, before the key has come up again.
    box().setSelectionRange(3, 3);
    rerender(<App by={ben} text="Summer" size="sm" />);
    expect(box().selectionStart).toBe(3);

    const draw = (value: string, by?: typeof ben) => (
      <FieldInUse by={by}>
        {value.length > 1 ? (
          <button type="button" role="combobox" aria-expanded="false" aria-controls="none">
            {value}
          </button>
        ) : (
          <input type="number" aria-label="Copies" value={value} onChange={() => {}} />
        )}
      </FieldInUse>
    );
    const other = render(draw("1"));
    const copies = screen.getByRole("spinbutton");
    act(() => copies.focus());
    fireEvent.keyUp(copies);
    other.rerender(draw("2", ben));
    expect(copies).toHaveFocus();
    other.rerender(draw("Small", ben));
    act(() => screen.getByRole("combobox").focus());
    other.rerender(draw("Large", ben));
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("a choice of theirs begins the silent minute anew too", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const draw = (value: string) => (
      <FieldInUse by={ben}>
        <button type="button" role="combobox" aria-expanded="false" aria-controls="none">
          {value}
        </button>
      </FieldInUse>
    );
    const { rerender } = render(draw("Small"));
    await passTime(40_000, 10_000);
    rerender(draw("Large"));
    await passTime(40_000, 10_000);
    expect(root()).toHaveTextContent("Ben is editing this");
    await passTime(30_000, 10_000);
    expect(root()).not.toHaveTextContent("Ben is editing this");
  });

  it("keeps the claim while a popup of the field has the focus, and stands a field without a control", async () => {
    const user = userEvent.setup();
    const onRelease = vi.fn();
    const draw = (isOpen: boolean) => (
      <>
        <FieldInUse onRelease={onRelease}>
          <Input aria-label="Title" role="combobox" aria-expanded={isOpen} aria-controls="none" />
        </FieldInUse>
        <FieldInUse>
          <p>Loading</p>
        </FieldInUse>
        <button type="button">Elsewhere</button>
      </>
    );
    const { rerender } = render(draw(true));
    await user.type(screen.getByRole("combobox"), "a");
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(onRelease).not.toHaveBeenCalled();
    rerender(draw(false));
    await user.click(screen.getByText("Loading"));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    await waitFor(() => expect(onRelease.mock.calls).toEqual([["blur"]]));
  });

  it("the same person who comes back can be asked again", async () => {
    const user = userEvent.setup();
    const onAsk = vi.fn();
    const { rerender } = render(<App by={ben} onAsk={onAsk} />);
    const ask = () => root().querySelector("button") as HTMLElement;
    await user.click(ask());
    expect(ask()).toHaveAttribute("aria-disabled", "true");
    rerender(<App onAsk={onAsk} />);
    rerender(<App by={ben} onAsk={onAsk} />);
    await user.click(ask());
    expect(onAsk).toHaveBeenCalledTimes(2);
  });

  it("a value that comes while one goes through with Tab is not one's own", async () => {
    const onClaim = vi.fn();
    const draw = (isOn: boolean) => (
      <FieldInUse onClaim={onClaim}>
        <button type="button" role="switch" aria-checked={isOn}>
          On
        </button>
      </FieldInUse>
    );
    const { rerender } = render(draw(false));
    fireEvent.keyUp(screen.getByRole("switch"), { key: "Tab" });
    rerender(draw(true));
    await act(async () => {});
    expect(onClaim).not.toHaveBeenCalled();
    fireEvent.keyUp(screen.getByRole("switch"), { key: " " });
    rerender(draw(false));
    await waitFor(() => expect(onClaim).toHaveBeenCalledTimes(1));
  });

  it("what is told by itself is left to the app, also what is no text", () => {
    const onChange = vi.fn();
    render(
      <FieldInUse by={ben}>
        {({ readOnly }) => (
          <input
            type="checkbox"
            aria-label="Sent"
            aria-readonly={readOnly}
            checked={false}
            onChange={onChange}
          />
        )}
      </FieldInUse>,
    );
    fireEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("uses its words", () => {
    render(<App by={ben} labels={{ editing: (name) => `${name} schreibt` }} />);
    expect(root()).toHaveTextContent("Ben schreibt");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <FieldInUse ref={ref} className="opacity-50">
        <Input aria-label="Title" />
      </FieldInUse>,
    );
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<App by={ben} />)).toContain("Ben is editing this");
  });

  it("has no axe violations", async () => {
    render(<App by={ben} onAsk={() => {}} />);
    await expectNoA11yViolations(document.body);
  });
});
