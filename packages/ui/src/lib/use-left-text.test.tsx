import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useLeftText } from "./use-left-text.js";

function Box({ take }: { take: () => void }): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  return (
    <form aria-label="Mail">
      <div {...useLeftText(input, take)}>
        <input ref={input} aria-label="To" />
        <button type="button">Inside</button>
      </div>
      <button type="button">After</button>
    </form>
  );
}

describe("useLeftText", () => {
  it("takes the text when the focus leaves, and not when it goes to a neighbour", () => {
    const take = vi.fn();
    render(<Box take={take} />);
    screen.getByRole("textbox").focus();
    screen.getByRole("button", { name: "Inside" }).focus();
    expect(take).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "After" }).focus();
    expect(take).toHaveBeenCalledTimes(1);
    // To nothing at all, as with a tap beside it.
    screen.getByRole("textbox").focus();
    screen.getByRole("textbox").blur();
    expect(take).toHaveBeenCalledTimes(2);
  });

  it("waits for the end of a press, and forgets it when the focus comes back", () => {
    const take = vi.fn();
    render(<Box take={take} />);
    const after = screen.getByRole("button", { name: "After" });
    screen.getByRole("textbox").focus();
    fireEvent.mouseDown(after);
    after.focus();
    expect(take).not.toHaveBeenCalled();
    fireEvent.click(after);
    expect(take).toHaveBeenCalledTimes(1);
    screen.getByRole("textbox").focus();
    fireEvent.mouseDown(after);
    after.focus();
    screen.getByRole("textbox").focus();
    fireEvent.click(after);
    expect(take).toHaveBeenCalledTimes(1);
  });

  it("takes the text at the end of a press that ends elsewhere", async () => {
    vi.useFakeTimers();
    const take = vi.fn();
    render(<Box take={take} />);
    const after = screen.getByRole("button", { name: "After" });
    screen.getByRole("textbox").focus();
    fireEvent.mouseDown(after);
    after.focus();
    fireEvent.mouseUp(document.body);
    expect(take).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(take).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it.each(["drop", "dragEnd"] as const)(
    "takes the text after a %s, which no click follows",
    (end) => {
      vi.useFakeTimers();
      const take = vi.fn();
      render(<Box take={take} />);
      const after = screen.getByRole("button", { name: "After" });
      screen.getByRole("textbox").focus();
      fireEvent.mouseDown(after);
      after.focus();
      fireEvent[end](after);
      vi.runAllTimers();
      expect(take).toHaveBeenCalledTimes(1);
      // The press is over: what leaves now leaves at once.
      screen.getByRole("textbox").focus();
      after.focus();
      expect(take).toHaveBeenCalledTimes(2);
      vi.useRealTimers();
    },
  );

  it("takes it once for a press, and says whether the focus has gone", () => {
    vi.useFakeTimers();
    const take = vi.fn();
    render(<Box take={take} />);
    const after = screen.getByRole("button", { name: "After" });
    screen.getByRole("textbox").focus();
    fireEvent.mouseDown(after);
    after.focus();
    fireEvent.mouseUp(after);
    fireEvent.click(after);
    vi.runAllTimers();
    fireEvent.click(after);
    expect(take.mock.calls).toEqual([[true, expect.any(Event)]]);
    fireEvent.submit(screen.getByRole("form"));
    expect(take).toHaveBeenLastCalledWith(false, expect.any(Event));
    vi.useRealTimers();
  });

  it("keeps the text while another window is in front, and lets go of the page", () => {
    const take = vi.fn();
    const { unmount } = render(<Box take={take} />);
    const input = screen.getByRole("textbox");
    input.focus();
    // The browser leaves the focus where it was.
    fireEvent.blur(input);
    expect(take).not.toHaveBeenCalled();
    const off = vi.spyOn(document, "removeEventListener");
    unmount();
    const events = off.mock.calls.filter(([, , capture]) => capture === true).map(([name]) => name);
    expect(events).toEqual(
      expect.arrayContaining(["mousedown", "mouseup", "click", "drop", "dragend", "submit"]),
    );
    off.mockRestore();
  });

  it("takes the text before its own form is sent, and not for another one", () => {
    const take = vi.fn();
    render(
      <>
        <Box take={take} />
        <form aria-label="Other" />
      </>,
    );
    fireEvent.submit(screen.getByRole("form", { name: "Other" }));
    expect(take).not.toHaveBeenCalled();
    fireEvent.submit(screen.getByRole("form", { name: "Mail" }));
    expect(take).toHaveBeenCalledTimes(1);
  });

  it("takes the text before a form in a shadow root is sent", () => {
    const take = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    const root = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    root.append(container);
    const { unmount } = render(<Box take={take} />, { container });
    fireEvent.submit(root.querySelector("form") as HTMLFormElement);
    expect(take).toHaveBeenCalledExactlyOnceWith(false, expect.any(Event));
    unmount();
    host.remove();
  });
});
