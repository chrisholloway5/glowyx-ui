import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { statusChip, statusClasses } from "../../lib/status-styles.js";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog.js";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer.js";
import { Toaster, toast } from "./toast.js";

// Toasts are module state: nothing may carry over between tests.
afterEach(() => {
  vi.useRealTimers();
  act(() => toast.dismiss());
});

const statuses = ["info", "success", "warning", "error"] as const;
// The class lucide-react gives each status icon's svg.
const iconClasses = {
  info: "lucide-info",
  success: "lucide-circle-check",
  warning: "lucide-triangle-alert",
  error: "lucide-circle-x",
} as const;

/** How many live regions read `text` out: an alert, or a polite region the text isn't switched off in. */
function announcements(text: string): number {
  return Array.from(document.querySelectorAll("body *")).filter((el) => {
    if (el.childElementCount > 0 || el.textContent !== text) return false;
    const live = el.closest("[aria-live], [role=alert]");
    return (
      live !== null && live.getAttribute("aria-live") !== "off" && !el.closest("[aria-hidden]")
    );
  }).length;
}

describe("Toaster", () => {
  it("shows a toast with its title and description in the Notifications region", async () => {
    render(<Toaster />);
    act(() => {
      toast("Saved", { description: "Your profile is up to date." });
    });
    const region = screen.getByRole("region", { name: "Notifications" });
    expect(await within(region).findByText("Saved")).toBeInTheDocument();
    expect(within(region).getByText("Your profile is up to date.")).toBeInTheDocument();
  });

  it("names the region with label", () => {
    render(<Toaster label="Notifications fr" />);
    expect(screen.getByRole("region", { name: "Notifications fr" })).toBeInTheDocument();
  });

  it.each(statuses)("shows a %s toast with its chip and icon", async (status) => {
    render(<Toaster />);
    act(() => {
      toast[status]("Done");
    });
    await waitFor(() => expect(document.querySelector("[data-slot=toast-icon]")).not.toBeNull());
    const chip = document.querySelector("[data-slot=toast-icon]");
    expect(chip).toHaveAttribute("aria-hidden", "true");
    for (const name of [...statusChip.split(" "), ...statusClasses[status].split(" ")]) {
      expect(chip, name).toHaveClass(name);
    }
    expect(chip?.querySelector("svg")).toHaveClass(iconClasses[status]);
  });

  it("shows a plain toast with no chip", async () => {
    render(<Toaster />);
    act(() => {
      toast("Plain");
    });
    await screen.findByText("Plain");
    expect(document.querySelector("[data-slot=toast-icon]")).toBeNull();
  });

  it("reads an error at once", async () => {
    render(<Toaster />);
    act(() => {
      toast.error("Payment failed");
    });
    const toastElement = await screen.findByRole("alertdialog", { name: "Payment failed" });
    expect(toastElement).toHaveTextContent("Payment failed");
    // What makes it read at once: Base UI renders a visually hidden alert with its text.
    expect(screen.getByRole("alert")).toHaveTextContent(/^Payment failed$/);
  });

  describe.each(["plain", "loading", ...statuses] as const)("%s toasts", (type) => {
    const role = type === "error" ? "alertdialog" : "dialog";
    const action = { label: "Retry", onClick() {} };
    function show(title: string) {
      if (type === "loading") {
        toast.promise(new Promise(() => {}), { loading: title, success: "", error: "" });
      } else {
        const make = type === "plain" ? toast : toast[type];
        make(title, { description: `More on ${title}`, timeout: 0, action });
      }
    }

    it.each([1, 3])(
      "shows a screen reader its buttons without focus, %s on screen",
      async (count) => {
        const titles = ["First", "Second", "Third"].slice(0, count);
        render(<Toaster />);
        act(() => {
          for (const title of titles) show(title);
        });
        // findByRole and getByRole leave out what assistive technology can't reach.
        const region = screen.getByRole("region", { name: "Notifications" });
        for (const title of titles) {
          const item = within(await within(region).findByRole(role, { name: title }));
          expect(item.getByRole("button", { name: "Close" })).toBeInTheDocument();
          if (type !== "loading") {
            expect(item.getByRole("button", { name: "Retry" })).toBeInTheDocument();
          }
        }
        await expectNoA11yViolations(document.body);
      },
    );

    it("are announced once", async () => {
      render(<Toaster />);
      act(() => {
        for (const title of ["First", "Second", "Third"]) show(title);
      });
      await screen.findByRole(role, { name: "Third" });
      for (const title of ["First", "Second", "Third"]) {
        expect(announcements(title), title).toBe(1);
        if (type !== "loading") expect(announcements(`More on ${title}`)).toBe(1);
      }
    });
  });

  it("reads an error over an open modal, with another error on screen before it opened", async () => {
    render(
      <>
        <Toaster />
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogContent>
        </Dialog>
      </>,
    );
    act(() => {
      toast.error("Upload failed");
    });
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByRole("dialog", { name: "Edit profile" });
    act(() => {
      toast.error("Save failed");
    });
    await screen.findByRole("alertdialog", { name: "Save failed" });
    expect(announcements("Save failed")).toBe(1);
  });

  it("reads an error at once when its options leave priority undefined", async () => {
    render(<Toaster />);
    act(() => {
      toast.error("Payment failed", { priority: undefined });
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(/^Payment failed$/);
  });

  it("lets the options of an error say otherwise", async () => {
    render(<Toaster />);
    act(() => {
      toast.error("Payment failed", { priority: "low" });
    });
    expect(await screen.findByRole("dialog", { name: "Payment failed" })).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("runs its action, then closes", async () => {
    const onClick = vi.fn();
    render(<Toaster />);
    act(() => {
      toast("Archived", { action: { label: "Undo", onClick } });
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Archived")).toBeNull());
  });

  it("runs its action once when it is double-clicked", async () => {
    const onClick = vi.fn();
    render(<Toaster />);
    act(() => {
      toast("Archived", { action: { label: "Undo", onClick } });
    });
    const undo = await screen.findByRole("button", { name: "Undo" });
    // Both presses land before the toast has faded.
    act(() => {
      undo.click();
      undo.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Archived")).toBeNull());
  });

  it("runs the action of a toast shown again with its id", async () => {
    const onClick = vi.fn();
    const retry = { label: "Retry", onClick };
    render(<Toaster />);
    act(() => {
      toast.error("Upload failed", { id: "upload", action: retry });
    });
    await userEvent.click(await screen.findByRole("button", { name: "Retry" }));
    act(() => {
      toast.error("Failed again", { id: "upload", action: retry });
    });
    const again = await screen.findByRole("alertdialog", { name: "Failed again" });
    await userEvent.click(within(again).getByRole("button", { name: "Retry" }));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("keeps a toast that its action shows with the same id", async () => {
    const calls: string[] = [];
    render(<Toaster />);
    act(() => {
      toast("Archived", {
        id: "archive",
        action: { label: "Undo", onClick: () => toast("Restored", { id: "archive" }) },
      });
      toast("Moved", {
        id: "move",
        onClose: () => calls.push("close"),
        action: { label: "Put back", onClick: () => calls.push("action") },
      });
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(await screen.findByText("Restored")).toBeInTheDocument();
    // An action that shows nothing with its own id closes its toast, and runs before onClose.
    await userEvent.click(screen.getByRole("button", { name: "Put back" }));
    await waitFor(() => expect(screen.queryByText("Moved")).toBeNull());
    expect(calls).toEqual(["action", "close"]);
    expect(document.querySelector("[data-slot=toast]:not([data-ending-style])")).toHaveTextContent(
      "Restored",
    );
  });

  it("answers a click on another toast's button straight after the last", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Toaster />);
    act(() => {
      toast("Archived", { action: { label: "Undo", onClick } });
      toast("Moved", { action: { label: "Put back", onClick } });
    });
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await user.click(screen.getByRole("button", { name: "Put back" }));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("closes with its close button, named by closeLabel", async () => {
    const { unmount } = render(<Toaster />);
    act(() => {
      toast("One");
    });
    await userEvent.click(await screen.findByLabelText("Close"));
    await waitFor(() => expect(screen.queryByText("One")).toBeNull());
    unmount();
    render(<Toaster closeLabel="Fermer" />);
    act(() => {
      toast("Two");
    });
    expect(await screen.findByLabelText("Fermer")).toBeInTheDocument();
    expect(screen.queryByLabelText("Close")).toBeNull();
  });

  it("closes after its timeout", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Toaster />);
    act(() => {
      toast("Soon gone", { timeout: 1000 });
    });
    expect(await screen.findByText("Soon gone")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(screen.getByText("Soon gone")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    await waitFor(() => expect(screen.queryByText("Soon gone")).toBeNull());
  });

  it("keeps a toast with timeout={0} on the Toaster until it is closed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Toaster timeout={0} />);
    act(() => {
      toast("Stays");
    });
    await screen.findByText("Stays");
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText("Stays")).toBeInTheDocument();
  });

  it("keeps a toast with an action until it is closed, unless the call names a timeout", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const action = { label: "Undo", onClick() {} };
    render(<Toaster />);
    act(() => {
      toast("Archived", { action });
      toast("Moved", { action, timeout: undefined });
      toast("Copied", { action, timeout: 5000 });
    });
    await screen.findByText("Copied");
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    await waitFor(() => expect(screen.queryByText("Copied")).toBeNull());
    expect(screen.getByText("Archived")).toBeInTheDocument();
    expect(screen.getByText("Moved")).toBeInTheDocument();
  });

  it("brings back a toast with an action that newer ones pushed past the limit", async () => {
    const onClick = vi.fn();
    render(<Toaster limit={1} />);
    act(() => {
      toast("Archived", { action: { label: "Undo", onClick } });
      toast("Moved", { action: { label: "Undo", onClick() {} } });
    });
    const older = (await screen.findByText("Archived")).closest("[data-slot=toast]");
    expect(older).toHaveAttribute("data-limited");
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Moved" })).getByRole("button", { name: "Undo" }),
    );
    await waitFor(() => expect(older).not.toHaveAttribute("data-limited"));
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows the message of an Error given as its title or description", async () => {
    render(<Toaster />);
    act(() => {
      toast.error(new Error("Card declined"), { description: new TypeError("Try another card") });
    });
    const failure = await screen.findByRole("alertdialog", { name: "Card declined" });
    expect(within(failure).getByText("Try another card")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Card declinedTry another card");
  });

  it.each([
    ["error function", (error: unknown) => error as Error],
    ["error message", new Error("no network")],
  ])("shows the message of an Error that is toast.promise's %s", async (_, error) => {
    const failed = Promise.reject(new Error("no network"));
    failed.catch(() => {});
    render(<Toaster />);
    act(() => {
      toast.promise(failed, { loading: "Uploading…", success: "Uploaded", error });
    });
    expect(await screen.findByRole("alertdialog", { name: "no network" })).toBeInTheDocument();
  });

  it("shows the message of anything thrown that has one", async () => {
    render(<Toaster />);
    // What `throw await response.json()` gives a .catch, where the reason is `any` too.
    const reason = JSON.parse('{ "message": "No rows", "code": 1 }');
    act(() => {
      toast.error(reason, { description: reason });
    });
    const failure = await screen.findByRole("alertdialog", { name: "No rows" });
    expect(failure).toHaveAccessibleDescription("No rows");
  });

  it.each([
    ["undefined", undefined],
    ["an empty string", ""],
    ["an Error without a message", new Error("")],
  ])("says that something failed when an error's title is %s", async (_, title) => {
    render(<Toaster />);
    act(() => {
      toast.error(title);
    });
    expect(await screen.findByRole("alertdialog", { name: "Error" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/^Error$/);
  });

  it("calls onClose when the toast closes", async () => {
    const onClose = vi.fn();
    render(<Toaster />);
    act(() => {
      toast("Closing", { onClose });
    });
    await userEvent.click(await screen.findByLabelText("Close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows loading, then the outcome, for toast.promise", async () => {
    let resolve: (value: string) => void = () => {};
    const upload = new Promise<string>((done) => {
      resolve = done;
    });
    render(<Toaster />);
    let returned: Promise<string> | undefined;
    act(() => {
      returned = toast.promise(upload, {
        loading: "Uploading…",
        success: (name) => `Uploaded ${name}`,
        error: "Upload failed",
      });
    });
    expect(returned).toBe(upload);
    await screen.findByText("Uploading…");
    const chip = document.querySelector("[data-slot=toast-icon]");
    for (const name of [...statusChip.split(" "), ...statusClasses.default.split(" ")]) {
      expect(chip, name).toHaveClass(name);
    }
    expect(chip?.querySelector("svg")).toHaveClass("lucide-loader-circle", "animate-spin");
    expect(chip?.querySelector("svg")).toHaveAttribute("data-slot", "toast-spinner");
    await act(async () => {
      resolve("photo.png");
      await upload;
    });
    expect(await screen.findByText("Uploaded photo.png")).toBeInTheDocument();
    expect(screen.queryByText("Uploading…")).toBeNull();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(document.querySelector("[data-slot=toast-icon] svg")).toHaveClass("lucide-circle-check");
  });

  it("shows the error message when the promise rejects", async () => {
    const failed = Promise.reject(new Error("no network"));
    failed.catch(() => {});
    render(<Toaster />);
    act(() => {
      toast
        .promise(failed, {
          loading: "Uploading…",
          success: "Uploaded",
          error: (error) => `Failed: ${(error as Error).message}`,
        })
        .catch(() => {});
    });
    const failure = await screen.findByRole("alertdialog");
    expect(failure).toHaveTextContent("Failed: no network");
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
  });

  it("shows a toast.promise's error, read at once, when it rejects after its loading toast was closed", async () => {
    let fail: (error: Error) => void = () => {};
    const save = new Promise<void>((_, reject) => {
      fail = reject;
    });
    save.catch(() => {});
    render(<Toaster />);
    act(() => {
      toast.promise(save, { loading: "Saving…", success: "Saved", error: "Save failed" });
    });
    await userEvent.click(await screen.findByLabelText("Close"));
    await waitFor(() => expect(screen.queryByText("Saving…")).toBeNull());
    await act(async () => {
      fail(new Error("offline"));
      await save.catch(() => {});
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(/^Save failed$/);
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
  });

  it("shows a toast.promise's success when it resolves while its loading toast is closing", async () => {
    let finish: () => void = () => {};
    const save = new Promise<void>((done) => {
      finish = done;
    });
    render(<Toaster />);
    act(() => {
      toast.promise(save, { loading: "Saving…", success: "Saved", error: "Save failed" });
    });
    await screen.findByText("Saving…");
    // Closed and settled in one turn, so the loading toast is still on its way out.
    await act(async () => {
      toast.dismiss();
      finish();
      await save;
    });
    expect(await screen.findByText("Saved")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Saving…")).toBeNull());
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
  });

  it("dismisses one toast, or every toast", async () => {
    render(<Toaster />);
    let first = "";
    act(() => {
      first = toast("First");
      toast("Second");
    });
    await screen.findByText("Second");
    act(() => toast.dismiss(first));
    await waitFor(() => expect(screen.queryByText("First")).toBeNull());
    expect(screen.getByText("Second")).toBeInTheDocument();
    act(() => toast.dismiss());
    await waitFor(() => expect(screen.queryByText("Second")).toBeNull());
  });

  it("uses the id it is given, and returns it", async () => {
    render(<Toaster />);
    let id = "";
    act(() => {
      id = toast("Mine", { id: "mine" });
    });
    expect(id).toBe("mine");
    await screen.findByText("Mine");
  });

  it("replaces a toast shown again with its id, keeping nothing the new call leaves out", async () => {
    render(<Toaster />);
    act(() => {
      toast("Uploading", {
        id: "upload",
        description: "3 files",
        action: { label: "Cancel", onClick() {} },
      });
    });
    await screen.findByText("3 files");
    act(() => {
      toast.success("Uploaded", { id: "upload" });
    });
    expect(await screen.findByText("Uploaded")).toBeInTheDocument();
    expect(screen.queryByText("3 files")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(document.querySelector("[data-slot=toast-action]")).toBeNull();
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
  });

  it("drops the first call's onClose from a toast shown again with its id", async () => {
    const onClose = vi.fn();
    render(<Toaster />);
    act(() => {
      toast("Uploading", { id: "upload", onClose });
    });
    await screen.findByText("Uploading");
    act(() => {
      toast.success("Uploaded", { id: "upload" });
    });
    await userEvent.click(await screen.findByLabelText("Close"));
    await waitFor(() => expect(screen.queryByText("Uploaded")).toBeNull());
    expect(onClose).not.toHaveBeenCalled();
  });

  it("gives a toast shown again with its id the Toaster's timeout, not the first call's", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Toaster />);
    act(() => {
      toast("Uploading", { id: "upload", timeout: 0 });
    });
    await screen.findByText("Uploading");
    act(() => {
      toast.success("Uploaded", { id: "upload" });
    });
    expect(await screen.findByText("Uploaded")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4900);
    });
    expect(screen.getByText("Uploaded")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    await waitFor(() => expect(screen.queryByText("Uploaded")).toBeNull());
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(0);
  });

  it("puts at most limit toasts on screen", async () => {
    render(<Toaster limit={2} />);
    act(() => {
      toast("A");
      toast("B");
      toast("C");
    });
    await screen.findByText("C");
    expect(document.querySelectorAll("[data-slot=toast][data-limited]")).toHaveLength(1);
  });

  it("shows a toast() fired before the Toaster mounted", async () => {
    act(() => {
      toast("Welcome back");
    });
    render(<Toaster />);
    expect(await screen.findByText("Welcome back")).toBeInTheDocument();
  });

  it("keeps a queued toast's changes, and drops a dismissed one, before the Toaster mounts", async () => {
    act(() => {
      toast("Kept", { id: "kept" });
      toast("Kept, changed", { id: "kept" });
      const gone = toast("Gone");
      toast.dismiss(gone);
    });
    render(<Toaster />);
    expect(await screen.findByText("Kept, changed")).toBeInTheDocument();
    expect(screen.queryByText("Kept")).toBeNull();
    expect(screen.queryByText("Gone")).toBeNull();
  });

  it("finishes a toast.promise that started before the Toaster mounted", async () => {
    let resolve: () => void = () => {};
    const work = new Promise<void>((done) => {
      resolve = done;
    });
    act(() => {
      toast.promise(work, { loading: "Working…", success: "Done", error: "Failed" });
    });
    render(<Toaster />);
    await screen.findByText("Working…");
    await act(async () => {
      resolve();
      await work;
    });
    expect(await screen.findByText("Done")).toBeInTheDocument();
  });

  it("puts the viewport at its position", async () => {
    const { unmount } = render(<Toaster />);
    const viewport = document.querySelector("[data-slot=toast-viewport]");
    expect(defaultClasses(viewport)).toEqual(
      expect.arrayContaining(["right-4", "flex-col-reverse"]),
    );
    unmount();
    render(<Toaster position="top-center" />);
    expect(document.querySelector("[data-slot=toast-viewport]")).toHaveClass(
      "left-1/2",
      "-translate-x-1/2",
      "flex-col",
    );
  });

  // Base UI already leaves a modal open when the press isn't on its backdrop, so the modal=true cases pin
  // that. A non-modal popup is closed twice over by a toast press: as an outside press, and, once the
  // toast's button takes focus, as focus leaving it. The guard cancels both, and the toast buttons'
  // mousedown preventDefault keeps focus where it was, so that the popup can return it later.
  async function pressUndoOver(name: string, onOpenChange: ReturnType<typeof vi.fn>) {
    const onClick = vi.fn();
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    const dialog = await screen.findByRole("dialog", { name });
    expect(dialog).toHaveAttribute("data-open");
    act(() => {
      toast("Copied", { action: { label: "Undo", onClick } });
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    // A closing popup stays mounted while it exits, so being in the document proves nothing.
    expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
    expect(dialog).toHaveAttribute("data-open");
    expect(dialog).not.toHaveAttribute("data-closed");
  }

  it.each([true, false])(
    "pressing a toast's action keeps an open Dialog open (modal %s)",
    async (modal) => {
      const onOpenChange = vi.fn();
      render(
        <>
          <Toaster />
          <Dialog modal={modal} onOpenChange={onOpenChange}>
            <DialogTrigger>Open</DialogTrigger>
            <DialogContent>
              <DialogTitle>Edit profile</DialogTitle>
            </DialogContent>
          </Dialog>
        </>,
      );
      // The Toaster is already on the page when the dialog opens, as it is in a root layout.
      await pressUndoOver("Edit profile", onOpenChange);
    },
  );

  it.each([true, false])(
    "pressing a toast's action keeps an open Drawer open (modal %s)",
    async (modal) => {
      const onOpenChange = vi.fn();
      render(
        <>
          <Toaster />
          <Drawer modal={modal} onOpenChange={onOpenChange}>
            <DrawerTrigger>Open</DrawerTrigger>
            <DrawerContent>
              <DrawerTitle>Filters</DrawerTitle>
            </DrawerContent>
          </Drawer>
        </>,
      );
      await pressUndoOver("Filters", onOpenChange);
    },
  );

  it.each(["Dialog", "Drawer"] as const)(
    "a non-modal %s returns focus to its trigger after a toast press",
    async (kind) => {
      const popup =
        kind === "Dialog" ? (
          <Dialog modal={false}>
            <DialogTrigger>Open</DialogTrigger>
            <DialogContent>
              <DialogTitle>Popup</DialogTitle>
              <button type="button">Inside</button>
            </DialogContent>
          </Dialog>
        ) : (
          <Drawer modal={false}>
            <DrawerTrigger>Open</DrawerTrigger>
            <DrawerContent>
              <DrawerTitle>Popup</DrawerTitle>
              <button type="button">Inside</button>
            </DrawerContent>
          </Drawer>
        );
      render(
        <>
          <Toaster />
          {popup}
        </>,
      );
      const trigger = screen.getByRole("button", { name: "Open" });
      await userEvent.click(trigger);
      await screen.findByRole("dialog", { name: "Popup" });
      act(() => {
        toast("Copied", { action: { label: "Undo", onClick() {} } });
      });
      await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
      await userEvent.click(screen.getByRole("button", { name: "Inside" }));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );

  it("pressing a toast's action or close keeps focus where it was", async () => {
    render(
      <>
        <Toaster />
        <button
          type="button"
          onClick={() => toast("Copied", { timeout: 0, action: { label: "Undo", onClick() {} } })}
        >
          Notify
        </button>
      </>,
    );
    const notify = screen.getByRole("button", { name: "Notify" });
    await userEvent.click(notify);
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(notify).toHaveFocus();
    await userEvent.click(notify);
    await userEvent.click(await screen.findByLabelText("Close"));
    expect(notify).toHaveFocus();
  });

  it("merges className onto the viewport", () => {
    render(<Toaster className="extra" />);
    const viewport = screen.getByRole("region", { name: "Notifications" });
    expect(viewport).toHaveClass("extra", "fixed", "z-60");
    expect(viewport.className.endsWith("extra")).toBe(true);
    expect(viewport).toHaveAttribute("data-slot", "toast-viewport");
  });

  it("lets a caller's max-w- keep the toasts narrow at every width of the screen", () => {
    render(<Toaster className="max-w-xs" />);
    const viewport = screen.getByRole("region", { name: "Notifications" });
    // One of ours behind a breakpoint would stay beside it, and win.
    expect(viewport.className.split(" ").filter((name) => /(^|:)max-w-/.test(name))).toEqual([
      "max-w-xs",
    ]);
  });

  it("passes its ref, attributes and handlers to the viewport", async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    render(
      <Toaster
        ref={ref}
        id="toasts"
        style={{ zIndex: 100 }}
        data-testid="toasts"
        data-slot="mine"
        aria-describedby="hint"
        onKeyDown={onKeyDown}
      />,
    );
    const viewport = screen.getByRole("region", { name: "Notifications" });
    expect(ref.current).toBe(viewport);
    expect(viewport).toHaveAttribute("id", "toasts");
    expect(viewport).toHaveStyle({ zIndex: "100" });
    expect(viewport).toHaveAttribute("data-testid", "toasts");
    expect(viewport).toHaveAttribute("aria-describedby", "hint");
    // An open Dialog knows a press on a toast by it.
    expect(viewport).toHaveAttribute("data-slot", "toast-viewport");
    act(() => viewport.focus());
    await userEvent.keyboard("a");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("puts the toasts in its container", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const { unmount } = render(<Toaster container={root} />);
    act(() => {
      toast("Saved");
    });
    await waitFor(() => expect(root.querySelector("[data-slot=toast]")).toHaveTextContent("Saved"));
    expect(document.querySelector("[data-slot=toast-viewport]")).toBeNull();
    unmount();
    host.remove();
  });

  it("puts data-slot on every part", async () => {
    render(<Toaster />);
    act(() => {
      toast.success("Saved", { description: "All good.", action: { label: "Undo", onClick() {} } });
    });
    await screen.findByText("Saved");
    for (const slot of [
      "toast-viewport",
      "toast",
      "toast-icon",
      "toast-content",
      "toast-text",
      "toast-title",
      "toast-description",
      "toast-action",
      "toast-close",
    ]) {
      expect(document.querySelector(`[data-slot=${slot}]`), slot).not.toBeNull();
    }
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Toaster />)).not.toThrow();
  });

  it("has no axe violations with no toast and with a toast showing", async () => {
    render(<Toaster />);
    await expectNoA11yViolations(document.body);
    act(() => {
      toast.success("Saved", { description: "All good.", action: { label: "Undo", onClick() {} } });
    });
    await screen.findByText("Saved");
    await expectNoA11yViolations(document.body);
  });
});
