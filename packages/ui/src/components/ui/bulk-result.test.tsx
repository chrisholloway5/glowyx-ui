import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type BulkOutcome, BulkResult, type BulkResultOwnProps } from "./bulk-result.js";

const failed = (cause: string, n: number): BulkOutcome[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${cause}-${i}`,
    title: `${cause} ${i}`,
    href: `#${i}`,
    status: "failed",
    cause,
  }));
const outcomes: BulkOutcome[] = [
  { id: "ok", title: "Fine", status: "done" },
  ...failed("Locked", 1),
  ...failed("Address missing", 2),
  { id: "skip", title: "Row 4", status: "skipped" },
];
const verb = { done: "changed", failed: "couldn’t be changed" };
const view = (props: Partial<BulkResultOwnProps>) => (
  <BulkResult outcomes={outcomes} verb={verb} locale="en-US" {...props} />
);
const heads = () =>
  [...document.querySelectorAll("[data-slot=collapsible-trigger]")].map((head) => head.textContent);

const announced = () => document.querySelector("[data-slot=announcer]")?.textContent;

describe("BulkResult", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(
      <BulkResult ref={ref} className="opacity-50" outcomes={[]} verb={verb} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view({}))).toContain("1 changed, 1 left out, 3 couldn’t be changed");
  });

  it("has no axe violations", async () => {
    render(view({ onRetry: () => {}, onClose: () => {} }));
    await expectNoA11yViolations(document.body);
  });

  it("orders the groups by size, with those left out at the end", () => {
    render(view({}));
    expect(screen.getByRole("region")).toHaveAccessibleName(
      "1 changed, 1 left out, 3 couldn’t be changed",
    );
    expect(heads()).toEqual([
      "Address missing, 2 records",
      "Locked, 1 record",
      "Left out, 1 record",
    ]);
  });

  it("is one calm line when all is well", () => {
    render(view({ outcomes: [{ id: "a", title: "A", status: "done" }] }));
    expect(screen.getByRole("heading")).toHaveTextContent("1 changed");
    expect(document.querySelector("[data-slot=bulk-result-groups]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    [{ done: 3, skipped: 0, failed: 0 }, "well", "text-success"],
    [{ done: 3, skipped: 1, failed: 0 }, "well", "text-muted-foreground"],
    [{ done: 3, skipped: 1, failed: 1 }, "some", "text-destructive"],
    [{ done: 3, skipped: 0, failed: 1 }, "some", "text-destructive"],
    [{ done: 0, skipped: 0, failed: 1 }, "none", "text-destructive"],
    [{ done: 0, skipped: 2, failed: 0 }, "none", "text-muted-foreground"],
    [{ done: 0, skipped: 0, failed: 0 }, "none", "text-muted-foreground"],
  ])("says of %j that it went %s", (counts, state, colour) => {
    const { container } = render(view({ outcomes: [], counts }));
    expect(container.firstElementChild).toHaveAttribute("data-state", state);
    const icons = {
      "text-success": "lucide-circle-check",
      "text-destructive": "lucide-circle-x",
      "text-muted-foreground": "lucide-circle-slash",
    };
    const mark = container.querySelector("[data-slot=bulk-result-icon]");
    expect(mark).toHaveClass(colour, icons[colour as keyof typeof icons]);
  });

  it.each([undefined, "a text", new Error("")])(
    "has its own words when %o refuses",
    async (error) => {
      render(view({ onRetry: () => Promise.reject(error) }));
      fireEvent.click(screen.getByRole("button", { name: "Try this one again" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
    },
  );

  it("has a row of buttons only with something in it", () => {
    const row = () => document.querySelector("[data-slot=bulk-result-actions]")?.textContent;
    const well = outcomes.slice(0, 1);
    const { rerender } = render(view({ outcomes: well }));
    expect(row()).toBeUndefined();
    rerender(view({ outcomes: well, onClose: () => {} }));
    expect(row()).toBe("Close");
    rerender(view({ outcomes: well, children: "More" }));
    expect(row()).toBe("More");
    rerender(view({}));
    expect(row()).toMatch(/^Copy the list.*Save as a file$/);
  });

  it("offers another try only with a handler, and not for those left out", () => {
    const { rerender } = render(view({}));
    expect(screen.queryByRole("button", { name: /again$/ })).toBeNull();
    rerender(view({ onRetry: () => {} }));
    expect(screen.getAllByRole("button", { name: /again$/ })).toHaveLength(2);
  });

  it("retries exactly the ids of its group", async () => {
    const onRetry = vi.fn();
    render(view({ onRetry }));
    await userEvent.click(screen.getByRole("button", { name: "Try these 2 again" }));
    expect(onRetry).toHaveBeenCalledWith(["Address missing-0", "Address missing-1"]);
  });

  it("keeps the focus when its group goes, and says what changed", async () => {
    const user = userEvent.setup();
    const { rerender } = render(view({ onRetry: () => {} }));
    screen.getByRole("button", { name: "Try these 2 again" }).focus();
    await user.keyboard("{Enter}");
    rerender(
      view({ outcomes: outcomes.filter((o) => o.cause !== "Address missing"), onRetry: () => {} }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Locked, 1 record" })).toHaveFocus(),
    );
    await waitFor(() =>
      expect(screen.getByText("0 more done, 1 still failed")).toBeInTheDocument(),
    );
  });

  it("says nothing of a retry when nothing was tried again, and each number once", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const at = (done: number, fails: number, props: Partial<BulkResultOwnProps> = {}) =>
      view({
        outcomes: [
          ...Array.from({ length: done }, (_, i) => ({
            id: `${i}`,
            title: "",
            status: "done" as const,
          })),
          ...failed("Locked", fails),
        ],
        labels: { again: (more, still) => `${more} more, ${still} left` },
        ...props,
      });
    const { rerender } = render(at(1, 0));
    const then = async (next: ReturnType<typeof at>) => {
      rerender(next);
      await act(() => vi.advanceTimersByTimeAsync(300));
      return announced();
    };
    expect(await then(at(4, 0))).toBe("");
    // The app says that it tries them again.
    expect(await then(at(4, 3, { retrying: ["Locked-0"] }))).toBe("0 more, 3 left");
    expect(await then(at(6, 1))).toBe("2 more, 1 left");
    expect(await then(at(6, 1, { labels: { again: () => "Once more" } }))).not.toBe("Once more");
    expect(await then(at(7, 1))).toBe("1 more, 1 left");
    expect(await then(at(7, 0))).toBe("0 more, 0 left");
  });

  it("keeps the focus with the group it was in, also when somebody else tries again", () => {
    const three = [...failed("A", 4), ...failed("B", 3), ...failed("C", 2)];
    const { rerender } = render(view({ outcomes: three, onRetry: () => {} }));
    const without = (...ids: string[]) =>
      view({ outcomes: three.filter(({ id }) => !ids.includes(id)), onRetry: () => {} });
    fireEvent.click(screen.getByRole("button", { name: "B, 3 records" }));
    screen.getByRole("link", { name: "B 2" }).focus();
    // B is the first now, no longer the second.
    rerender(without("A-0", "A-1", "A-2", "B-2"));
    expect(screen.getByRole("button", { name: "B, 2 records" })).toHaveFocus();
    screen.getByRole("button", { name: "C, 2 records" }).focus();
    rerender(without("C-0", "C-1"));
    expect(screen.getByRole("button", { name: "B, 3 records" })).toHaveFocus();
  });

  it("puts the focus on the heading when the buttons of the list go", () => {
    const { rerender } = render(view({}));
    screen.getByRole("button", { name: "Save as a file" }).focus();
    rerender(view({ outcomes: outcomes.slice(0, 1) }));
    expect(screen.getByRole("heading")).toHaveFocus();
  });

  it("says of each group why it couldn't be tried again", async () => {
    let refused = true;
    const onRetry = async (ids: string[]) => {
      if (refused) throw new Error(`No room for ${ids.length}.`);
      return new Promise(() => {});
    };
    const { rerender } = render(view({ onRetry }));
    fireEvent.click(screen.getByRole("button", { name: "Try these 2 again" }));
    fireEvent.click(screen.getByRole("button", { name: "Try this one again" }));
    await waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(2));
    expect(screen.getByText("No room for 2.")).toBeInTheDocument();
    refused = false;
    fireEvent.click(screen.getByRole("button", { name: "Try these 2 again" }));
    expect(screen.queryByText("No room for 2.")).toBeNull();
    // The cause goes, and comes back later for another record.
    rerender(view({ outcomes: failed("Other", 1), onRetry }));
    rerender(view({ onRetry }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says why a record was left out, and what differs from the words of its group", async () => {
    render(
      view({
        outcomes: [
          { id: "1", title: "R1", status: "failed", causeId: "full", cause: "Hall A is full" },
          { id: "2", title: "R2", status: "failed", causeId: "full", cause: "Hall B is full" },
          { id: "3", title: "R3", status: "skipped", cause: "Already there", hint: "See R4" },
          { id: "4", title: "R4", status: "skipped", hint: "Look twice" },
        ],
      }),
    );
    for (const head of ["Hall A is full, 2 records", "Left out, 2 records"]) {
      fireEvent.click(screen.getByRole("button", { name: head }));
    }
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "R1",
      "R2Hall B is full",
      "R3Already thereSee R4",
      "R4Look twice",
    ]);
    expect(document.querySelector("[data-slot=virtual-list-item]")).toBeNull();
    const has = (selector: string) => rows.map((row) => row.querySelector(selector) !== null);
    expect(has("[data-slot=item-description]")).toEqual([false, true, true, true]);
    expect(has(".lucide-circle-x")).toEqual([true, true, false, false]);
    expect(has(".lucide-circle-slash")).toEqual([false, false, true, true]);
  });

  it("tells the buttons of two groups of one size apart", () => {
    render(view({ outcomes: [...failed("A", 2), ...failed("B", 2)], onRetry: () => {} }));
    const [a, b] = screen.getAllByRole("button", { name: "Try these 2 again" });
    expect(a).toHaveAccessibleDescription("A, 2 records");
    expect(b).toHaveAccessibleDescription("B, 2 records");
  });

  it("copies the list, and says so in the words it is given", async () => {
    const user = userEvent.setup();
    render(view({ labels: { copy: "Kopieren", copied: "Kopiert", notCopied: "Nicht kopiert" } }));
    await user.click(screen.getByRole("button", { name: "Kopieren" }));
    expect(await screen.findByRole("button", { name: "Kopiert" })).toBeInTheDocument();
    expect((await navigator.clipboard.readText()).split("\r\n")).toEqual([
      "Name\tResult\tReason",
      "Locked 0\tFailed\tLocked",
      "Address missing 0\tFailed\tAddress missing",
      "Address missing 1\tFailed\tAddress missing",
      "Row 4\tLeft out\t",
      "",
    ]);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("x"));
    render(view({ labels: { copy: "Wieder", notCopied: "Nicht kopiert" } }));
    await user.click(screen.getByRole("button", { name: "Wieder" }));
    expect(await screen.findByRole("button", { name: "Nicht kopiert" })).toBeInTheDocument();
  });

  it("takes the focus only when asked, and closes", async () => {
    const onClose = vi.fn();
    const { unmount } = render(view({}));
    expect(document.body).toHaveFocus();
    unmount();
    render(view({ autoFocus: true, headingLevel: 2, onClose, children: <a href="#x">Report</a> }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Report" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("goes by the counts where the list isn't whole", () => {
    const { container } = render(
      view({ outcomes: [], counts: { done: 0, skipped: 2, failed: 3 }, onClose: () => {} }),
    );
    expect(screen.getByRole("heading")).toHaveTextContent(
      "0 changed, 2 left out, 3 couldn’t be changed",
    );
    expect(container.firstElementChild).toHaveAttribute("data-state", "none");
  });

  it("tries two groups side by side, and neither twice", async () => {
    const onRetry = vi.fn(() => new Promise<void>(() => {}));
    render(view({ onRetry }));
    await userEvent.click(screen.getByRole("button", { name: "Try these 2 again" }));
    await userEvent.click(screen.getByRole("button", { name: "Try this one again" }));
    await userEvent.click(screen.getByRole("button", { name: /Try these 2 again/ }));
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("asks once when it is pressed twice before it is drawn, and shows that it waits", async () => {
    let end = () => {};
    const onRetry = vi.fn(() => new Promise<void>((done) => (end = done)));
    render(view({ onRetry }));
    const button = screen.getByRole("button", { name: "Try these 2 again" });
    act(() => {
      button.click();
      button.click();
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    await act(async () => end());
    expect(screen.queryByRole("progressbar")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try these 2 again" }));
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("makes only the group that is retried wait", () => {
    render(view({ onRetry: () => {}, retrying: ["Locked-0"] }));
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Try these 2 again" })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("draws 5,000 failed ones lightly", async () => {
    const { container } = render(view({ outcomes: failed("Full", 5000) }));
    expect(container.querySelectorAll("[data-slot=item]")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Full, 5,000 records" }));
    const rows = container.querySelectorAll("[data-slot=item]").length;
    expect(rows).toBeGreaterThan(0);
    expect(rows).toBeLessThan(60);
    // One list, not a list in each of its items.
    expect(container.querySelector("li li")).toBeNull();
  });

  it("writes the first line of the file", async () => {
    let blob: Blob | undefined;
    URL.createObjectURL = vi.fn((made: Blob) => {
      blob = made;
      return "blob:x";
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    render(view({}));
    await userEvent.click(screen.getByRole("button", { name: "Save as a file" }));
    const text = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.readAsText(blob as Blob);
    });
    expect(text.replace("﻿", "").split("\r\n")[0]).toBe("Name,Result,Reason");
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    const html = renderToString(
      <BulkResult
        verb={{ done: "changed", failed: "x" }}
        outcomes={[]}
        counts={{ done: 1234, skipped: 0, failed: 0 }}
      />,
    );
    expect(html).toContain("1,234");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(
        container,
        <BulkResult
          verb={{ done: "changed", failed: "x" }}
          outcomes={[]}
          counts={{ done: 1234, skipped: 0, failed: 0 }}
        />,
        { onRecoverableError },
      );
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("1.234");
    vi.restoreAllMocks();
  });
});
