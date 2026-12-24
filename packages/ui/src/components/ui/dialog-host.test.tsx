import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { lazy, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
} from "./alert-dialog.js";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "./dialog.js";
import { DialogHost, type HostedDialogProps, openDialog, useDialogHost } from "./dialog-host.js";
import { Drawer, DrawerContent, DrawerTitle } from "./drawer.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

type Role = "editor" | "viewer";

interface RoleDialogProps extends HostedDialogProps<Role> {
  title?: string;
}

function RoleDialog({ title = "Role", close, ...dialog }: RoleDialogProps) {
  return (
    <Dialog {...dialog}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <button type="button" onClick={() => close("editor")}>
          Editor
        </button>
        {/* Closes the dialog twice over: the first answer counts. */}
        <DialogClose onClick={() => close("viewer")}>Viewer</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

const crash = new Error("No such member");
function Broken(): never {
  throw crash;
}

/** Opens one from a menu, and one from a button. */
function Members() {
  const [role, setRole] = useState<Role>();
  return (
    <>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={async () => setRole(await ask())}>Change role</MenuItem>
        </MenuContent>
      </Menu>
      <button type="button" onClick={async () => setRole(await ask())}>
        Change
      </button>
      <output>{role}</output>
      <DialogHost />
    </>
  );
}

function Panel({ host }: { host?: string | undefined }) {
  const dialogs = useDialogHost();
  return (
    <button
      type="button"
      onClick={() => void dialogs.open<Role>((dialog) => <RoleDialog {...dialog} />, { host })}
    >
      Open here
    </button>
  );
}

function SignOut() {
  const { closeAll } = useDialogHost();
  return (
    <button type="button" onClick={closeAll}>
      Sign out
    </button>
  );
}

const ask = (title?: string, options?: Parameters<typeof openDialog>[1]) =>
  openDialog<Role>((dialog) => <RoleDialog {...dialog} title={title ?? "Role"} />, options);

/** Opens one and waits for it. */
async function askNow(title = "Role", options?: Parameters<typeof openDialog>[1]) {
  let answer: Promise<Role | undefined> = Promise.resolve(undefined);
  act(() => {
    answer = ask(title, options);
  });
  await screen.findByRole("dialog", { name: title });
  return { answer };
}

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const gone = () => waitFor(() => expect(document.querySelector("[role*=dialog]")).toBeNull());

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("openDialog", () => {
  it("answers with what the dialog was closed with, and takes it out", async () => {
    render(<DialogHost />);
    const { answer } = await askNow();
    await press("Editor");
    expect(await answer).toBe("editor");
    expectTypeOf(answer).toEqualTypeOf<Promise<Role | undefined>>();
    await gone();
  });

  it("takes the first answer of a button that also closes the dialog", async () => {
    render(<DialogHost />);
    const { answer } = await askNow();
    await press("Viewer");
    expect(await answer).toBe("viewer");
    await gone();
  });

  it.each([
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["the close button", () => press("Close")],
  ])("answers undefined on %s", async (_, dismiss) => {
    render(<DialogHost />);
    const { answer } = await askNow();
    await dismiss();
    expect(await answer).toBeUndefined();
    await gone();
  });

  it("opens an alert dialog and a drawer the same way", async () => {
    render(<DialogHost />);
    let answer: Promise<boolean | undefined> = Promise.resolve(undefined);
    act(() => {
      answer = openDialog<boolean>(({ close, ...dialog }) => (
        <AlertDialog {...dialog}>
          <AlertDialogContent>
            <AlertDialogTitle>Delete it?</AlertDialogTitle>
            <AlertDialogClose onClick={() => close(true)}>Delete</AlertDialogClose>
          </AlertDialogContent>
        </AlertDialog>
      ));
    });
    await screen.findByRole("alertdialog", { name: "Delete it?" });
    await press("Delete");
    expect(await answer).toBe(true);
    await gone();
    act(() => {
      void openDialog((dialog) => (
        <Drawer {...dialog}>
          <DrawerContent>
            <DrawerTitle>Filters</DrawerTitle>
          </DrawerContent>
        </Drawer>
      ));
    });
    expect(await screen.findByRole("dialog", { name: "Filters" })).toBeInTheDocument();
    await press("Close");
    await gone();
  });

  it("closes a stack from the top, one Escape at a time", async () => {
    render(<DialogHost />);
    const { answer: first } = await askNow("First");
    const { answer: second } = await askNow("Second");
    expect(document.querySelectorAll("[data-slot=dialog-backdrop]")).toHaveLength(2);
    const above = screen.getByRole("dialog", { name: "Second" });
    await waitFor(() => expect(above.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    expect(await second).toBeUndefined();
    await waitFor(() => expect(screen.queryByText("Second")).toBeNull());
    expect(screen.getByRole("dialog", { name: "First" })).toBeInTheDocument();
    await press("Editor");
    expect(await first).toBe("editor");
    await gone();
  });

  it("doesn't close the dialog below when Escape comes before focus has moved to the one on top", async () => {
    render(<DialogHost />);
    const { answer: first } = await askNow("First");
    const below = screen.getByRole("dialog", { name: "First" });
    const { answer: second } = await askNow("Second");
    fireEvent.keyDown(below, { key: "Escape" });
    // With React 18 the focus takes a little longer to get there.
    const above = screen.getByRole("dialog", { name: "Second" });
    await waitFor(() => expect(above.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    expect(await second).toBeUndefined();
    await waitFor(() => expect(screen.queryByText("Second")).toBeNull());
    await userEvent.click(within(below).getByText("Editor"));
    expect(await first).toBe("editor");
    await gone();
  });

  it("waits for a host that mounts later", async () => {
    const answer = ask("Early");
    render(
      <StrictMode>
        <DialogHost />
      </StrictMode>,
    );
    await screen.findByRole("dialog", { name: "Early" });
    await press("Editor");
    expect(await answer).toBe("editor");
    await gone();
  });

  it("warns after two seconds without a host", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    void ask("Lost", { host: "sidebar" });
    vi.advanceTimersByTime(1900);
    expect(warn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('<DialogHost name="sidebar" />'),
    );
  });

  it("opens one dialog for an id, and another once that one has closed", async () => {
    render(<DialogHost />);
    const { answer } = await askNow("Role", { id: "role" });
    expect(ask("Role", { id: "role" })).toBe(answer);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await press("Editor");
    expect(await answer).toBe("editor");
    // It may still be fading.
    const { answer: next } = await askNow("Again", { id: "role" });
    await press("Viewer");
    expect(await next).toBe("viewer");
    await gone();
  });

  it("closes when its signal is aborted, and doesn't open with one that is", async () => {
    render(<DialogHost />);
    const controller = new AbortController();
    const { answer } = await askNow("Role", { signal: controller.signal });
    act(() => controller.abort());
    expect(await answer).toBeUndefined();
    await gone();
    expect(await ask("Role", { signal: controller.signal })).toBeUndefined();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes out a dialog that never says it has closed", async () => {
    render(<DialogHost />);
    let answer: Promise<string | undefined> = Promise.resolve(undefined);
    act(() => {
      answer = openDialog<string>(({ open, close }) => (
        <button type="button" data-open={open} onClick={() => close("done")}>
          Own popup
        </button>
      ));
    });
    await press("Own popup");
    expect(await answer).toBe("done");
    // It has half a second for an animation of its own.
    expect(screen.getByRole("button", { name: "Own popup" })).toHaveAttribute("data-open", "false");
    await waitFor(() => expect(screen.queryByText("Own popup")).toBeNull());
  });

  it("throws on the server", () => {
    vi.stubGlobal("window", undefined);
    try {
      expect(() => ask()).toThrow("openDialog works in the browser only");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("DialogHost", () => {
  it("answers every dialog when it goes away for good", async () => {
    const { unmount } = render(<DialogHost />);
    const { answer: first } = await askNow("First");
    const { answer: second } = await askNow("Second");
    unmount();
    expect(await first).toBeUndefined();
    expect(await second).toBeUndefined();
    render(<DialogHost />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps its dialogs when a new layout brings the host along", async () => {
    const { rerender } = render(<DialogHost key="one" />);
    await askNow();
    rerender(<DialogHost key="two" />);
    expect(await screen.findByRole("dialog", { name: "Role" })).toBeInTheDocument();
    await press("Editor");
    await gone();
  });

  it("shows a dialog once with two hosts of one name", async () => {
    render(
      <>
        <DialogHost />
        <DialogHost />
      </>,
    );
    await askNow();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await press("Editor");
    await gone();
  });

  it("takes out only the dialog that crashed, and tells onError", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onError = vi.fn();
    render(<DialogHost onError={onError} />);
    const { answer: healthy } = await askNow("Healthy");
    let broken: Promise<unknown> = Promise.resolve("never");
    act(() => {
      broken = openDialog(() => <Broken />);
    });
    expect(await broken).toBeUndefined();
    expect(onError).toHaveBeenCalledExactlyOnceWith(crash);
    expect(screen.getByRole("dialog", { name: "Healthy" })).toBeInTheDocument();
    await press("Editor");
    expect(await healthy).toBe("editor");
    await gone();
  });

  it("leaves the app in view while a dialog loads", async () => {
    let load: (module: { default: typeof RoleDialog }) => void = () => {};
    const Lazy = lazy(
      () =>
        new Promise<{ default: typeof RoleDialog }>((resolve) => {
          load = resolve;
        }),
    );
    render(
      <DialogHost>
        <p>The app</p>
      </DialogHost>,
    );
    act(() => {
      void openDialog<Role>((dialog) => <Lazy {...dialog} />);
    });
    expect(screen.getByText("The app")).toBeVisible();
    await act(async () => load({ default: RoleDialog }));
    await screen.findByRole("dialog", { name: "Role" });
    await press("Editor");
    await gone();
  });

  it("renders only its children on the server", () => {
    expect(renderToString(<DialogHost>App</DialogHost>)).toBe("App");
  });

  it("has no axe violations with a dialog open", async () => {
    render(<DialogHost />);
    await askNow();
    await expectNoA11yViolations(document.body);
    await press("Editor");
    await gone();
  });
});

describe("focus", () => {
  it("goes back to a text area in a box that can have focus itself", async () => {
    render(
      <>
        <section tabIndex={-1} aria-label="Notes">
          <textarea aria-label="Note" />
        </section>
        <DialogHost />
      </>,
    );
    screen.getByLabelText("Note").focus();
    let answer: Promise<string | undefined> = Promise.resolve(undefined);
    act(() => {
      // Not a Dialog of ours, which gives focus back by itself.
      answer = openDialog<string>(({ close }) => (
        <button type="button" onClick={() => close("done")}>
          Own popup
        </button>
      ));
    });
    await press("Own popup");
    expect(await answer).toBe("done");
    await waitFor(() => expect(screen.queryByText("Own popup")).toBeNull());
    await waitFor(() => expect(screen.getByLabelText("Note")).toHaveFocus());
  });

  it("goes back to the button that opened it", async () => {
    render(<Members />);
    await press("Change");
    await screen.findByRole("dialog");
    await press("Editor");
    await gone();
    expect(screen.getByRole("status")).toHaveTextContent("editor");
    await waitFor(() => expect(screen.getByRole("button", { name: "Change" })).toHaveFocus());
  });

  it("goes to the menu's trigger after a menu item opened it", async () => {
    render(<Members />);
    await press("Actions");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));
    await screen.findByRole("dialog");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await userEvent.keyboard("{Escape}");
    await gone();
    await waitFor(() => expect(screen.getByRole("button", { name: "Actions" })).toHaveFocus());
  });
});

describe("useDialogHost", () => {
  // Panel hands on a `host` that is undefined: that names no other host.
  it("opens in the host around it, and closes all of that host's", async () => {
    render(
      <>
        <SignOut />
        <DialogHost />
        <DialogHost name="panel">
          <Panel />
        </DialogHost>
      </>,
    );
    const { answer } = await askNow("Main");
    act(() => screen.getByText("Open here").click());
    await screen.findByRole("dialog", { name: "Role" });
    act(() => screen.getByText("Sign out").click());
    expect(await answer).toBeUndefined();
    await waitFor(() => expect(screen.queryByText("Main")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Role" })).toBeInTheDocument();
  });
});
