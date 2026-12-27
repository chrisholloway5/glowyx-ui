import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  type FloatingWindowContentProps,
  FloatingWindowControls,
  FloatingWindowGroup,
  type FloatingWindowGroupActions,
  FloatingWindowHeader,
  type FloatingWindowProps,
  FloatingWindowTitle,
  FloatingWindowTrigger,
} from "./floating-window.js";

/** jsdom has no layout: a page of 1000 by 700, and heads of 44. */
let page = { width: 1000, height: 700 };
beforeEach(() => {
  page = { width: 1000, height: 700 };
  const isPage = (element: Element) => element === document.documentElement;
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return isPage(this) ? page.width : 0;
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
    return isPage(this) ? page.height : 0;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.dataset.slot === "floating-window-header" ? 44 : 0;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

type NotesProps = FloatingWindowProps & { name?: string; content?: FloatingWindowContentProps };

function Notes({ name = "Notes", content, children, ...props }: NotesProps) {
  return (
    <FloatingWindow {...props}>
      <FloatingWindowTrigger>Open {name}</FloatingWindowTrigger>
      <FloatingWindowContent {...content}>
        <FloatingWindowHeader>
          <FloatingWindowTitle>{name}</FloatingWindowTitle>
          <FloatingWindowControls />
        </FloatingWindowHeader>
        <FloatingWindowBody>
          {(children as never) ?? <button type="button">Save</button>}
        </FloatingWindowBody>
      </FloatingWindowContent>
    </FloatingWindow>
  );
}

const win = (name = "Notes") => screen.getByRole("dialog", { name });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const placeOf = (element: HTMLElement) => {
  const { translate, width, height } = element.style;
  return [translate, width, height];
};

function Live({ onPositionChange }: Pick<FloatingWindowProps, "onPositionChange">) {
  const [at, setAt] = useState({ x: 100, y: 100 });
  return <Notes defaultOpen position={at} onMove={setAt} onPositionChange={onPositionChange} />;
}

let draws = 0;
function Rows() {
  draws++;
  return <p>A thousand rows</p>;
}

describe("FloatingWindow", () => {
  it("opens over a page that stays in use, and takes the focus itself", async () => {
    render(
      <>
        <button type="button">Pay</button>
        <Notes />
      </>,
    );
    await press("Open Notes");
    expect(win()).not.toHaveAttribute("aria-modal", "true");
    await waitFor(() => expect(win()).toHaveFocus());
    await press("Pay");
    expect(win()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay" })).toHaveFocus();
    await expectNoA11yViolations(document.body);
  });

  it("leaves the focus alone when it is open from the start", async () => {
    render(<Notes defaultOpen />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(document.body).toHaveFocus();
  });

  it("stands in the centre, in a corner, or where it is told", () => {
    const { rerender } = render(<Notes open />);
    expect(placeOf(win())).toEqual(["320px 190px", "360px", "320px"]);
    rerender(<Notes open initialPlacement="bottom-right" />);
    expect(win().style.translate).toBe("624px 364px");
    rerender(<Notes open position={{ x: 30, y: 40 }} size={{ width: 300, height: 200 }} />);
    expect(placeOf(win())).toEqual(["30px 40px", "300px", "200px"]);
  });

  it("stays whole in a page that has become smaller, and goes back when there is room", () => {
    render(<Notes defaultOpen defaultPosition={{ x: 600, y: 300 }} />);
    page = { width: 700, height: 250 };
    fireEvent(window, new Event("resize"));
    expect(placeOf(win())).toEqual(["340px", "360px", "250px"]);
    page = { width: 1000, height: 700 };
    fireEvent(window, new Event("resize"));
    expect(placeOf(win())).toEqual(["600px 300px", "360px", "320px"]);
  });

  it("folds and fills the room, and takes each back", async () => {
    const onStageChange = vi.fn();
    render(<Notes defaultOpen onStageChange={onStageChange} />);
    const inside = screen.getByRole("button", { name: "Save" });
    await press("Minimize");
    expect(onStageChange).toHaveBeenLastCalledWith("minimized");
    expect(win()).toHaveAttribute("data-stage", "minimized");
    expect(placeOf(win())).toEqual(["320px 190px", "256px", "44px"]);
    expect(inside.isConnected).toBe(true);
    await press("Maximize");
    expect(placeOf(win())).toEqual(["8px 8px", "984px", "684px"]);
    expect(screen.queryByRole("button", { name: "Move window" })).toBeNull();
    await press("Restore");
    expect(onStageChange.mock.calls).toEqual([["minimized"], ["maximized"], ["normal"]]);
    expect(placeOf(win())).toEqual(["320px 190px", "360px", "320px"]);
    expect(screen.getByRole("button", { name: "Save" })).toBe(inside);
  });

  it("asks and doesn't act when place, size and stage are controlled", async () => {
    const onStageChange = vi.fn();
    const onSizeChange = vi.fn();
    const onPositionChange = vi.fn();
    render(
      <Notes
        defaultOpen
        position={{ x: 100, y: 100 }}
        size={{ width: 300, height: 200 }}
        stage="normal"
        {...{ onStageChange, onSizeChange, onPositionChange }}
      />,
    );
    await press("Minimize");
    expect(onStageChange).toHaveBeenCalledWith("minimized");
    fireEvent.keyDown(screen.getByRole("separator", { name: "Width" }), { key: "ArrowRight" });
    expect(onSizeChange).toHaveBeenCalledWith({ width: 316, height: 200 });
    await press("Move window");
    await userEvent.click(await screen.findByRole("menuitem", { name: "To the bottom right" }));
    expect(onPositionChange).toHaveBeenCalledWith({ x: 684, y: 484 });
    expect(placeOf(win())).toEqual(["100px 100px", "300px", "200px"]);
  });

  it("keeps its size within the limits", () => {
    const limits = { minSize: { width: 280 }, maxSize: { width: 400, height: 330 } };
    const { rerender } = render(<Notes open size={{ width: 100, height: 100 }} {...limits} />);
    expect(placeOf(win()).slice(1)).toEqual(["280px", "160px"]);
    rerender(<Notes open size={{ width: 900, height: 900 }} {...limits} />);
    expect(placeOf(win()).slice(1)).toEqual(["400px", "330px"]);
    const width = screen.getByRole("separator", { name: "Width" });
    expect(width).toHaveAttribute("aria-valuemin", "280");
    expect(width).toHaveAttribute("aria-valuemax", "400");
  });

  it("has only the edges that may move", () => {
    const { rerender } = render(<Notes open resizable="width" />);
    expect(screen.getAllByRole("separator").map((edge) => edge.ariaLabel)).toEqual(["Width"]);
    rerender(<Notes open resizable={false} draggable={false} />);
    expect(screen.queryByRole("separator")).toBeNull();
    expect(screen.queryByRole("button", { name: "Move window" })).toBeNull();
  });

  it("draws nothing again for the steps of a move", async () => {
    const onMove = vi.fn();
    const onPositionChange = vi.fn();
    const rows = <Rows />;
    draws = 0;
    render(
      <Notes defaultOpen onMove={onMove} onPositionChange={onPositionChange}>
        {rows as never}
      </Notes>,
    );
    const grip = win().querySelector("[data-slot=floating-window-grip]") as HTMLElement;
    const at = (clientX: number) => ({ pointerId: 1, isPrimary: true, buttons: 1, clientX });
    const before = draws;
    expect(before).toBeGreaterThan(0);
    fireEvent.pointerDown(grip, { ...at(400), button: 0, pointerType: "mouse" });
    for (const x of [410, 430, 450]) {
      fireEvent.pointerMove(grip, { ...at(x), pointerType: "mouse" });
      await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    }
    expect(onMove).toHaveBeenCalledTimes(3);
    expect(onPositionChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(grip, { ...at(450), buttons: 0, button: 0, pointerType: "mouse" });
    expect(onPositionChange).toHaveBeenCalledTimes(1);
    expect(draws).toBe(before);
  });

  it("follows the hand and the keys where each step of a move is its new position", async () => {
    const onPositionChange = vi.fn();
    render(<Live onPositionChange={onPositionChange} />);
    const grip = win().querySelector("[data-slot=floating-window-grip]") as HTMLElement;
    const at = (clientX: number) => ({ pointerId: 1, isPrimary: true, buttons: 1, clientX });
    const drag = async () => {
      fireEvent.pointerDown(grip, { ...at(400), button: 0, pointerType: "mouse" });
      for (const x of [403, 423, 443, 463]) {
        fireEvent.pointerMove(grip, { ...at(x), pointerType: "mouse" });
        await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
      }
    };
    await drag();
    expect(win().style.translate).toBe("160px 100px");
    fireEvent.pointerUp(grip, { ...at(463), buttons: 0, button: 0, pointerType: "mouse" });
    expect(win().style.translate).toBe("160px 100px");
    expect(onPositionChange).toHaveBeenLastCalledWith({ x: 160, y: 100 });
    await drag();
    fireEvent.keyDown(grip, { key: "Escape" });
    expect(win().style.translate).toBe("160px 100px");
    expect(onPositionChange).toHaveBeenCalledTimes(1);

    const byKeys = async () => {
      await press("Move window");
      await userEvent.click(
        await screen.findByRole("menuitem", { name: "Move with the arrow keys" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Move window" })).toHaveFocus(),
      );
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(win().style.translate).toBe("192px 100px");
    };
    await byKeys();
    await userEvent.keyboard("{Escape}");
    expect(win().style.translate).toBe("160px 100px");
    expect(onPositionChange).toHaveBeenCalledTimes(1);
    await byKeys();
    await userEvent.keyboard("{Enter}");
    expect(win().style.translate).toBe("192px 100px");
    expect(onPositionChange).toHaveBeenLastCalledWith({ x: 192, y: 100 });
  });

  it("takes the focus itself when what has it is folded away", () => {
    const { rerender } = render(<Notes defaultOpen stage="normal" />);
    screen.getByRole("button", { name: "Save" }).focus();
    rerender(<Notes defaultOpen stage="minimized" />);
    expect(win()).toHaveFocus();
    // One in the head stays where it is.
    const restore = screen.getByRole("button", { name: "Restore" });
    restore.focus();
    rerender(<Notes defaultOpen stage="normal" />);
    rerender(<Notes defaultOpen stage="minimized" />);
    expect(restore).toHaveFocus();
  });

  it("closes by Escape only while the focus is in it", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <input aria-label="Supplier" />
        <Notes defaultOpen onOpenChange={onOpenChange} />
      </>,
    );
    await userEvent.type(screen.getByLabelText("Supplier"), "{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "Save" }).focus();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("remembers what somebody has changed, and passes over what it can't read", async () => {
    const { unmount } = render(<Notes defaultOpen rememberAs="notes" />);
    await press("Maximize");
    unmount();
    const again = render(<Notes defaultOpen rememberAs="notes" />);
    expect(win()).toHaveAttribute("data-stage", "maximized");
    again.unmount();
    localStorage.setItem("odd", '{"position":{"x":"far"},"size":[],"stage":"gone"}');
    render(<Notes defaultOpen rememberAs="odd" />);
    expect(placeOf(win())).toEqual(["320px 190px", "360px", "320px"]);
  });

  it("is a sheet without edges and without a place when it is told so", () => {
    render(<Notes open form="sheet" />);
    expect(win()).toHaveAttribute("data-form", "sheet");
    expect(placeOf(win())).toEqual(["", "", ""]);
    expect(screen.queryByRole("separator")).toBeNull();
    expect(screen.queryByRole("button", { name: "Move window" })).toBeNull();
  });

  it("takes its words, a style by its state, a ref and what stays in the page", () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(
      <Notes
        open
        labels={{ close: "Schließen", width: "Breite" }}
        content={
          {
            ref,
            keepMounted: true,
            style: ({ open }: { open: boolean }) => ({ opacity: open ? 0.9 : 0 }),
          } as never
        }
      />,
    );
    expect(screen.getByRole("button", { name: "Schließen" })).toBeInTheDocument();
    expect(screen.getByRole("separator", { name: "Breite" })).toBeInTheDocument();
    expect(ref.current).toBe(win());
    expect(win().style.opacity).toBe("0.9");
    expect(win().style.width).toBe("360px");
    rerender(<Notes open={false} content={{ keepMounted: true }} />);
    expect(screen.getByText("Save")).toBeInTheDocument();
  });

  it("says which part stands in the wrong place", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<FloatingWindowContent />)).toThrow(
      "FloatingWindowContent has to stand in a FloatingWindow",
    );
  });

  it("draws its trigger on a server", () => {
    expect(renderToString(<Notes defaultOpen />)).toMatch(/^<button[^>]*>Open/);
  });
});

describe("FloatingWindowGroup", () => {
  it("puts its open windows in steps, the front one last", async () => {
    const actions = createRef<FloatingWindowGroupActions>();
    render(
      <FloatingWindowGroup actionsRef={actions}>
        <Notes name="One" defaultOpen defaultStage="minimized" />
        <Notes name="Two" defaultOpen />
        <Notes name="Three" />
      </FloatingWindowGroup>,
    );
    expect(win("One")).toHaveAttribute("data-behind", "");
    expect(win("Two")).not.toHaveAttribute("data-behind");
    fireEvent.pointerDown(win("One"));
    expect(win("One")).not.toHaveAttribute("data-behind");
    expect(Number(win("One").style.zIndex)).toBeGreaterThan(Number(win("Two").style.zIndex));
    act(() => actions.current?.cascade());
    expect(win("Two").style.translate).toBe("40px 40px");
    expect(placeOf(win("One"))).toEqual(["80px 80px", "360px", "320px"]);
  });
});
