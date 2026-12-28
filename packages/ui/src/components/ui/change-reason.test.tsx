import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { askReason, ChangeReasonDialog } from "./change-reason.js";
import { DialogHost } from "./dialog-host.js";

const changes = [{ label: "Price", before: "12", after: "14" }];
const reasons = [
  { id: "cost", label: "Costs rose" },
  { id: "other", label: "Other", needsText: true },
];
const button = (name: string) => screen.getByRole("button", { name });
const save = () => button("Save with this reason");
const radio = (name: string) => screen.getByRole("radio", { name });
const words = () => screen.getByRole("textbox", { name: "In your own words" });
const dialog = () => screen.queryByRole("dialog");
/** Longer than it takes to close. */
const pause = () => new Promise((done) => setTimeout(done, 300));

const scene = (props: Partial<Parameters<typeof ChangeReasonDialog>[0]> = {}) => (
  <ChangeReasonDialog changes={changes} reasons={reasons} {...props}>
    <Button>Change price</Button>
  </ChangeReasonDialog>
);

describe("ChangeReasonDialog", () => {
  it("shows the field with its old and new value", async () => {
    render(scene());
    await userEvent.click(button("Change price"));
    const named = screen.getByRole("dialog", { name: "Why are you changing this?" });
    expect(named).toHaveTextContent("PriceBefore:12After:14");
  });

  it("starts on the first reason, and returns the focus to the trigger", async () => {
    render(scene());
    await userEvent.click(button("Change price"));
    await vi.waitFor(() => expect(radio("Costs rose")).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(button("Change price")).toHaveFocus());
  });

  it("is never disabled, and shows what is missing", async () => {
    const onConfirm = vi.fn();
    render(scene({ onConfirm }));
    await userEvent.click(button("Change price"));
    expect(save()).toBeEnabled();
    await userEvent.click(save());
    const missing = screen.getByText("Choose a reason.");
    expect(missing).toBeVisible();
    // It stands with the reasons, not under the field after them.
    expect(missing.compareDocumentPosition(words())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await vi.waitFor(() => expect(radio("Costs rose")).toHaveFocus());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("refuses Other without words, with the focus in the field", async () => {
    const onConfirm = vi.fn();
    render(scene({ onConfirm, minLength: 5 }));
    await userEvent.click(button("Change price"));
    await userEvent.click(radio("Other"));
    await userEvent.click(save());
    expect(words()).toHaveFocus();
    expect(words()).toHaveAccessibleDescription("Write why.");
    await userEvent.type(words(), "abc");
    await userEvent.click(save());
    expect(words()).toHaveAccessibleDescription("Write at least 5 characters.");
    await userEvent.type(words(), "de");
    await userEvent.click(save());
    expect(onConfirm).toHaveBeenCalledWith({ reason: "other", text: "abcde" });
    await vi.waitFor(() => expect(dialog()).not.toBeInTheDocument());
  });

  it("wants words when there are no ready reasons", async () => {
    const onConfirm = vi.fn();
    render(scene({ reasons: undefined, onConfirm }));
    await userEvent.click(button("Change price"));
    await userEvent.click(save());
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.type(words(), "A typo");
    await userEvent.click(save());
    expect(onConfirm).toHaveBeenCalledWith({ text: "A typo" });
  });

  it("keeps the text when the server refuses, and stays open until it has answered", async () => {
    let fail!: (error: Error) => void;
    const onConfirm = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    render(scene({ onConfirm }));
    await userEvent.click(button("Change price"));
    await userEvent.click(radio("Other"));
    await userEvent.type(words(), "A typo");
    await userEvent.click(save());
    // Enter in the form sends it, however the button looks.
    fireEvent.submit(words());
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Escape}");
    await pause();
    expect(dialog()).toBeVisible();
    await act(async () => fail(new Error("Locked.")));
    expect(screen.getByRole("alert")).toHaveTextContent("Locked.");
    expect(words()).toHaveValue("A typo");
  });

  it("brings the last reason back on request", async () => {
    render(scene({ lastReason: { reason: "other", text: "Same as yesterday" } }));
    await userEvent.click(button("Change price"));
    await userEvent.click(button("Use the last reason"));
    expect(radio("Other")).toBeChecked();
    expect(words()).toHaveValue("Same as yesterday");
  });

  it("starts anew at each opening, also while the last one still fades", async () => {
    const { rerender } = render(scene({ open: true }));
    await userEvent.type(words(), "A typo");
    rerender(scene({ open: false }));
    expect(dialog()).toBeInTheDocument();
    rerender(scene({ open: true }));
    expect(words()).toHaveValue("");
  });

  it("sends nothing more while it fades", async () => {
    // It stays in the page, as in the middle of its animation.
    const running = { finished: new Promise(() => {}), playState: "running" };
    HTMLElement.prototype.getAnimations = () => [running as unknown as Animation];
    onTestFinished(() => {
      delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
    });
    const onConfirm = vi.fn();
    render(scene({ defaultOpen: true, reasons: undefined, onConfirm }));
    await userEvent.type(words(), "A typo");
    const field = words();
    await act(async () => {
      fireEvent.submit(field);
    });
    expect(field).toBeInTheDocument();
    fireEvent.submit(field);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("takes no late answer for the next opening, which can be saved at once", async () => {
    const ends: (() => void)[] = [];
    const onConfirm = vi.fn(() => new Promise<void>((done) => ends.push(done)));
    const onOpenChange = vi.fn();
    const at = (open: boolean) => scene({ open, reasons: undefined, onConfirm, onOpenChange });
    const { rerender } = render(at(true));
    await userEvent.type(words(), "First");
    await userEvent.click(save());
    rerender(at(false));
    rerender(at(true));
    await act(async () => ends[0]?.());
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.type(words(), "Second");
    await userEvent.click(save());
    expect(onConfirm).toHaveBeenLastCalledWith({ text: "Second" });
    await act(async () => ends[1]?.());
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("isn't freed by the late refusal of the last opening while it saves", async () => {
    const fails: ((error: Error) => void)[] = [];
    const onConfirm = vi.fn(() => new Promise<void>((_, reject) => fails.push(reject)));
    const at = (open: boolean) => scene({ open, reasons: undefined, onConfirm });
    const { rerender } = render(at(true));
    await userEvent.type(words(), "First");
    await userEvent.click(save());
    rerender(at(false));
    rerender(at(true));
    await userEvent.type(words(), "Second");
    await userEvent.click(save());
    await act(async () => fails[0]?.(new Error("Locked.")));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.submit(words());
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("doesn't send a form around its trigger", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(<form onSubmit={onSubmit}>{scene({ reasons: undefined })}</form>);
    await userEvent.click(button("Change price"));
    await userEvent.type(words(), "A typo");
    await userEvent.click(save());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("ends the promise once in each way out", async () => {
    render(<DialogHost />);
    const ways = [
      () => userEvent.keyboard("{Escape}"),
      () => userEvent.click(button("Cancel")),
      () => userEvent.click(button("Close")),
    ];
    for (const way of ways) {
      const ends = vi.fn();
      act(() => void askReason({ changes }).then(ends));
      await screen.findByRole("dialog");
      await way();
      await vi.waitFor(() => expect(ends).toHaveBeenCalledTimes(1));
      expect(ends).toHaveBeenCalledWith(null);
      await vi.waitFor(() => expect(dialog()).not.toBeInTheDocument());
    }
    const ends = vi.fn();
    act(() => void askReason({ changes }).then(ends));
    await screen.findByRole("dialog");
    await userEvent.type(words(), "A typo");
    await userEvent.click(save());
    await vi.waitFor(() => expect(ends).toHaveBeenCalledWith({ text: "A typo" }));
    expect(ends).toHaveBeenCalledTimes(1);
  });

  it("asks once for the same id, and both get the answer", async () => {
    render(<DialogHost />);
    const ends = vi.fn();
    const ask = () => void askReason({ id: "price", changes }).then(ends);
    act(() => {
      ask();
      ask();
    });
    await screen.findByRole("dialog");
    await userEvent.type(words(), "A typo");
    await userEvent.click(save());
    await vi.waitFor(() => expect(ends).toHaveBeenCalledTimes(2));
    expect(ends.mock.calls).toEqual([[{ text: "A typo" }], [{ text: "A typo" }]]);
    await vi.waitFor(() => expect(dialog()).not.toBeInTheDocument());
    // It is over, so the next one asks again.
    act(ask);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(ends).toHaveBeenLastCalledWith(null));
  });

  it("lets two calls come one after the other", async () => {
    render(<DialogHost />);
    const first = vi.fn();
    const second = vi.fn();
    act(() => {
      void askReason({ changes, title: "First?" }).then(first);
      void askReason({ changes, title: "Second?" }).then(second);
    });
    await screen.findByRole("dialog", { name: "First?" });
    expect(screen.queryByText("Second?")).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await screen.findByRole("dialog", { name: "Second?" });
    expect(second).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(second).toHaveBeenCalledWith(null));
    expect(first).toHaveBeenCalledWith(null);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(scene({ ref, open: true, className: "opacity-50" }));
    expect(ref.current).toBe(screen.getByRole("dialog"));
    expect(ref.current).toHaveClass("opacity-50");
  });

  it("renders on a server as its trigger alone", () => {
    expect(renderToString(scene())).toContain("Change price");
  });

  it("has no axe violations", async () => {
    render(scene({ open: true }));
    await expectNoA11yViolations(document.body);
  });
});
