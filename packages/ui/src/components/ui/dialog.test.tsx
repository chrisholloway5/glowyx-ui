import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  keepOpenOnToastPress,
} from "./dialog.js";

interface DemoProps {
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: unknown) => void;
  showCloseButton?: boolean;
}

function Demo({ defaultOpen, onOpenChange, showCloseButton }: DemoProps) {
  return (
    <Dialog defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent showCloseButton={showCloseButton}>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Change your name.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens from its trigger, named by its title and described by its description", async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
    expect(dialog).toHaveAccessibleDescription("Change your name.");
  });

  it("moves focus inside and returns it to the trigger on Escape", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("button", { name: "Open" });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("shows a 'Close' button by default and hides it when showCloseButton={false}", async () => {
    const { unmount } = render(<Demo defaultOpen />);
    expect(await screen.findByRole("button", { name: "Close" })).toBeInTheDocument();
    unmount();
    render(<Demo defaultOpen showCloseButton={false} />);
    await screen.findByRole("dialog");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("names the close button with closeLabel", async () => {
    const { unmount } = render(<Demo defaultOpen />);
    expect(await screen.findByRole("button", { name: "Close" })).toBeInTheDocument();
    unmount();
    render(
      <Dialog defaultOpen>
        <DialogContent closeLabel="Fermer">
          <DialogTitle>Modifier</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(await screen.findByRole("button", { name: "Fermer" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("reports closing through onOpenChange", async () => {
    const onOpenChange = vi.fn();
    render(<Demo defaultOpen onOpenChange={onOpenChange} />);
    await userEvent.click(await screen.findByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("still closes on an outside press that isn't on a toast", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <button type="button">Elsewhere</button>
        <Demo defaultOpen onOpenChange={onOpenChange} />
      </>,
    );
    await screen.findByRole("dialog", { name: "Edit profile" });
    await userEvent.click(document.body);
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("a non-modal Dialog still closes when focus moves to something that isn't a toast", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <button type="button">Elsewhere</button>
        <Dialog modal={false} onOpenChange={onOpenChange}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogContent>
        </Dialog>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    await waitFor(() => expect(dialog).toHaveAttribute("data-closed"));
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("Edit profile");
  });

  it("has no axe violations when open", async () => {
    render(<Demo defaultOpen />);
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });

  it("renders DialogHeader and DialogFooter as another element through the render prop", () => {
    render(
      <>
        <DialogHeader data-testid="header" render={<header />} className="extra" />
        <DialogFooter data-testid="footer" render={<footer />} />
      </>,
    );
    const header = screen.getByTestId("header");
    const footer = screen.getByTestId("footer");
    expect(header.tagName).toBe("HEADER");
    expect(footer.tagName).toBe("FOOTER");
    expect(header).toHaveAttribute("data-slot", "dialog-header");
    expect(header).toHaveClass("flex", "extra");
    expect(header).not.toHaveAttribute("render");
    expect(footer).not.toHaveAttribute("render");
  });
});

describe("keepOpenOnToastPress", () => {
  function press(target: Element, reason = "outside-press") {
    return { reason, event: { target } as unknown as Event, cancel: vi.fn() };
  }

  it("cancels an outside press that landed inside the toast viewport", () => {
    const viewport = document.createElement("div");
    viewport.dataset.slot = "toast-viewport";
    const button = viewport.appendChild(document.createElement("button"));
    const onOpenChange = vi.fn();
    const details = press(button);
    keepOpenOnToastPress(onOpenChange)(false, details);
    expect(details.cancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("passes every other change through", () => {
    const outside = document.createElement("div");
    const onOpenChange = vi.fn();
    const outsidePress = press(outside);
    keepOpenOnToastPress(onOpenChange)(false, outsidePress);
    const escapeKey = press(outside, "escape-key");
    keepOpenOnToastPress(onOpenChange)(false, escapeKey);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(outsidePress.cancel).not.toHaveBeenCalled();
    expect(escapeKey.cancel).not.toHaveBeenCalled();
  });

  it("cancels a focus-out whose focus moved into the toast viewport", () => {
    const viewport = document.createElement("div");
    viewport.dataset.slot = "toast-viewport";
    const button = viewport.appendChild(document.createElement("button"));
    const onOpenChange = vi.fn();
    const details = {
      reason: "focus-out",
      event: { relatedTarget: button } as unknown as Event,
      cancel: vi.fn(),
    };
    keepOpenOnToastPress(onOpenChange)(false, details);
    expect(details.cancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("passes a focus-out through when focus moved anywhere else, or nowhere", () => {
    const onOpenChange = vi.fn();
    for (const relatedTarget of [document.createElement("button"), null]) {
      const details = {
        reason: "focus-out",
        event: { relatedTarget } as unknown as Event,
        cancel: vi.fn(),
      };
      keepOpenOnToastPress(onOpenChange)(false, details);
      expect(details.cancel).not.toHaveBeenCalled();
    }
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("works without an onOpenChange", () => {
    expect(() => keepOpenOnToastPress()(true, press(document.body))).not.toThrow();
  });
});
