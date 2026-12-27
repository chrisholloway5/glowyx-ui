import { act, cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type FormEvent, type RefObject, StrictMode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useEnterToNext } from "./use-enter-to-next.js";

function Fields({
  last,
  onLast,
  enabled,
  onSubmit,
}: {
  last?: "submit" | "stay" | "first" | undefined;
  onLast?: ((event: KeyboardEvent) => void) | undefined;
  enabled?: boolean | undefined;
  onSubmit?: ((event: FormEvent<HTMLFormElement>) => void) | undefined;
} = {}) {
  const box = useRef<HTMLDivElement>(null);
  useEnterToNext(box, { last, onLast, enabled });
  return (
    <form data-testid="form" onSubmit={onSubmit}>
      <div ref={box}>
        <input aria-label="One" />
        <input aria-label="Two" />
        <input aria-label="Three" />
      </div>
      <button type="submit">Send</button>
    </form>
  );
}

/** Fields that answer Enter themselves: one takes it, and the list of the other closes. */
function Handled() {
  const box = useRef<HTMLDivElement>(null);
  useEnterToNext(box);
  const [isOpen, setIsOpen] = useState(true);
  return (
    <form>
      <div ref={box}>
        <input aria-label="One" onKeyDown={(event) => event.preventDefault()} />
        <input aria-label="Two" />
        <button
          type="button"
          role="combobox"
          aria-controls="none"
          aria-expanded={isOpen}
          onKeyDown={() => flushSync(() => setIsOpen(false))}
        >
          List
        </button>
        <input aria-label="Three" />
      </div>
    </form>
  );
}

/** A checkbox as many libraries make it: Enter sends the form, unless somebody has prevented that. */
function Marked({ onSubmit }: { onSubmit: (event: FormEvent) => void }) {
  const form = useRef<HTMLFormElement>(null);
  useEnterToNext(form);
  return (
    <form ref={form} onSubmit={onSubmit}>
      <input aria-label="One" />
      {/* biome-ignore lint/a11y/useSemanticElements: many libraries make theirs of a span */}
      <span
        role="checkbox"
        aria-checked="false"
        aria-label="Mark"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.defaultPrevented) return;
          event.preventDefault();
          form.current?.requestSubmit();
        }}
      />
      <input aria-label="Two" />
    </form>
  );
}

/** A textarea, a button and an open list between two fields. */
function Mixed() {
  const box = useRef<HTMLDivElement>(null);
  const pressed = vi.fn();
  useEnterToNext(box);
  return (
    <form>
      <div ref={box}>
        <input aria-label="One" />
        <textarea aria-label="Note" />
        <button type="button" onClick={pressed}>
          Press
        </button>
        <button type="button" role="combobox" aria-expanded="true" aria-label="List">
          Open
        </button>
        <input aria-label="Two" />
      </div>
    </form>
  );
}

/** Disabled and hidden fields, and two radios of one name. */
function Groups() {
  const box = useRef<HTMLDivElement>(null);
  useEnterToNext(box);
  return (
    <form>
      <div ref={box}>
        <input aria-label="One" />
        <input aria-label="Hidden" style={{ display: "none" }} />
        <input aria-label="Disabled" disabled />
        <input type="radio" aria-label="Red" name="colour" />
        <input type="radio" aria-label="Blue" name="colour" />
        <input aria-label="Two" />
      </div>
    </form>
  );
}

/** The hook goes away with its component, but the fields stay in the page. */
function Hooked({ target }: { target: RefObject<HTMLDivElement | null> }) {
  useEnterToNext(target);
  return null;
}

function Page({ show }: { show: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={ref}>
        <input aria-label="One" />
        <input aria-label="Two" />
      </div>
      {show && <Hooked target={ref} />}
    </>
  );
}

/** Suggestions of which none is chosen yet, and a field in a row that is open. */
function Loose() {
  const box = useRef<HTMLFormElement>(null);
  useEnterToNext(box);
  return (
    <form ref={box}>
      <input aria-label="One" role="combobox" aria-controls="none" aria-expanded="true" />
      <div role="treegrid">
        {/* biome-ignore lint/a11y/useSemanticElements: rows that open are made of any element. */}
        <div role="row" aria-expanded="true" tabIndex={-1}>
          <input aria-label="Two" />
        </div>
      </div>
      <input aria-label="Three" />
    </form>
  );
}

function Server() {
  const ref = useRef<HTMLDivElement>(null);
  useEnterToNext(ref);
  return null;
}

/** Presses Enter on `target`, with whatever the init says. */
function press(target: Element, init: KeyboardEventInit & { keyCode?: number } = {}) {
  const { keyCode, ...rest } = init;
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
    ...rest,
  });
  if (keyCode !== undefined) Object.defineProperty(event, "keyCode", { value: keyCode });
  return target.dispatchEvent(event);
}

const one = () => screen.getByRole<HTMLInputElement>("textbox", { name: "One" });
const two = () => screen.getByRole("textbox", { name: "Two" });
const three = () => screen.getByRole("textbox", { name: "Three" });

