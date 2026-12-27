import { act, render, screen, waitFor } from "@testing-library/react";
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

  it("tries two groups side by side, and neither twice", async () => {
    const onRetry = vi.fn(() => new Promise<void>(() => {}));
    render(view({ onRetry }));
    await userEvent.click(screen.getByRole("button", { name: "Try these 2 again" }));
    await userEvent.click(screen.getByRole("button", { name: "Try this one again" }));
    await userEvent.click(screen.getByRole("button", { name: /Try these 2 again/ }));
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
