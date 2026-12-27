import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { overlayFrameClasses } from "../../lib/overlay-frame.js";
import {
  Drawer,
  DrawerContent,
  type DrawerContentProps,
  DrawerFooter,
  DrawerHeader,
  type DrawerSide,
  DrawerTitle,
} from "./drawer.js";
import { DrawerBar, DrawerBody } from "./drawer-layout.js";

const slot = (name: string) => {
  const found = document.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

function Order({ side, children, ...props }: DrawerContentProps & { side?: DrawerSide }) {
  return (
    <Drawer defaultOpen side={side}>
      <DrawerContent {...props}>
        <DrawerHeader>
          <DrawerTitle>Order 1042</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>{children ?? "Text"}</DrawerBody>
        <DrawerFooter>
          <button type="button">Save</button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

const people = ["Mara Lindqvist", "Tomás Rey"];

/** A list, and the record of one row beside it. */
function Records({ onEscape }: { onEscape?: () => void }) {
  const [person, setPerson] = useState<string | null>(null);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: stands for a page that has an Escape of its own
    <div onKeyDown={(event) => event.key === "Escape" && onEscape?.()}>
      {people.map((name) => (
        <button key={name} type="button" onClick={() => setPerson(name)}>
          {name}
        </button>
      ))}
      <Drawer
        open={person !== null}
        onOpenChange={(open) => {
          if (!open) setPerson(null);
        }}
        modal={false}
        disablePointerDismissal
      >
        <DrawerContent backdrop="none">
          <DrawerTitle>{person}</DrawerTitle>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

describe("DrawerContent's layout", () => {
  it("is that of 0.1.0 by default", () => {
    render(<Order />);
    expect(slot("drawer-viewport").className).toBe("fixed inset-0 z-50");
    expect(defaultClasses(slot("drawer-content"))).toEqual(
      expect.arrayContaining([
        "data-[swipe-direction=right]:w-[min(24rem,calc(100vw-3rem))]",
        "data-[swipe-direction=right]:right-0",
        "data-[swipe-direction=right]:rounded-l-xl",
      ]),
    );
    expect(slot("drawer-content").className).not.toContain("nested-drawer-open");
    expect(defaultClasses(slot("drawer-inner")).join(" ")).toBe(
      "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-6",
    );
    expect(slot("drawer-header").className).toBe("flex flex-col gap-1.5 pe-10");
    expect(slot("drawer-footer").className).toBe(
      "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end mt-auto",
    );
    expect(slot("drawer-close")).toHaveClass("end-4", "top-5");
    expect(slot("drawer-backdrop")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=drawer-edge]")).toBeNull();
  });

  it("has one width for each size, and the caller's own wins", () => {
    const { rerender } = render(<Order size="lg" />);
    const popup = slot("drawer-content");
    expect(popup).toHaveClass("data-[swipe-direction=right]:w-[min(32rem,calc(100vw-3rem))]");
    expect(popup).not.toHaveClass("data-[swipe-direction=right]:w-[min(24rem,calc(100vw-3rem))]");
    rerender(<Order size="lg" className="data-[swipe-direction=right]:w-96" />);
    expect(popup).toHaveClass("data-[swipe-direction=right]:w-96");
    expect(popup).not.toHaveClass("data-[swipe-direction=right]:w-[min(32rem,calc(100vw-3rem))]");
  });

  it("floats with a gap to the edge and four round corners", () => {
    render(<Order variant="floating" />);
    expect(defaultClasses(slot("drawer-content"))).toEqual(
      expect.arrayContaining([
        "data-[swipe-direction=right]:right-2",
        "data-[swipe-direction=right]:rounded-xl",
      ]),
    );
    expect(slot("drawer-content")).not.toHaveClass("data-[swipe-direction=right]:rounded-l-xl");
  });

  it("lets only the body scroll with scroll body", async () => {
    render(<Order scroll="body" />);
    expect(slot("drawer-inner")).toHaveClass("p-0", "gap-0");
    expect(slot("drawer-body")).toHaveClass(
      "overflow-y-auto",
      ...overlayFrameClasses.leastBody.split(" "),
    );
    expect(slot("drawer-footer")).toHaveClass("shrink-0");
    await expectNoA11yViolations(document.body);
  });
});

describe("a drawer beside a page in use", () => {
  it("has no backdrop and lets presses through", async () => {
    render(<Records />);
    await userEvent.click(screen.getByRole("button", { name: "Mara Lindqvist" }));
    await screen.findByRole("dialog", { name: "Mara Lindqvist" });
    expect(document.querySelector("[data-slot=drawer-backdrop]")).toBeNull();
    expect(slot("drawer-viewport")).toHaveClass("pointer-events-none");
    expect(slot("drawer-content")).toHaveClass("data-open:pointer-events-auto");
  });

  it("stays open when another row is pressed, keeps the focus there and says the new title", async () => {
    render(<Records />);
    await userEvent.click(screen.getByRole("button", { name: "Mara Lindqvist" }));
    const drawer = await screen.findByRole("dialog", { name: "Mara Lindqvist" });
    // It takes the focus one frame after it opens. On a slow machine the next click came before that.
    await waitFor(() => expect(drawer).toHaveFocus());
    const row = screen.getByRole("button", { name: "Tomás Rey" });
    await userEvent.click(row);
    expect(screen.getByRole("dialog", { name: "Tomás Rey" })).toBeInTheDocument();
    expect(row).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Tomás Rey"));
  });

  it("leaves Escape to the page until the focus is in it", async () => {
    const onEscape = vi.fn();
    render(<Records onEscape={onEscape} />);
    const row = screen.getByRole("button", { name: "Mara Lindqvist" });
    await userEvent.click(row);
    // It takes the focus itself just after it has opened.
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    row.focus();
    await userEvent.keyboard("{Escape}");
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    screen.getByRole("button", { name: "Close" }).focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes on Escape from anywhere with a backdrop, as in 0.1.0", async () => {
    render(
      <>
        <button type="button">Outside</button>
        <Drawer defaultOpen modal={false} disablePointerDismissal>
          <DrawerContent>
            <DrawerTitle>Filters</DrawerTitle>
          </DrawerContent>
        </Drawer>
      </>,
    );
    screen.getByRole("button", { name: "Outside" }).focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("a resizable drawer", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(384);
    vi.stubGlobal("innerWidth", 1280);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  const edge = () => screen.getByRole("separator", { name: "Change width" });
  /** The drawer takes the focus itself just after it has opened. */
  const focusEdge = async () => {
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    edge().focus();
  };
  const width = () => slot("drawer-viewport").style.getPropertyValue("--glowyx-drawer-width");

  it("moves its edge by arrows, within its limits", async () => {
    const onWidthChange = vi.fn();
    render(<Order resizable minWidth={360} maxWidth={400} onWidthChange={onWidthChange} />);
    expect(edge()).toHaveAttribute("aria-valuenow", "384");
    await focusEdge();
    // The drawer is on the right: its edge moves left, and it grows.
    await userEvent.keyboard("{ArrowLeft}");
    expect(onWidthChange).toHaveBeenLastCalledWith(394);
    expect(width()).toBe("394px");
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(edge()).toHaveAttribute("aria-valuenow", "400");
    await userEvent.keyboard("{Home}");
    expect(onWidthChange).toHaveBeenLastCalledWith(360);
    expect(width()).toBe("360px");
  });

  it("grows the other way on the left side", async () => {
    render(<Order side="left" resizable defaultWidth={500} />);
    expect(width()).toBe("500px");
    await focusEdge();
    await userEvent.keyboard("{ArrowRight}");
    expect(width()).toBe("510px");
  });

  it("follows the pointer and tells the width once, at the end", async () => {
    const onWidthChange = vi.fn();
    render(<Order resizable onWidthChange={onWidthChange} />);
    const at = (clientX: number) => ({ clientX, pointerId: 1, isPrimary: true, button: 0 });
    fireEvent.pointerDown(edge(), at(900));
    fireEvent.pointerMove(edge(), at(850));
    await waitFor(() => expect(width()).toBe("434px"));
    expect(onWidthChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(edge(), at(840));
    expect(onWidthChange.mock.calls).toEqual([[444]]);
    expect(width()).toBe("444px");
  });

  it("goes back when the owner doesn't take the new width, and when Escape ends a drag", async () => {
    render(<Order resizable width={450} />);
    await focusEdge();
    await userEvent.keyboard("{ArrowLeft}");
    expect(width()).toBe("450px");
    const at = (clientX: number) => ({ clientX, pointerId: 1, isPrimary: true, button: 0 });
    fireEvent.pointerDown(edge(), at(900));
    fireEvent.pointerMove(edge(), at(850));
    await waitFor(() => expect(width()).toBe("500px"));
    await userEvent.keyboard("{Escape}");
    expect(width()).toBe("450px");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("has no edge to move from above or below", () => {
    render(<Order side="bottom" resizable />);
    expect(screen.queryByRole("separator")).toBeNull();
  });
});

function Bar(props: DrawerContentProps) {
  return (
    <Drawer defaultOpen>
      <DrawerContent {...props}>
        <DrawerBar
          start={<button type="button">Previous</button>}
          end={<button type="button">Share</button>}
        >
          Order 1042
        </DrawerBar>
        <DrawerBody>Text</DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

describe("DrawerBar", () => {
  it("names the drawer, with its buttons before and after", async () => {
    render(<Bar scroll="body" />);
    const bar = slot("drawer-bar");
    expect(await screen.findByRole("dialog", { name: "Order 1042" })).toContainElement(bar);
    expect(bar.textContent).toBe("PreviousOrder 1042Share");
    // Room for the close button, which stands in the bar.
    expect(bar).toHaveClass("pe-12");
    await expectNoA11yViolations(document.body);
  });

  it("takes that room back without a close button", () => {
    render(<Bar scroll="body" showCloseButton={false} />);
    expect(slot("drawer-bar")).toHaveClass("pe-3");
  });
});