function Named({
  isDisabled,
  onSubmit,
}: {
  isDisabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  useEnterToNext(form);
  return (
    <form ref={form} onSubmit={onSubmit}>
      <input aria-label="One" />
      <button type="button">Help</button>
      <button type="submit" name="how" value="fast" disabled={isDisabled}>
        Send
      </button>
    </form>
  );
}

describe("useEnterToNext", () => {
  it("goes on, and back with Shift, and selects the text as Tab does", async () => {
    render(<Fields />);
    await userEvent.type(one(), "12");
    await userEvent.keyboard("{Enter}");
    expect(two()).toHaveFocus();
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(one()).toHaveFocus();
    expect(one().selectionStart).toBe(0);
    expect(one().selectionEnd).toBe(2);
  });

  it("sends the form after the last field", async () => {
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(<Fields onSubmit={onSubmit} />);
    act(() => three().focus());
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("sends it as its button does, and not with a button that is disabled", async () => {
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    const { rerender } = render(<Named isDisabled onSubmit={onSubmit} />);
    act(() => one().focus());
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(<Named isDisabled={false} onSubmit={onSubmit} />);
    await userEvent.keyboard("{Enter}");
    const sent = onSubmit.mock.lastCall?.[0].nativeEvent as unknown as SubmitEvent;
    expect(sent.submitter).toHaveTextContent("Send");
  });

  it("stays in the first field with Shift", async () => {
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(<Fields onSubmit={onSubmit} />);
    act(() => one().focus());
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(one()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("stays at the last field when last is stay", async () => {
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(<Fields last="stay" onSubmit={onSubmit} />);
    act(() => three().focus());
    await userEvent.keyboard("{Enter}");
    expect(three()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("begins again at the first field when last is first", async () => {
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(<Fields last="first" onSubmit={onSubmit} />);
    act(() => three().focus());
    await userEvent.keyboard("{Enter}");
    expect(one()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("runs onLast instead of last at the last field", async () => {
    const onLast = vi.fn();
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(<Fields onLast={onLast} onSubmit={onSubmit} />);
    act(() => three().focus());
    await userEvent.keyboard("{Enter}");
    expect(onLast).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("goes to a textarea and stays there, and leaves a button and an open list alone", async () => {
    render(<Mixed />);
    const note = screen.getByRole("textbox", { name: "Note" });
    act(() => one().focus());
    await userEvent.keyboard("{Enter}");
    expect(note).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(note).toHaveFocus();
    expect(note).toHaveValue("\n");

    const pressButton = screen.getByRole("button", { name: "Press" });
    act(() => pressButton.focus());
    await userEvent.keyboard("{Enter}");
    expect(pressButton).toHaveFocus();

    const list = screen.getByRole("combobox", { name: "List" });
    act(() => list.focus());
    await userEvent.keyboard("{Enter}");
    expect(list).toHaveFocus();
  });

  it("passes disabled and hidden fields, and takes radio buttons as one", async () => {
    render(<Groups />);
    act(() => one().focus());
    await userEvent.keyboard("{Enter}");
    const red = screen.getByRole("radio", { name: "Red" });
    expect(red).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(two()).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Blue" })).not.toHaveFocus();
  });

  it("leaves the Enter of a Japanese word alone, and a held key", async () => {
    render(<Fields />);
    act(() => one().focus());
    press(one(), { isComposing: true });
    expect(two()).not.toHaveFocus();
    press(one(), { keyCode: 229 });
    expect(two()).not.toHaveFocus();
    // Nor may the browser send the form for it.
    expect(press(one(), { repeat: true })).toBe(false);
    expect(two()).not.toHaveFocus();
    press(one(), { ctrlKey: true });
    expect(two()).not.toHaveFocus();
    press(one(), { altKey: true });
    expect(two()).not.toHaveFocus();
    press(one(), { metaKey: true });
    expect(two()).not.toHaveFocus();
  });

  it("leaves Enter to a field that answers it, and to a list that closes over it", async () => {
    render(<Handled />);
    act(() => one().focus());
    await userEvent.keyboard("{Enter}");
    expect(one()).toHaveFocus();
    const list = screen.getByRole("combobox");
    act(() => list.focus());
    await userEvent.keyboard("{Enter}");
    expect(list).toHaveFocus();
    expect(list).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{Enter}");
    expect(three()).toHaveFocus();
  });

  it("goes on from suggestions of which none is chosen, and out of a row that is open", async () => {
    render(<Loose />);
    act(() => screen.getByLabelText("One").focus());
    await userEvent.keyboard("{Enter}");
    expect(two()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(three()).toHaveFocus();
  });

  it("works in a shadow root", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const place = root.appendChild(document.createElement("div"));
    render(<Page show />, { container: place });
    const [first, second] = root.querySelectorAll("input");
    act(() => first?.focus());
    act(() => void press(first as Element, { composed: true }));
    expect(root.activeElement).toBe(second);
    cleanup();
    host.remove();
  });

  it("goes on from a checkbox that would send the form itself", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(<Marked onSubmit={onSubmit} />);
    act(() => screen.getByLabelText("One").focus());
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("checkbox")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByLabelText("Two")).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does nothing with enabled false", async () => {
    render(<Fields enabled={false} />);
    act(() => one().focus());
    await userEvent.keyboard("{Enter}");
    expect(two()).not.toHaveFocus();
  });

  it("leaves nothing behind after unmounting", async () => {
    const view = render(<Page show />);
    act(() => one().focus());
    view.rerender(<Page show={false} />);
    press(one());
    expect(two()).not.toHaveFocus();
  });

  it("works in StrictMode", async () => {
    render(
      <StrictMode>
        <Fields />
      </StrictMode>,
    );
    act(() => one().focus());
    await userEvent.keyboard("{Enter}");
    expect(two()).toHaveFocus();
  });

  it("does not throw on a server", () => {
    expect(() => renderToString(<Server />)).not.toThrow();
  });
});
