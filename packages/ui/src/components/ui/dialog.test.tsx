import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "./alert-dialog.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
  type DialogTriggerProps,
} from "./dialog.js";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "./drawer.js";

interface Member {
  name: string;
  email: string;
}

const ada: Member = { name: "Ada Lovelace", email: "ada@example.com" };
const grace: Member = { name: "Grace Hopper", email: "grace@example.com" };

// A wrapper that names our props types keeps the payload's type.
function MemberDialog(props: DialogProps<Member>) {
  return <Dialog {...props} />;
}

function MemberTrigger(props: DialogTriggerProps<Member>) {
  return <DialogTrigger {...props} />;
}
// Wrappers often take the display name of the part they wrap.
MemberTrigger.displayName = DialogTrigger.displayName;

// A trigger with a payload, one without, and a button that opens it through its state.
function Members() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog<Member> open={open} onOpenChange={setOpen}>
      {({ payload }) => (
        <>
          <DialogTrigger payload={ada}>Ada</DialogTrigger>
          <DialogTrigger>New member</DialogTrigger>
          <button type="button" onClick={() => setOpen(true)}>
            Open through state
          </button>
          <DialogContent>
            <DialogTitle>{payload?.name ?? "Nobody yet"}</DialogTitle>
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}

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

  it("portals into container", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    render(
      <Dialog defaultOpen>
        <DialogContent container={host}>
          <DialogTitle>Edit profile</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
    expect(host).toContainElement(dialog);
    host.remove();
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

  // The backdrop has no prop, so its slot is the only way to style it: one selector,
  // [data-slot$="-backdrop"], has to reach all three.
  it("names its backdrop as Alert Dialog and Drawer name theirs", async () => {
    render(
      <>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Dialog</DialogTitle>
          </DialogContent>
        </Dialog>
        <AlertDialog defaultOpen>
          <AlertDialogContent>
            <AlertDialogTitle>Alert dialog</AlertDialogTitle>
          </AlertDialogContent>
        </AlertDialog>
        <Drawer defaultOpen>
          <DrawerContent>
            <DrawerTitle>Drawer</DrawerTitle>
          </DrawerContent>
        </Drawer>
      </>,
    );
    await screen.findByText("Drawer");
    const backdrops = Array.from(
      document.querySelectorAll<HTMLElement>('[data-slot$="-backdrop"]'),
      (el) => el.dataset.slot,
    );
    expect(backdrops.sort()).toEqual([
      "alert-dialog-backdrop",
      "dialog-backdrop",
      "drawer-backdrop",
    ]);
  });

  // React logs invalid nesting: a list cannot go inside a paragraph.
  it("takes a list in its description with render, as Alert Dialog and Drawer do", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const list = (
      <ul>
        <li>12 files</li>
      </ul>
    );
    render(
      <>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Dialog</DialogTitle>
            <DialogDescription render={<div />}>{list}</DialogDescription>
          </DialogContent>
        </Dialog>
        <AlertDialog defaultOpen>
          <AlertDialogContent>
            <AlertDialogTitle>Alert dialog</AlertDialogTitle>
            <AlertDialogDescription render={<div />}>{list}</AlertDialogDescription>
          </AlertDialogContent>
        </AlertDialog>
        <Drawer defaultOpen>
          <DrawerContent>
            <DrawerTitle>Drawer</DrawerTitle>
            <DrawerDescription render={<div />}>{list}</DrawerDescription>
          </DrawerContent>
        </Drawer>
      </>,
    );
    for (const name of ["Dialog", "Alert dialog", "Drawer"]) {
      const popup = (await screen.findByText(name)).closest(
        '[role="dialog"], [role="alertdialog"]',
      );
      await waitFor(() => expect(popup).toHaveAccessibleDescription("12 files"));
    }
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  // The type checks run in npm run typecheck; Vitest itself does not check types.
  it("gives its children the payload of the trigger that opened it, with its type", async () => {
    render(
      <Dialog<Member>>
        {({ payload }) => (
          <>
            <DialogTrigger payload={ada}>Ada</DialogTrigger>
            <DialogTrigger payload={grace}>Grace</DialogTrigger>
            <DialogContent>
              {/* @ts-expect-error a Member has no phone, so the payload has its type */}
              <p>{payload?.phone}</p>
              <DialogTitle>{payload?.name}</DialogTitle>
            </DialogContent>
          </>
        )}
      </Dialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Grace" }));
    expect(await screen.findByRole("dialog", { name: "Grace Hopper" })).toBeInTheDocument();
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
      expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    }
  });

  it("takes a Base UI handle, whose type its triggers and its children follow", async () => {
    const handle = BaseDialog.createHandle<Member>();
    render(
      <>
        <MemberTrigger handle={handle} payload={ada}>
          Ada
        </MemberTrigger>
        <DialogTrigger handle={handle} payload={grace}>
          Grace
        </DialogTrigger>
        {/* @ts-expect-error the handle is for a Member, and this payload lacks its email */}
        <DialogTrigger handle={handle} payload={{ name: "Ada Lovelace" }} />
        <MemberDialog handle={handle}>
          {({ payload }) => (
            <DialogContent>
              <DialogTitle>{payload?.email}</DialogTitle>
            </DialogContent>
          )}
        </MemberDialog>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Ada" }));
    expect(await screen.findByRole("dialog", { name: "ada@example.com" })).toBeInTheDocument();
  });

  it("leaves the payload unknown when nothing names its type", () => {
    const props: DialogProps = {
      // @ts-expect-error unknown until it is narrowed
      children: ({ payload }) => payload.name,
    };
    expect(props.children).toBeTypeOf("function");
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
