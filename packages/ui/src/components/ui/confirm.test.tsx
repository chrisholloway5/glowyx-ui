import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  type ConfirmAnswer,
  ConfirmDialog,
  type ConfirmDialogProps,
  type ConfirmOptions,
  confirm,
  type PromptTextOptions,
  promptText,
} from "./confirm.js";
import { DialogHost } from "./dialog-host.js";

const dialog = () => screen.findByRole("alertdialog");
const gone = () => waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
const button = (name: string) => screen.getByRole("button", { name });

/** Runs `ask` as a page's button does, and gives its answer once there is one. */
async function open<T>(ask: () => Promise<T>, around?: (host: ReactNode) => ReactNode) {
  const answered = vi.fn<(answer: T) => void>();
  const page = (
    <>
      <button type="button" onClick={() => void ask().then(answered)}>
        Ask
      </button>
      <DialogHost />
    </>
  );
  render(<StrictMode>{around ? around(page) : page}</StrictMode>);
  await userEvent.click(button("Ask"));
  await dialog();
  return answered;
}
const ask = (options: Partial<ConfirmOptions> = {}) =>
  open(() => confirm({ title: "Delete project?", action: "Delete", ...options }));

/** A promise that is settled from outside. */
function later() {
  let resolve = () => {};
  let reject = (_: unknown) => {};
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe("confirm", () => {
  it("resolves true for the action", async () => {
    const answered = await ask({ description: "Its files go with it." });
    const box = await dialog();
    expect(box).toHaveAccessibleName("Delete project?");
    expect(box).toHaveAccessibleDescription("Its files go with it.");
    await userEvent.click(button("Delete"));
    await gone();
    expect(answered.mock.calls).toEqual([[true]]);
    await waitFor(() => expect(button("Ask")).toHaveFocus());
  });

  it("resolves false for Cancel and for Escape", async () => {
    const answered = await ask();
    await userEvent.click(button("Cancel"));
    await gone();
    await userEvent.click(button("Ask"));
    await dialog();
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(answered.mock.calls).toEqual([[false], [false]]);
  });

  it("starts on the action, on Cancel when it is destructive, or where focus says", async () => {
    await ask();
    await waitFor(() => expect(button("Delete")).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await gone();
    render(<ConfirmDialog defaultOpen variant="destructive" title="Sure?" />);
    await waitFor(() => expect(button("Cancel")).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await gone();
    render(<ConfirmDialog defaultOpen variant="destructive" focus="action" title="Sure?" />);
    await waitFor(() => expect(button("Confirm")).toHaveFocus());
  });

  it("answers with the checkbox when it has one", async () => {
    const onConfirm = vi.fn();
    const answered = await open(() =>
      confirm({ title: "Close?", checkbox: "Don't ask again", onConfirm }),
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Don't ask again" }));
    await userEvent.click(button("Confirm"));
    await gone();
    expect(answered.mock.calls).toEqual([[{ confirmed: true, checked: true }]]);
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ checked: true }));
    // Each opening starts anew, and what was cancelled counts for nothing.
    await userEvent.click(button("Ask"));
    await dialog();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(button("Cancel"));
    await gone();
    expect(answered).toHaveBeenLastCalledWith({ confirmed: false, checked: false });
  });

  it("closes with false when its own signal is aborted", async () => {
    const controller = new AbortController();
    const answered = await ask({ signal: controller.signal });
    act(() => controller.abort());
    await gone();
    expect(answered).toHaveBeenCalledWith(false);
  });

  it("has types for each way to ask", () => {
    const plain = () => confirm({ title: "" });
    const withCheckbox = () => confirm({ title: "", checkbox: "" });
    const prompt = () => promptText({ title: "", label: "" });
    expectTypeOf(plain).returns.resolves.toEqualTypeOf<boolean>();
    expectTypeOf(withCheckbox).returns.resolves.toEqualTypeOf<ConfirmAnswer>();
    expectTypeOf(prompt).returns.resolves.toEqualTypeOf<string | null>();
  });
});

describe("onConfirm", () => {
  it("keeps the dialog while it runs, and neither Escape nor Cancel closes it", async () => {
    const { promise, resolve } = later();
    const answered = await ask({ onConfirm: () => promise });
    await userEvent.click(button("Delete"));
    expect(button("Delete")).toHaveAttribute("aria-busy", "true");
    expect(button("Cancel")).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(button("Cancel"));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(answered).not.toHaveBeenCalled();
    await act(async () => resolve());
    await gone();
    expect(answered.mock.calls).toEqual([[true]]);
  });

  it("runs once for a double click", async () => {
    const { promise, resolve } = later();
    const onConfirm = vi.fn<() => unknown>(() => promise);
    await ask({ onConfirm });
    await userEvent.dblClick(button("Delete"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    await gone();
    onConfirm.mockReturnValue(undefined);
    await userEvent.click(button("Ask"));
    await dialog();
    fireEvent.click(button("Delete"));
    const closing = screen.queryByRole("button", { name: "Delete", hidden: true });
    if (closing) fireEvent.click(closing);
    await gone();
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("says why it failed, each time anew, and can be tried again", async () => {
    const onConfirm = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("The server is busy."))
      .mockRejectedValueOnce(new Error("The server is busy."))
      .mockResolvedValueOnce();
    const answered = await ask({ onConfirm });
    await userEvent.click(button("Delete"));
    const first = await screen.findByRole("alert");
    expect(first).toHaveTextContent("The server is busy.");
    expect(button("Delete")).toHaveFocus();
    await userEvent.click(button("Delete"));
    await waitFor(() => expect(first).not.toBeInTheDocument());
    expect(screen.getByRole("alert")).toHaveTextContent("The server is busy.");
    await userEvent.click(button("Delete"));
    await gone();
    expect(answered.mock.calls).toEqual([[true]]);
  });

  it.each([
    ["throws at once", new Error("No."), "No."],
    ["throws a text", "Not today.", "Not today."],
    ["says nothing", undefined, "Something went wrong. Try again."],
  ])("shows a message when it %s", async (_, thrown, message) => {
    await ask({
      onConfirm() {
        throw thrown;
      },
    });
    await userEvent.click(button("Delete"));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it("is aborted by Cancel when it is abortable", async () => {
    const seen: AbortSignal[] = [];
    const answered = await ask({
      abortable: true,
      onConfirm({ signal }) {
        seen.push(signal);
        return new Promise((_, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason));
        });
      },
    });
    await userEvent.click(button("Delete"));
    expect(seen[0]?.aborted).toBe(false);
    await userEvent.click(button("Cancel"));
    await gone();
    expect(seen[0]?.aborted).toBe(true);
    expect(answered.mock.calls).toEqual([[false]]);
  });
});

describe("requireText", () => {
  it("says what is missing instead of a dead button, and takes the right text", async () => {
    const answered = await ask({ requireText: "acme-prod", variant: "destructive" });
    const field = screen.getByRole("textbox", { name: "Type acme-prod to confirm" });
    await waitFor(() => expect(field).toHaveFocus());
    expect(button("Delete")).toBeEnabled();
    await userEvent.type(field, "ACME-prod");
    await userEvent.click(button("Delete"));
    expect(screen.getByRole("alert")).toHaveTextContent("This doesn't match “acme-prod”.");
    expect(field).toHaveFocus();
    expect(field).toBeInvalid();
    await userEvent.clear(field);
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.type(field, "  acme-prod {Enter}");
    await gone();
    expect(answered.mock.calls).toEqual([[true]]);
  });

  it("can take capitals for small letters", async () => {
    const answered = await ask({ requireText: "Café", ignoreCase: true });
    // The accent as a letter of its own, as a Mac writes it in names of files.
    await userEvent.type(screen.getByRole("textbox"), "CAFÉ{Enter}");
    await gone();
    expect(answered).toHaveBeenCalledWith(true);
  });
});

describe("promptText", () => {
  const prompt = (options: Partial<PromptTextOptions> = {}) =>
    open(() => promptText({ title: "Rename file", label: "Name", action: "Rename", ...options }));
  const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
  const marked = () => field().value.slice(field().selectionStart ?? 0, field().selectionEnd ?? 0);

  it("resolves with the text, and with null when it is cancelled", async () => {
    const answered = await prompt({ defaultValue: "Notes" });
    await waitFor(() => expect(marked()).toBe("Notes"));
    await userEvent.keyboard("Plans{Enter}");
    await gone();
    await userEvent.click(button("Ask"));
    await dialog();
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(answered.mock.calls).toEqual([["Plans"], [null]]);
  });

  it.each([
    ["budget.2026.xlsx", "budget.2026"],
    [".gitignore", ".gitignore"],
    ["README", "README"],
  ])("marks the stem of %s", async (defaultValue, stem) => {
    await prompt({ defaultValue, select: "stem" });
    await waitFor(() => expect(marked()).toBe(stem));
  });

  it("refuses what is empty or wrong, and says so", async () => {
    const validate = vi.fn(async (text: string) => (text === "a" ? "That name is taken." : null));
    const answered = await prompt({ required: true, validate });
    await userEvent.click(button("Rename"));
    expect(screen.getByRole("alert")).toHaveTextContent("Fill this in.");
    expect(validate).not.toHaveBeenCalled();
    await userEvent.type(field(), "a{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("That name is taken.");
    await userEvent.type(field(), "b{Enter}");
    await gone();
    expect(answered.mock.calls).toEqual([["ab"]]);
  });

  it("isn't sent by the Enter that takes a word from an input method", async () => {
    await prompt({ defaultValue: "日本" });
    const enter = { key: "Enter", bubbles: true, cancelable: true };
    // `false`: the browser's own answer to the key is off.
    expect(fireEvent.keyDown(field(), { ...enter, isComposing: true })).toBe(false);
    expect(fireEvent.keyDown(field(), { ...enter, keyCode: 229 })).toBe(false);
    expect(fireEvent.keyDown(field(), { ...enter, keyCode: 13 })).toBe(true);
  });

  it("keeps the text when onConfirm fails", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("No connection."));
    await prompt({ onConfirm });
    await userEvent.type(field(), "Plans{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("No connection.");
    expect(field()).toHaveValue("Plans");
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ text: "Plans" }));
  });

  it("says only what is wrong now", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("No connection."));
    await prompt({ onConfirm, required: true, defaultValue: "Plans" });
    await userEvent.click(button("Rename"));
    expect(await screen.findByRole("alert")).toHaveTextContent("No connection.");
    await userEvent.clear(field());
    await userEvent.click(button("Rename"));
    expect(screen.getByRole("alert")).toHaveTextContent("Fill this in.");
  });
});

