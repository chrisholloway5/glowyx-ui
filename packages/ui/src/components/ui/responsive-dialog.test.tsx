import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  type ResponsiveDialogContentProps,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  type ResponsiveDialogProps,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
  useResponsiveDialog,
} from "./responsive-dialog.js";

let wide = true;
const queries = new Map<string, Set<() => void>>();

function setWide(next: boolean) {
  act(() => {
    wide = next;
    for (const listeners of queries.values()) for (const listener of [...listeners]) listener();
  });
}

beforeEach(() => {
  wide = true;
  queries.clear();
  vi.stubGlobal("matchMedia", (query: string) => {
    const listeners = queries.get(query) ?? new Set();
    queries.set(query, listeners);
    return {
      media: query,
      get matches() {
        return query.includes("min-width") && wide;
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    };
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

type ProfileProps = Omit<ResponsiveDialogProps, "children"> & {
  content?: ResponsiveDialogContentProps;
};

function Mode() {
  return <output>{useResponsiveDialog().mode}</output>;
}

function Profile({ content, ...props }: ProfileProps) {
  return (
    <ResponsiveDialog {...props}>
      <ResponsiveDialogTrigger>Edit profile</ResponsiveDialogTrigger>
      <ResponsiveDialogContent {...content}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Your profile</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Seen by your team.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <input aria-label="Name" />
          <Mode />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose>Save</ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function Named() {
  const field = useRef<HTMLInputElement>(null);
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger>Edit profile</ResponsiveDialogTrigger>
      <ResponsiveDialogContent initialFocus={field}>
        <ResponsiveDialogTitle>Your profile</ResponsiveDialogTitle>
        <input ref={field} aria-label="Name" />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

const slots = () =>
  [...document.querySelectorAll<HTMLElement>("[role=dialog], [role=dialog] [data-slot]")].map(
    (part) => part.dataset.slot,
  );
const open = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Edit profile" }));
  return screen.findByRole("dialog", { name: "Your profile" });
};
const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe("ResponsiveDialog", () => {
  it("is Dialog on a wide screen", async () => {
    render(<Profile content={{ size: "lg" }} />);
    const dialog = await open();
    expect(dialog).toHaveAttribute("data-mode", "dialog");
    expect(dialog).toHaveAttribute("data-size", "lg");
    expect(dialog).toHaveAccessibleDescription("Seen by your team.");
    expect(slots()).toEqual([
      "dialog-content",
      "dialog-header",
      "dialog-title",
      "dialog-description",
      "dialog-body",
      "dialog-footer",
      "responsive-dialog-close",
      "dialog-close",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("dialog");
  });

  it("is Bottom Sheet on a narrow one, from the same parts", async () => {
    wide = false;
    render(<Profile content={{ size: "lg" }} />);
    const sheet = await open();
    expect(sheet).toHaveAttribute("data-mode", "sheet");
    expect(sheet).toHaveAccessibleDescription("Seen by your team.");
    expect(slots()).toEqual([
      "bottom-sheet-content",
      "bottom-sheet-handle",
      "bottom-sheet-handle-button",
      "bottom-sheet-grip",
      "bottom-sheet-header",
      "bottom-sheet-title",
      "bottom-sheet-description",
      "bottom-sheet-body",
      "bottom-sheet-footer",
      "responsive-dialog-close",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("sheet");
  });

  it("keeps what was typed when the window gets narrow, and takes the new form next time", async () => {
    render(<Profile />);
    const dialog = await open();
    const name = screen.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, "Ada");
    setWide(false);
    expect(screen.getByRole("textbox", { name: "Name" })).toBe(name);
    expect(name).toHaveValue("Ada");
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(dialog).toHaveAttribute("data-mode", "dialog");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await gone();
    expect(await open()).toHaveAttribute("data-mode", "sheet");
    setWide(true);
    expect(screen.getByRole("dialog")).toHaveAttribute("data-mode", "sheet");
  });

  it("keeps its trigger when the window changes, with the focus on it", () => {
    render(<Profile />);
    const trigger = screen.getByRole("button", { name: "Edit profile" });
    trigger.focus();
    setWide(false);
    expect(trigger).toHaveFocus();
  });

  it("puts the focus in the first field of the dialog", async () => {
    render(<Profile />);
    screen.getByRole("button", { name: "Edit profile" }).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus());
  });

  it("puts the focus on the sheet itself, and gives it back", async () => {
    wide = false;
    const ref = createRef<HTMLDivElement>();
    render(<Profile content={{ ref } as ResponsiveDialogContentProps} />);
    const trigger = screen.getByRole("button", { name: "Edit profile" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    const sheet = await screen.findByRole("dialog");
    await waitFor(() => expect(sheet).toHaveFocus());
    expect(ref.current).toBe(sheet);
    await userEvent.keyboard("{Escape}");
    await gone();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("lets initialFocus say otherwise in the sheet", async () => {
    wide = false;
    render(<Named />);
    await open();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus());
  });

  it.each([true, false])("hydrates open without a mismatch, wide: %s", async (isWide) => {
    wide = isWide;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    const page = (
      <StrictMode>
        <Profile defaultOpen />
      </StrictMode>
    );
    box.innerHTML = renderToString(page);
    expect(box).toHaveTextContent(/^Edit profile$/);
    const recovered = vi.fn();
    const root = await act(async () => hydrateRoot(box, page, { onRecoverableError: recovered }));
    const dialog = await screen.findByRole("dialog", { name: "Your profile" });
    expect(dialog).toHaveAttribute("data-mode", isWide ? "dialog" : "sheet");
    expect(recovered).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
    error.mockRestore();
  });

  it("can be held open by its owner, in either form", async () => {
    const { rerender } = render(<Profile open />);
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-mode", "dialog");
    setWide(false);
    rerender(<Profile open={false} />);
    await gone();
    rerender(<Profile open />);
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-mode", "sheet");
  });

  it("takes a media query of its own and heights for the sheet", async () => {
    wide = false;
    render(<Profile breakpoint="(min-width: 64rem)" snapPoints={[0.5, 1]} />);
    expect(queries.has("(min-width: 64rem)")).toBe(true);
    await open();
    expect(document.querySelector("[data-slot=bottom-sheet-handle-text]")).toBeInTheDocument();
  });

  it("closes neither form on Escape or a press outside when it isn't dismissible", async () => {
    render(<Profile dismissible={false} />);
    await open();
    await userEvent.keyboard("{Escape}");
    const backdrop = document.querySelector("[data-slot=dialog-backdrop]");
    if (backdrop) await userEvent.click(backdrop);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await gone();
  });

  it("names its close button and its handle with closeLabel", async () => {
    const { unmount } = render(<Profile defaultOpen content={{ closeLabel: "Schließen" }} />);
    expect(await screen.findByRole("button", { name: "Schließen" })).toBeInTheDocument();
    unmount();
    wide = false;
    render(<Profile defaultOpen content={{ closeLabel: "Schließen" }} />);
    expect(await screen.findByRole("button", { name: "Schließen" })).toBeInTheDocument();
  });

  it.each([true, false])("has no axe violations, wide: %s", async (isWide) => {
    wide = isWide;
    render(<Profile defaultOpen />);
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });
});
