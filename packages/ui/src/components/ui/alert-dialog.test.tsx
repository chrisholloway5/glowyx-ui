import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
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
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
  type AlertDialogTriggerProps,
} from "./alert-dialog.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";

interface Member {
  name: string;
  email: string;
}

const ada: Member = { name: "Ada Lovelace", email: "ada@example.com" };
const grace: Member = { name: "Grace Hopper", email: "grace@example.com" };

// A wrapper that names our props types keeps the payload's type.
function MemberAlertDialog(props: AlertDialogProps<Member>) {
  return <AlertDialog {...props} />;
}

function MemberTrigger(props: AlertDialogTriggerProps<Member>) {
  return <AlertDialogTrigger {...props} />;
}
// Wrappers often take the display name of the part they wrap.
MemberTrigger.displayName = AlertDialogTrigger.displayName;

// A trigger with a payload, one without, and a button that opens it through its state.
function Members() {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog<Member> open={open} onOpenChange={setOpen}>
      {({ payload }) => (
        <>
          <AlertDialogTrigger payload={ada}>Ada</AlertDialogTrigger>
          <AlertDialogTrigger>New member</AlertDialogTrigger>
          <button type="button" onClick={() => setOpen(true)}>
            Open through state
          </button>
          <AlertDialogContent>
            <AlertDialogTitle>{payload?.name ?? "Nobody yet"}</AlertDialogTitle>
          </AlertDialogContent>
        </>
      )}
    </AlertDialog>
  );
}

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

  // The type checks run in npm run typecheck; Vitest itself does not check types.
  it("gives its children the payload of the trigger that opened it, with its type", async () => {
    render(
      <AlertDialog<Member>>
        {({ payload }) => (
          <>
            <AlertDialogTrigger payload={ada}>Ada</AlertDialogTrigger>
            <AlertDialogTrigger payload={grace}>Grace</AlertDialogTrigger>
            <AlertDialogContent>
              {/* @ts-expect-error a Member has no phone, so the payload has its type */}
              <p>{payload?.phone}</p>
              <AlertDialogTitle>{payload?.name}</AlertDialogTitle>
            </AlertDialogContent>
          </>
        )}
      </AlertDialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Grace" }));
    expect(await screen.findByRole("alertdialog", { name: "Grace Hopper" })).toBeInTheDocument();
  });

  it("keeps the last trigger's payload when opened through open, until a trigger without one", async () => {
    render(<Members />);
    for (const [button, title] of [
      ["Ada", "Ada Lovelace"],
      ["Open through state", "Ada Lovelace"],
      ["New member", "Nobody yet"],
      ["Open through state", "Nobody yet"],
    ] as const) {
      await userEvent.click(screen.getByRole("button", { name: button }));
      expect(await screen.findByRole("alertdialog", { name: title })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    }
  });

  it("takes a Base UI handle, whose type its triggers and its children follow", async () => {
    const handle = BaseAlertDialog.createHandle<Member>();
    render(
      <>
        <MemberTrigger handle={handle} payload={ada}>
          Ada
        </MemberTrigger>
        <AlertDialogTrigger handle={handle} payload={grace}>
          Grace
        </AlertDialogTrigger>
        {/* @ts-expect-error the handle is for a Member, and this payload lacks its email */}
        <AlertDialogTrigger handle={handle} payload={{ name: "Ada Lovelace" }} />
        <MemberAlertDialog handle={handle}>
          {({ payload }) => (
            <AlertDialogContent>
              <AlertDialogTitle>{payload?.email}</AlertDialogTitle>
            </AlertDialogContent>
          )}
        </MemberAlertDialog>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Ada" }));
    expect(await screen.findByRole("alertdialog", { name: "ada@example.com" })).toBeInTheDocument();
  });

  it("leaves the payload unknown when nothing names its type", () => {
    const props: AlertDialogProps = {
      // @ts-expect-error unknown until it is narrowed
      children: ({ payload }) => payload.name,
    };
    expect(props.children).toBeTypeOf("function");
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
