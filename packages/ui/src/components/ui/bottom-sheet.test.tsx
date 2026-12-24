import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  type BottomSheetContentProps,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetHandle,
  BottomSheetHeader,
  type BottomSheetProps,
  BottomSheetSwipeArea,
  BottomSheetTitle,
  BottomSheetTrigger,
} from "./bottom-sheet.js";

/** jsdom has no layout: a screen of 800px, and a sheet of this height. */
let sheetHeight = 776;
beforeEach(() => {
  sheetHeight = 776;
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.dataset.slot === "bottom-sheet-viewport") return 800;
    if (this.dataset.slot === "bottom-sheet-content") return sheetHeight;
    return this.dataset.slot === "bottom-sheet-footer" ? 72 : 0;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

type PlacesProps = Omit<BottomSheetProps, "children"> & { content?: BottomSheetContentProps };

function Places({ content, ...props }: PlacesProps) {
  return (
    <BottomSheet {...props}>
      <BottomSheetTrigger>Places</BottomSheetTrigger>
      <BottomSheetContent {...content}>
        <BottomSheetHeader>
          <BottomSheetTitle>Places nearby</BottomSheetTitle>
          <BottomSheetDescription>Within ten minutes on foot.</BottomSheetDescription>
        </BottomSheetHeader>
        <BottomSheetBody>
          <button type="button">Far down</button>
        </BottomSheetBody>
        <BottomSheetFooter>
          <BottomSheetClose>Done</BottomSheetClose>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}

const slot = (name: string) => {
  const found = document.querySelector<HTMLElement>(`[data-slot=bottom-sheet-${name}]`);
  if (!found) throw new Error(`no ${name}`);
  return found;
};
const handle = () => slot("handle-button");
/** How far the sheet is down, in px. */
const down = () => slot("content").style.getPropertyValue("--drawer-snap-point-offset");
/** The sheet takes the focus itself just after it has opened. */
const opened = async () => {
  const sheet = await screen.findByRole("dialog");
  await waitFor(() => expect(sheet).toHaveFocus());
  return sheet;
};
const heights = [0.25, 0.5, 1];

/** Its owner takes every height but the highest. */
function Owned() {
  const [point, setPoint] = useState<number | string>(0.5);
  return (
    <>
      <output>{point}</output>
      <Places
        defaultOpen
        snapPoints={heights}
        snapPoint={point}
        onSnapPointChange={(next, details) => {
          if (next === 1) details.cancel();
          else setPoint(next);
        }}
      />
    </>
  );
}

describe("BottomSheet", () => {
  it("opens as a dialog named by its title, and gives the focus back", async () => {
    render(<Places />);
    const trigger = screen.getByRole("button", { name: "Places" });
    await userEvent.click(trigger);
    const sheet = await opened();
    expect(sheet).toHaveAccessibleName("Places nearby");
    expect(sheet).toHaveAccessibleDescription("Within ten minutes on foot.");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes by its handle when it has one height", async () => {
    render(<Places defaultOpen />);
    await opened();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("opens at the lowest height, whatever the order of the points", async () => {
    render(<Places defaultOpen snapPoints={[1, 0.25, 0.5]} />);
    await opened();
    expect(down()).toBe("576px");
    expect(handle()).toHaveAccessibleName("26% open, change height");
  });

  it("opens at defaultSnapPoint", async () => {
    render(<Places defaultOpen snapPoints={heights} defaultSnapPoint={0.5} />);
    await opened();
    expect(down()).toBe("376px");
  });

  it("goes through the heights from the keyboard, and says them", async () => {
    const onSnapPointChange = vi.fn();
    render(<Places defaultOpen snapPoints={heights} onSnapPointChange={onSnapPointChange} />);
    await opened();
    handle().focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onSnapPointChange).toHaveBeenLastCalledWith(
      0.5,
      expect.objectContaining({ reason: "handle" }),
    );
    expect(down()).toBe("376px");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("52% open"));
    await userEvent.keyboard("{Enter}");
    expect(down()).toBe("0px");
    expect(handle()).toHaveAccessibleName("Fully open, change height");
    // No higher, and then round again.
    await userEvent.keyboard("{ArrowUp}");
    expect(onSnapPointChange).toHaveBeenCalledTimes(2);
    await userEvent.keyboard("{Enter}");
    expect(down()).toBe("576px");
    // The lowest height is no way out.
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(handle()).toHaveFocus();
  });

  it("goes to the next height on a press anywhere on the strip of the handle, once", async () => {
    const onSnapPointChange = vi.fn();
    render(<Places defaultOpen snapPoints={heights} onSnapPointChange={onSnapPointChange} />);
    await opened();
    const mouse = { button: 0, pointerId: 1, pointerType: "mouse", clientX: 100 };
    fireEvent.pointerDown(slot("handle"), { ...mouse, clientY: 500 });
    fireEvent.pointerUp(slot("content"), { ...mouse, clientY: 501 });
    // Not every browser sends this one, since Base UI has captured the pointer.
    fireEvent.click(slot("handle"), { detail: 1 });
    expect(onSnapPointChange).toHaveBeenCalledTimes(1);
    // A drag is no press.
    fireEvent.pointerDown(slot("handle"), { ...mouse, clientY: 500 });
    fireEvent.pointerUp(slot("content"), { ...mouse, clientY: 540 });
    fireEvent.click(slot("handle"), { detail: 1 });
    expect(
      onSnapPointChange.mock.calls.filter(([, { reason }]) => reason === "handle"),
    ).toHaveLength(1);
    // A finger sends the click only.
    fireEvent.pointerDown(slot("handle"), { ...mouse, pointerType: "touch", clientY: 500 });
    fireEvent.click(slot("handle"), { detail: 1 });
    expect(
      onSnapPointChange.mock.calls.filter(([, { reason }]) => reason === "handle"),
    ).toHaveLength(2);
  });

  it("lets the owner hold the height, or refuse a new one", async () => {
    render(<Owned />);
    await opened();
    expect(down()).toBe("376px");
    handle().focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(down()).toBe("376px");
    await userEvent.keyboard("{ArrowDown}");
    expect(down()).toBe("576px");
    expect(document.querySelector("output")).toHaveTextContent("0.25");
  });

  it("opens again at the first height", async () => {
    render(<Places snapPoints={heights} />);
    await userEvent.click(screen.getByRole("button", { name: "Places" }));
    await opened();
    handle().focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(down()).toBe("0px");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Places" }));
    await opened();
    expect(down()).toBe("576px");
  });

  it("opens again at the first height when its owner closed it", async () => {
    const { rerender } = render(<Places open snapPoints={heights} />);
    await opened();
    handle().focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(down()).toBe("0px");
    rerender(<Places open={false} snapPoints={heights} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    rerender(<Places open snapPoints={heights} />);
    await opened();
    expect(down()).toBe("576px");
  });

  it("says no height that its owner doesn't take", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<Places defaultOpen snapPoints={heights} snapPoint={0.25} />);
      await opened();
      handle().focus();
      await userEvent.keyboard("{ArrowUp}");
      await act(() => vi.advanceTimersByTimeAsync(1000));
      expect(down()).toBe("576px");
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    } finally {
      vi.useRealTimers();
    }
  });

  it("has only the heights that its content fills", async () => {
    sheetHeight = 300;
    render(<Places defaultOpen snapPoints={heights} />);
    await opened();
    expect(down()).toBe("100px");
    handle().focus();
    await userEvent.keyboard("{Enter}");
    expect(handle()).toHaveAccessibleName("Fully open, change height");
    await userEvent.keyboard("{Enter}");
    expect(down()).toBe("100px");
  });

  it("takes a list written in JSX, a new one at every render", async () => {
    const { rerender } = render(<Places defaultOpen snapPoints={[0.25, 1]} />);
    await opened();
    handle().focus();
    await userEvent.keyboard("{Enter}");
    rerender(<Places defaultOpen snapPoints={[0.25, 1]} />);
    expect(down()).toBe("0px");
    // A point that is gone gives way to the first.
    rerender(<Places defaultOpen snapPoints={[0.25, 0.5]} />);
    expect(down()).toBe("576px");
  });

  it("closes on Escape and on a press outside, but not when it isn't dismissible", async () => {
    const onOpenChange = vi.fn();
    render(<Places defaultOpen dismissible={false} onOpenChange={onOpenChange} />);
    await opened();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(slot("backdrop"));
    await userEvent.click(slot("viewport"));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // Its grip can't close it either, so it is no button.
    expect(document.querySelector("[data-slot=bottom-sheet-handle-button]")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "close-press" }),
    );
  });

  it("leaves the page in use with modal false", async () => {
    render(
      <>
        <button type="button">Map</button>
        <Places defaultOpen modal={false} snapPoints={heights} />
      </>,
    );
    await opened();
    expect(slot("viewport")).toHaveClass("pointer-events-none");
    expect(slot("backdrop")).toHaveClass("pointer-events-none");
    const map = screen.getByRole("button", { name: "Map" });
    await userEvent.click(map);
    expect(map).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    handle().focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("scrolls its body at the highest height only", async () => {
    render(<Places defaultOpen snapPoints={heights} />);
    await opened();
    expect(slot("body")).toHaveClass("overflow-y-hidden");
    expect(slot("body")).not.toHaveClass("overflow-y-auto");
    handle().focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(slot("body")).toHaveClass("overflow-y-auto");
  });

  it("keeps the footer at the bottom of what can be seen, also under a finger", async () => {
    render(<Places defaultOpen snapPoints={heights} />);
    await opened();
    const foot = slot("footer").style;
    await waitFor(() => expect(foot.transform).toBe("translateY(-576px)"));
    const drag = async (by: string) => {
      slot("content").style.setProperty("--drawer-swipe-movement-y", by);
      await act(async () => {});
      return foot.transform;
    };
    expect(await drag("-100px")).toBe("translateY(-476px)");
    // Lower than the lowest height it goes out with the sheet.
    expect(await drag("60px")).toBe("translateY(-576px)");
    expect(await drag("-600px")).toBe("");
  });

  it("goes up when something out of sight takes the focus from the keyboard", async () => {
    render(<Places defaultOpen snapPoints={heights} />);
    const sheet = await opened();
    const far = screen.getByRole("button", { name: "Far down" });
    const rect = (top: number, bottom: number) => () => ({ top, bottom }) as DOMRect;
    sheet.getBoundingClientRect = rect(600, 1376);
    far.getBoundingClientRect = rect(850, 890);
    const matches = vi.spyOn(far, "matches").mockReturnValue(false);
    act(() => far.focus());
    // A press: the button stays under the finger.
    expect(down()).toBe("576px");
    act(() => far.blur());
    matches.mockReturnValue(true);
    act(() => far.focus());
    // 290 of it, 72 of the foot and a little room need more than a quarter and less than a half.
    expect(down()).toBe("376px");
  });

  it("takes the words of the handle", async () => {
    render(
      <Places
        defaultOpen
        snapPoints={heights}
        content={{
          handleLabels: { handle: ({ index, count }) => `Höhe ${index + 1} von ${count} ändern` },
        }}
      />,
    );
    await opened();
    expect(handle()).toHaveAccessibleName("Höhe 1 von 3 ändern");
  });

  it("puts data-slot on every part, merges className last and forwards refs", async () => {
    const refs = { content: createRef<HTMLDivElement>(), body: createRef<HTMLElement>() };
    render(
      <BottomSheet defaultOpen>
        <BottomSheetSwipeArea />
        <BottomSheetContent
          ref={refs.content}
          showHandle={false}
          width="full"
          className="rounded-none"
        >
          <BottomSheetHandle className="h-8" />
          <BottomSheetHeader className="gap-4" render={<header />} />
          <BottomSheetTitle>Title</BottomSheetTitle>
          <BottomSheetBody ref={refs.body} render={<section />} className="px-2" />
          <BottomSheetFooter className="z-20" />
        </BottomSheetContent>
      </BottomSheet>,
    );
    await opened();
    expect(refs.content.current).toBe(slot("content"));
    expect(slot("content")).toHaveClass("rounded-none");
    expect(slot("content")).not.toHaveClass("max-w-[40rem]");
    expect(document.querySelectorAll("[data-slot=bottom-sheet-handle]")).toHaveLength(1);
    expect(slot("handle")).toHaveClass("h-8");
    expect(slot("header").tagName).toBe("HEADER");
    expect(refs.body.current).toBe(slot("body"));
    expect(slot("body").tagName).toBe("SECTION");
    expect(slot("body")).toHaveClass("px-2");
    expect(slot("footer")).toHaveClass("z-20");
    expect(slot("swipe-area")).toBeInTheDocument();
  });

  it("renders only its trigger on the server", () => {
    expect(renderToString(<Places snapPoints={heights} />)).not.toContain("Places nearby");
  });

  it("has no axe violations, with one height and with three", async () => {
    const { unmount } = render(<Places defaultOpen />);
    await opened();
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Places defaultOpen snapPoints={heights} />);
    await opened();
    await expectNoA11yViolations(document.body);
  });
});
