import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Toaster, toast } from "./toast.js";
import { type ToastProgressHandle, ToastTimer, toastProgress } from "./toast-extras.js";

afterEach(() => {
  vi.useRealTimers();
  act(() => toast.dismiss());
});

const bar = () => screen.getByRole("progressbar");
const figure = () => document.querySelector("[data-slot=toast-figure]");
const toasts = () => document.querySelectorAll("[data-slot=toast]:not([data-ending-style])");

/** Counts how often it is drawn. */
function Words({ onDraw, children }: { onDraw: () => void; children: string }) {
  onDraw();
  return children;
}

function begin(...args: Parameters<typeof toastProgress>): ToastProgressHandle {
  let handle: ToastProgressHandle | undefined;
  act(() => {
    handle = toastProgress(...args);
  });
  if (!handle) throw new Error("No toast");
  return handle;
}

describe("toastProgress", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it("shows a bar named by the title, and a figure for the eye alone", async () => {
    render(<Toaster />);
    const upload = begin("Uploading plan.pdf", { description: "2 of 10 MB" });
    await screen.findByText("Uploading plan.pdf");
    expect(bar()).toHaveAccessibleName("Uploading plan.pdf");
    expect(bar()).toHaveAttribute("aria-valuenow", "0");
    act(() => {
      vi.advanceTimersByTime(100);
      upload.update(42.9, "4 of 10 MB");
    });
    expect(bar()).toHaveAttribute("aria-valuenow", "42");
    expect(figure()).toHaveTextContent("42%");
    expect(figure()).toHaveAttribute("aria-hidden", "true");
    // In a live region, but silent: the words would be read ten times a second.
    expect(screen.getByText("4 of 10 MB")).toHaveAttribute("aria-live", "off");
    await expectNoA11yViolations(document.body);
  });

  it("draws the title once and at most ten figures a second", async () => {
    const onDraw = vi.fn();
    const figures: (string | null)[] = [];
    render(<Toaster />);
    const upload = begin(<Words onDraw={onDraw}>Uploading</Words>);
    await screen.findByText("Uploading");
    const drawn = onDraw.mock.calls.length;
    const seen = new MutationObserver(() => figures.push(figure()?.textContent ?? null));
    seen.observe(figure() as Element, { characterData: true, subtree: true, childList: true });
    for (let n = 1; n <= 100; n++) {
      await act(async () => {
        upload.update(n);
        vi.advanceTimersByTime(10);
      });
    }
    act(() => vi.advanceTimersByTime(100));
    await Promise.resolve();
    seen.disconnect();
    expect(onDraw).toHaveBeenCalledTimes(drawn);
    expect(figures.length).toBeGreaterThan(5);
    expect(figures.length).toBeLessThanOrEqual(13);
    // The last one always arrives.
    expect(figure()).toHaveTextContent("100%");
  });

  it("draws a figure that goes back, and none for an unknown length", async () => {
    render(<Toaster />);
    const upload = begin("Uploading", { progress: 60 });
    await screen.findByText("60%");
    act(() => {
      upload.update(20);
      vi.advanceTimersByTime(100);
    });
    expect(figure()).toHaveTextContent("20%");
    act(() => {
      upload.update(null);
      vi.advanceTimersByTime(100);
    });
    expect(figure()).toBeNull();
    expect(bar()).not.toHaveAttribute("aria-valuenow");
    act(() => {
      upload.update(140);
      vi.advanceTimersByTime(100);
    });
    expect(figure()).toHaveTextContent("100%");
  });

  it("stays until its end, which is said once in the same toast and then goes", async () => {
    render(<Toaster />);
    const upload = begin("Uploading");
    await screen.findByText("Uploading");
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText("Uploading")).toBeInTheDocument();
    act(() => upload.success("plan.pdf is uploaded"));
    expect(screen.getAllByText("plan.pdf is uploaded")).toHaveLength(1);
    expect(toasts()).toHaveLength(1);
    expect(screen.queryByRole("progressbar")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(5100);
    });
    await waitFor(() => expect(screen.queryByText("plan.pdf is uploaded")).toBeNull());
  });

  it("goes on in the same toast when it is tried again", async () => {
    render(<Toaster />);
    const upload = begin("Uploading");
    await screen.findByText("Uploading");
    act(() => {
      upload.error(new Error("The connection was lost"), { retry: () => upload.update(5) });
    });
    const failed = await screen.findByRole("alertdialog", { name: "The connection was lost" });
    fireEvent.click(within(failed).getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("5%")).toBeInTheDocument();
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]).toHaveTextContent("Uploading");
  });

  it("keeps the last line of detail, also one that waits to be drawn", async () => {
    render(<Toaster />);
    const upload = begin("Uploading");
    await screen.findByText("Uploading");
    act(() => {
      upload.update(10, "1 of 10 MB");
      upload.update(20, "2 of 10 MB");
      upload.update(21);
      vi.advanceTimersByTime(100);
    });
    expect(figure()).toHaveTextContent("21%");
    expect(screen.getByText("2 of 10 MB")).toBeInTheDocument();
  });

  it("takes no figure that comes late, after it has ended well", async () => {
    render(<Toaster />);
    const upload = begin("Uploading");
    await screen.findByText("Uploading");
    act(() => {
      upload.success("plan.pdf is uploaded");
      upload.update(99);
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText("plan.pdf is uploaded")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("stays closed while it goes on, and shows its end", async () => {
    render(<Toaster />);
    const upload = begin("Uploading");
    fireEvent.click(await screen.findByLabelText("Close"));
    await waitFor(() => expect(screen.queryByText("Uploading")).toBeNull());
    act(() => {
      upload.update(50);
      vi.advanceTimersByTime(100);
    });
    expect(toasts()).toHaveLength(0);
    act(() => upload.success("Uploaded"));
    expect(await screen.findByText("Uploaded")).toBeInTheDocument();
  });

  it("comes back with the last figure when another Toaster takes over", async () => {
    const { unmount } = render(<Toaster />);
    const upload = begin("Uploading");
    act(() => {
      toast("Saved");
    });
    await screen.findByText("Saved");
    unmount();
    act(() => {
      vi.advanceTimersByTime(100);
      upload.update(70);
    });
    render(<Toaster />);
    expect(await screen.findByText("70%")).toBeInTheDocument();
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("comes back after newer toasts have pushed it off", async () => {
    render(<Toaster limit={1} />);
    begin("Uploading");
    act(() => {
      toast("Saved");
    });
    const hidden = (await screen.findByText("Uploading")).closest("[data-slot=toast]");
    expect(hidden).toHaveAttribute("data-limited");
    act(() => {
      vi.advanceTimersByTime(5100);
    });
    await waitFor(() => expect(hidden).not.toHaveAttribute("data-limited"));
  });

  it("closes a kept toast that is dismissed while no Toaster is there", async () => {
    const onClose = vi.fn();
    const { unmount } = render(<Toaster />);
    const upload = begin("Uploading", { onClose });
    await screen.findByText("Uploading");
    unmount();
    act(() => upload.dismiss());
    expect(onClose).toHaveBeenCalledTimes(1);
    render(<Toaster />);
    expect(screen.queryByText("Uploading")).toBeNull();
  });
});

describe("what toast() takes since then", () => {
  it("lets one of two buttons count, and then closes", async () => {
    const calls: string[] = [];
    render(<Toaster />);
    act(() => {
      toast("Report is ready", {
        action: { label: "Open", onClick: () => calls.push("open") },
        secondaryAction: { label: "Later", onClick: () => calls.push("later") },
      });
    });
    const later = await screen.findByRole("button", { name: "Later" });
    const open = screen.getByRole("button", { name: "Open" });
    act(() => {
      later.click();
      open.click();
      later.click();
    });
    expect(calls).toEqual(["later"]);
    await waitFor(() => expect(screen.queryByText("Report is ready")).toBeNull());
  });

  it("waits for a second button as it does for an action", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Toaster />);
    act(() => {
      toast("Report is ready", { secondaryAction: { label: "Later", onClick() {} } });
    });
    await screen.findByText("Report is ready");
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText("Report is ready")).toBeInTheDocument();
  });

  it("takes a picture, another icon in the status's disc, or none", async () => {
    render(<Toaster limit={5} />);
    act(() => {
      toast("Ada wrote to you", { icon: <b data-testid="picture">A</b> });
      toast.success("Archived", { icon: <b data-testid="sign">x</b> });
      toast.error("Failed", { icon: null });
    });
    const picture = await screen.findByTestId("picture");
    expect(picture.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(picture.parentElement).not.toHaveClass("rounded-full");
    expect(screen.getByTestId("sign").parentElement).toHaveClass("bg-success");
    const failed = screen.getByRole("alertdialog", { name: "Failed" });
    expect(failed.querySelector("[data-slot=toast-icon]")).toBeNull();
  });

  it("closes one that can't be dismissed by Escape alone", async () => {
    render(<Toaster />);
    act(() => {
      toast("Moving 4,000 files", { dismissible: false, timeout: 0 });
    });
    const item = await screen.findByRole("dialog", { name: "Moving 4,000 files" });
    expect(within(item).queryByRole("button")).toBeNull();
    act(() => item.focus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Moving 4,000 files")).toBeNull());
  });

  it("draws the time left only where there is one", async () => {
    render(<Toaster limit={5} />);
    act(() => {
      toast("Goes", { showTimer: true });
      toast("Stays", { showTimer: true, timeout: 0 });
      toast("Plain");
    });
    const lineOf = (name: string) =>
      screen.getByRole("dialog", { name }).querySelector("[data-slot=toast-timer]");
    await screen.findByText("Plain");
    expect(lineOf("Goes")).toHaveAttribute("aria-hidden", "true");
    expect(lineOf("Goes")).toHaveClass("motion-reduce:hidden");
    expect(lineOf("Stays")).toBeNull();
    expect(lineOf("Plain")).toBeNull();
  });

  it("draws no line outside a toast, and the ring's middle alone", () => {
    const { container } = render(
      <>
        <ToastTimer />
        <ToastTimer shape="ring">!</ToastTimer>
      </>,
    );
    expect(container.children).toHaveLength(1);
    expect(container).toHaveTextContent("!");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("puts a pile into a box as high as all of them, with the older ones behind", async () => {
    render(<Toaster stack="pile" />);
    act(() => {
      toast("First");
      toast("Second");
    });
    const first = (await screen.findByText("First")).closest("[data-slot=toast]");
    const second = screen.getByText("Second").closest("[data-slot=toast]");
    expect(first?.parentElement).toHaveAttribute("data-slot", "toast-pile");
    expect(first).toHaveClass("not-data-expanded:[&>*]:opacity-0");
    expect(second).not.toHaveClass("not-data-expanded:[&>*]:opacity-0");
    // Still read out, and still there for a screen reader that walks through the page.
    expect(screen.getByRole("dialog", { name: "First" })).toBeInTheDocument();
  });

  it("fills a solid toast with its status", async () => {
    render(<Toaster appearance="solid" />);
    act(() => {
      toast.success("Saved", { action: { label: "Undo", onClick() {} } });
    });
    const saved = await screen.findByRole("dialog", { name: "Saved" });
    expect(saved).toHaveClass("bg-success", "text-success-foreground");
    expect(saved).not.toHaveClass("bg-popover");
    await expectNoA11yViolations(document.body);
  });
});
