import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { overlayFrameClasses } from "../../lib/overlay-frame.js";
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "./alert-dialog.js";
import {
  Dialog,
  DialogContent,
  type DialogContentProps,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog.js";
import { DialogBody } from "./dialog-layout.js";

/** jsdom has no layout: how high the content of a body is, which shows 100px of it. */
let content = 0;
beforeEach(() => {
  content = 0;
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => content);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const slot = (name: string) => {
  const found = document.querySelector(`[data-slot=${name}]`);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

function Terms({ children, ...props }: DialogContentProps) {
  return (
    <Dialog defaultOpen>
      <DialogContent {...props}>
        <DialogHeader>
          <DialogTitle>Terms</DialogTitle>
        </DialogHeader>
        <DialogBody>{children ?? "Text"}</DialogBody>
        <DialogFooter>
          <button type="button">Accept</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("DialogContent's layout", () => {
  // Written out: a class that goes from here goes from every dialog there is.
  it("is that of 0.1.0 by default", () => {
    render(<Terms />);
    expect(slot("dialog-viewport").className).toBe(
      "fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain p-4 sm:p-6",
    );
    expect(defaultClasses(slot("dialog-content"))).toEqual(
      expect.arrayContaining(["max-w-lg", "gap-5", "p-6", "rounded-xl"]),
    );
    expect(slot("dialog-content")).not.toHaveClass("overflow-y-auto");
    expect(slot("dialog-header").className).toBe("flex flex-col gap-1.5 pe-10");
    expect(slot("dialog-footer").className).toBe(
      "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
    );
    expect(slot("dialog-close")).toHaveClass("end-4", "top-5");
  });

  it.each([
    ["sm", "max-w-sm"],
    ["md", "max-w-lg"],
    ["lg", "max-w-3xl"],
    ["xl", "max-w-5xl"],
    ["full", "max-w-none"],
  ] as const)("is as wide as size %s says", (size, width) => {
    render(<Terms size={size} />);
    expect(defaultClasses(slot("dialog-content"))).toEqual(expect.arrayContaining([width]));
    expect(slot("dialog-content")).toHaveAttribute("data-size", size);
  });

  it("gives way to a width of the caller's own", () => {
    render(<Terms size="lg" className="max-w-xl" />);
    expect(slot("dialog-content")).toHaveClass("max-w-xl");
    expect(slot("dialog-content")).not.toHaveClass("max-w-3xl");
  });

  it("stands at the top with position top", () => {
    render(<Terms position="top" />);
    expect(slot("dialog-viewport")).toHaveClass("items-start");
  });

  it("gives an alert dialog two widths", () => {
    const { rerender } = render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Delete?</AlertDialogTitle>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(slot("alert-dialog-content")).toHaveClass(
      "max-w-(--glowyx-alert-dialog-width,--theme(--container-md))",
    );
    rerender(
      <AlertDialog defaultOpen>
        <AlertDialogContent size="sm">
          <AlertDialogTitle>Delete?</AlertDialogTitle>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(slot("alert-dialog-content")).toHaveClass("max-w-(--glowyx-alert-dialog-width,22rem)");
  });
});

describe("DialogBody", () => {
  it("scrolls between a head and a foot with scroll body, and only then", () => {
    const { unmount } = render(<Terms />);
    expect(slot("dialog-body")).not.toHaveClass("overflow-y-auto");
    unmount();
    render(<Terms scroll="body" />);
    expect(slot("dialog-body")).toHaveClass(
      "overflow-y-auto",
      ...overlayFrameClasses.leastBody.split(" "),
    );
    expect(slot("dialog-content")).toHaveClass("p-0", "gap-0");
    expect(slot("dialog-content")).not.toHaveClass("p-6");
    // Clear of the close button in the corner.
    expect(slot("dialog-header")).toHaveClass("pe-16", "max-sm:pe-14");
  });

  it("is a Tab stop named by the title while it overflows with nothing focusable in it", async () => {
    content = 900;
    render(<Terms scroll="body" />);
    const body = await screen.findByRole("region", { name: "Terms" });
    expect(body).toHaveAttribute("tabindex", "0");
    expect(body).toHaveAttribute("data-more-below", "");
    await expectNoA11yViolations(document.body);
  });

  it("is no Tab stop while everything fits, or while a field in it takes the focus", async () => {
    const { unmount } = render(<Terms scroll="body" />);
    expect(slot("dialog-body")).not.toHaveAttribute("tabindex");
    unmount();
    content = 900;
    render(
      <Terms scroll="body">
        <input aria-label="Name" />
      </Terms>,
    );
    expect(slot("dialog-body")).toHaveAttribute("data-more-below", "");
    expect(slot("dialog-body")).not.toHaveAttribute("tabindex");
  });

  it("works with a form round the body and the footer", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent scroll="body">
          <DialogTitle>Address</DialogTitle>
          <form className="contents">
            <DialogBody>Fields</DialogBody>
            <DialogFooter>Save</DialogFooter>
          </form>
        </DialogContent>
      </Dialog>,
    );
    expect(slot("dialog-body")).toHaveClass("overflow-y-auto");
    expect(defaultClasses(slot("dialog-footer"))).toEqual(
      expect.arrayContaining(["shrink-0", "pb-6"]),
    );
  });

  it("keeps the lines of a divided head and foot", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent scroll="body">
          <DialogHeader divided>
            <DialogTitle>Terms</DialogTitle>
          </DialogHeader>
          <DialogBody>Text</DialogBody>
          <DialogFooter divided>Save</DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(slot("dialog-header")).toHaveClass("border-b");
    expect(slot("dialog-footer")).toHaveClass("border-t");
  });

  it("does not hand its layout on to a dialog inside it", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent scroll="body">
          <DialogTitle>Outer</DialogTitle>
          <Dialog defaultOpen>
            <DialogContent data-testid="inner">
              <DialogTitle>Inner</DialogTitle>
              <DialogBody data-testid="inner-body">Text</DialogBody>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    expect(defaultClasses(screen.getByTestId("inner"))).toEqual(expect.arrayContaining(["p-6"]));
    expect(screen.getByTestId("inner-body")).not.toHaveClass("overflow-y-auto");
  });

  it.each(["page", "body"] as const)(
    "takes className, a ref and render with scroll %s",
    (scroll) => {
      const ref = createRef<HTMLElement>();
      render(
        <Dialog defaultOpen>
          <DialogContent scroll={scroll}>
            <DialogTitle>Terms</DialogTitle>
            <DialogBody ref={ref} render={<section />} className="px-2" id="text" />
          </DialogContent>
        </Dialog>,
      );
      expect(ref.current?.tagName).toBe("SECTION");
      expect(ref.current).toHaveClass("px-2");
      expect(ref.current).not.toHaveClass("px-6");
      expect(ref.current).toHaveAttribute("id", "text");
      expect(ref.current).toHaveAttribute("data-slot", "dialog-body");
    },
  );
});
