import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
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

const scene = (props: Partial<Parameters<typeof ChangeReasonDialog>[0]> = {}) => (
  <ChangeReasonDialog changes={changes} reasons={reasons} {...props}>
    <Button>Change price</Button>
  </ChangeReasonDialog>
);

describe("ReasonForChange", () => {
  it("shows the field with its old and new value", async () => {
    render(scene());
    await userEvent.click(button("Change price"));
    const named = screen.getByRole("dialog", { name: "Why are you changing this?" });
    expect(named).toHaveTextContent("PriceBefore:12After:14");
  });

  it("starts with the focus on the first reason and returns it to the trigger", async () => {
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
    expect(screen.getByText("Choose a reason.")).toBeVisible();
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

  it("keeps the text when the server refuses, and sends once for two presses", async () => {
    let fail!: (error: Error) => void;
    const onConfirm = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    render(scene({ onConfirm }));
    await userEvent.click(button("Change price"));
    await userEvent.click(radio("Other"));
    await userEvent.type(words(), "A typo");
    await userEvent.click(save());
    await userEvent.click(save());
    await userEvent.keyboard("{Escape}");
    expect(dialog()).toBeInTheDocument();
    expect(onConfirm).toHaveBeenCalledTimes(1);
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

  it("starts anew at each opening", async () => {
    render(scene());
    await userEvent.click(button("Change price"));
    await userEvent.type(words(), "A typo");
    await userEvent.click(button("Cancel"));
    await vi.waitFor(() => expect(dialog()).not.toBeInTheDocument());
    await userEvent.click(button("Change price"));
    expect(words()).toHaveValue("");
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
