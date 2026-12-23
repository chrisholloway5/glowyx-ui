import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";

interface DemoProps {
  defaultOpen?: boolean;
  onDelete?: () => void;
}

function Demo({ defaultOpen, onDelete }: DemoProps) {
  return (
    <AlertDialog defaultOpen={defaultOpen}>
      <AlertDialogTrigger>Delete project</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <AlertDialogClose onClick={onDelete}>Delete</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

describe("AlertDialog", () => {
  it("opens as an alertdialog named by its title and described by its description", async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Delete project" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete this project?" });
    expect(dialog).toHaveAccessibleDescription("This can't be undone.");
  });

  it("starts focus on the first button and returns it to the trigger when an action closes it", async () => {
    const onDelete = vi.fn();
    render(<Demo onDelete={onDelete} />);
    const trigger = screen.getByRole("button", { name: "Delete project" });
    await userEvent.click(trigger);
    const cancel = await screen.findByRole("button", { name: "Cancel" });
    await waitFor(() => expect(cancel).toHaveFocus());
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("stays open on an outside press", async () => {
    render(<Demo defaultOpen />);
    await screen.findByRole("alertdialog");
    await userEvent.click(document.body);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    render(<Demo defaultOpen />);
    await screen.findByRole("alertdialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("Escape inside a Dialog closes the alert dialog but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <AlertDialog>
            <AlertDialogTrigger>Discard changes</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>Discard?</AlertDialogTitle>
              <AlertDialogClose>Keep editing</AlertDialogClose>
            </AlertDialogContent>
          </AlertDialog>
        </DialogContent>
      </Dialog>,
    );
    const trigger = await screen.findByRole("button", { name: "Discard changes" });
    await userEvent.click(trigger);
    await screen.findByRole("alertdialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("merges className last and forwards ref on AlertDialogContent", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent ref={ref} className="max-w-sm extra">
          <AlertDialogTitle>Title</AlertDialogTitle>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const popup = await screen.findByRole("alertdialog");
    expect(ref.current).toBe(popup);
    expect(popup).toHaveClass("extra", "max-w-sm");
    expect(popup).not.toHaveClass("max-w-md");
  });

  it("puts data-slot on every part", async () => {
    render(<Demo defaultOpen />);
    const popup = await screen.findByRole("alertdialog");
    expect(screen.getByRole("button", { name: "Delete project", hidden: true })).toHaveAttribute(
      "data-slot",
      "alert-dialog-trigger",
    );
    expect(popup).toHaveAttribute("data-slot", "alert-dialog-content");
    expect(popup.closest("[data-slot=alert-dialog-viewport]")).not.toBeNull();
    expect(document.querySelector("[data-slot=alert-dialog-backdrop]")).not.toBeNull();
    expect(document.querySelector("[data-slot=alert-dialog-header]")).not.toBeNull();
    expect(document.querySelector("[data-slot=alert-dialog-footer]")).not.toBeNull();
    expect(screen.getByText("Delete this project?")).toHaveAttribute(
      "data-slot",
      "alert-dialog-title",
    );
    expect(screen.getByText("This can't be undone.")).toHaveAttribute(
      "data-slot",
      "alert-dialog-description",
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute(
      "data-slot",
      "alert-dialog-close",
    );
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("merges className after the base on header and footer, and renders through render", () => {
    render(
      <>
        <AlertDialogHeader data-testid="header" render={<header />} className="gap-4" />
        <AlertDialogFooter data-testid="footer" className="extra" />
      </>,
    );
    expect(screen.getByTestId("header").tagName).toBe("HEADER");
    expect(screen.getByTestId("header")).toHaveClass("gap-4");
    expect(screen.getByTestId("header")).not.toHaveClass("gap-1.5");
    expect(screen.getByTestId("footer")).toHaveClass("flex", "extra");
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("Delete this project?");
  });

  it("has no axe violations, closed and open", async () => {
    const { unmount } = render(<Demo />);
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Demo defaultOpen />);
    await screen.findByRole("alertdialog");
    await expectNoA11yViolations(document.body);
  });
});
