import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useRecipientsRest } from "./recipients-field-rest.js";

function Box({ take }: { take: () => void }): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  return (
    <form aria-label="Mail">
      <div {...useRecipientsRest(input, take)}>
        <input ref={input} aria-label="To" />
        <button type="button">Inside</button>
      </div>
      <button type="button">After</button>
    </form>
  );
}

describe("useRecipientsRest", () => {
  it("takes the text when the focus leaves, and not when it goes to a neighbour", () => {
    const take = vi.fn();
    render(<Box take={take} />);
    screen.getByRole("textbox").focus();
    screen.getByRole("button", { name: "Inside" }).focus();
    expect(take).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "After" }).focus();
    expect(take).toHaveBeenCalledTimes(1);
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
});