describe("ConfirmDialog", () => {
  const show = (props: Partial<ConfirmDialogProps> = {}) =>
    render(
      <ConfirmDialog title="Leave the team?" {...props}>
        <Button>Leave</Button>
      </ConfirmDialog>,
    );

  it("opens from its trigger and confirms", async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    show({ onConfirm, onOpenChange });
    await userEvent.click(button("Leave"));
    await dialog();
    await userEvent.click(button("Confirm"));
    await gone();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    await waitFor(() => expect(button("Leave")).toHaveFocus());
  });

  it("can be controlled, and stays while its owner says so", async () => {
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmDialog open title="Leave?" onOpenChange={onOpenChange} onConfirm={onConfirm} />);
    await dialog();
    await userEvent.click(button("Cancel"));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await userEvent.click(button("Confirm"));
    await userEvent.click(button("Confirm"));
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("aborts what runs when it goes away", async () => {
    let seen: AbortSignal | undefined;
    const { unmount } = render(
      <ConfirmDialog
        defaultOpen
        title="Leave?"
        onConfirm={({ signal }) => {
          seen = signal;
          return new Promise(() => {});
        }}
      />,
    );
    await dialog();
    await userEvent.click(button("Confirm"));
    expect(seen?.aborted).toBe(false);
    unmount();
    expect(seen?.aborted).toBe(true);
  });

  it("starts anew after a cancelled work that never ends", async () => {
    const onConfirm = vi.fn(() => new Promise(() => {}));
    show({ abortable: true, onConfirm, checkbox: "Tell the others" });
    await userEvent.click(button("Leave"));
    await dialog();
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(button("Confirm"));
    // Opened again at once, while the closing one may still be there.
    fireEvent.click(button("Cancel"));
    fireEvent.click(screen.getByRole("button", { name: "Leave", hidden: true }));
    await dialog();
    expect(button("Confirm")).not.toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    await userEvent.click(button("Confirm"));
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("draws nothing for what a condition leaves out", async () => {
    show({ defaultOpen: true, description: false, checkbox: false, icon: false });
    expect(await dialog()).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("doesn't submit a form around it", async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <ConfirmDialog title="Leave?">
          <Button>Leave</Button>
        </ConfirmDialog>
      </form>,
    );
    await userEvent.click(button("Leave"));
    await dialog();
    await userEvent.click(button("Confirm"));
    await gone();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("speaks another language, and passes on its props", async () => {
    const ref = vi.fn();
    render(
      <ConfirmDialog
        ref={ref}
        defaultOpen
        className="max-w-lg"
        data-testid="popup"
        title="Projekt löschen?"
        description={
          <ul>
            <li>12 Dateien</li>
          </ul>
        }
        icon={<svg />}
        action="Löschen"
        cancel="Abbrechen"
        requireText="acme"
        labels={{
          requireText: (text) => <>Zum Bestätigen {text} eingeben</>,
          mismatch: (text) => `Das ist nicht „${text}“.`,
        }}
      />,
    );
    const box = await dialog();
    expect(ref).toHaveBeenCalledWith(box);
    expect(box).toHaveAttribute("data-testid", "popup");
    expect(box).toHaveClass("max-w-lg");
    expect(screen.getByRole("textbox", { name: "Zum Bestätigen acme eingeben" })).toBeVisible();
    await userEvent.click(button("Löschen"));
    expect(within(box).getByRole("alert")).toHaveTextContent("Das ist nicht „acme“.");
    await expectNoA11yViolations(document.body);
  });
});
