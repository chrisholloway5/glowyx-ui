import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import {
  type PanelSizes,
  ResizableHandle,
  ResizablePanel,
  type ResizablePanelProps,
  ResizablePanels,
  type ResizablePanelsProps,
  useResizablePanels,
} from "./resizable-panels.js";

/** The group's width, or its height. jsdom lays nothing out, so this does what flex does. */
let total = 0;

const px = (text: string) =>
  text.endsWith("%") ? (Number.parseFloat(text) / 100) * total : Number.parseFloat(text);

function sizeOf(panel: Element): number {
  const all = Array.from(panel.parentElement?.children ?? []);
  const panels = all.filter((el) => (el as HTMLElement).dataset.slot === "resizable-panel");
  const read = panels.map((el) => {
    const { flexGrow, flexBasis, minWidth, minHeight } = (el as HTMLElement).style;
    return {
      el,
      grow: Number(flexGrow),
      basis: px(flexBasis),
      min: px(minWidth || minHeight || "0px"),
    };
  });
  // One px for each handle between them.
  const rest = total - (panels.length - 1) - read.reduce((sum, { basis }) => sum + basis, 0);
  const grow = read.reduce((sum, part) => sum + part.grow, 0);
  const own = read.find(({ el }) => el === panel);
  return own ? Math.max(own.min, own.basis + (grow ? (own.grow / grow) * rest : 0)) : 0;
}

beforeEach(() => {
  total = 601;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const slot = (this as HTMLElement).dataset.slot;
    const size =
      slot === "resizable-panels-track" ? total : slot === "resizable-panel" ? sizeOf(this) : 0;
    return new DOMRect(0, 0, size, size);
  });
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
    run();
    return 0;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

interface Props extends Partial<ResizablePanelsProps> {
  files?: Partial<ResizablePanelProps>;
}

function Editor({ files, children, ...props }: Props) {
  return (
    <ResizablePanels {...props}>
      <ResizablePanel id="files" defaultSize={200} minSize={100} {...files}>
        {files?.children ?? <button type="button">Open a file</button>}
      </ResizablePanel>
      <ResizableHandle label="Resize the files" />
      <ResizablePanel id="text" minSize={100}>
        Text
      </ResizablePanel>
      {children}
    </ResizablePanels>
  );
}

function Preview({ shown = true }: { shown?: boolean }) {
  return (
    <Editor>
      {shown ? (
        <>
          <ResizableHandle label="Resize the preview" />
          <ResizablePanel id="preview" defaultSize={150} minSize={100}>
            Preview
          </ResizablePanel>
        </>
      ) : null}
    </Editor>
  );
}

function FoldButton() {
  const { collapse, expand, reset } = useResizablePanels();
  return (
    <>
      <button type="button" onClick={() => collapse("files")}>
        Hide
      </button>
      <button type="button" onClick={() => expand("files")}>
        Show
      </button>
      <button type="button" onClick={reset}>
        Reset all
      </button>
    </>
  );
}

function Held({ onChange }: { onChange: (sizes: PanelSizes) => void }) {
  const [sizes, setSizes] = useState<PanelSizes>({ files: 250 });
  return (
    <Editor
      sizes={sizes}
      onSizesChange={(next) => {
        onChange(next);
        setSizes({ ...next, files: 300 });
      }}
    />
  );
}

const panel = (text: string) => {
  const found = screen.getByText(text).closest("[data-slot=resizable-panel]");
  if (!found) throw new Error(`No panel holds ${text}`);
  return found as HTMLElement;
};
const files = () => panel("Open a file");
const handle = (name = "Resize the files") => screen.getByRole("separator", { name });
function resize(to: number) {
  total = to;
  act(() => triggerResize(files().parentElement as Element, to, to));
}
const value = () => Number(handle().getAttribute("aria-valuenow"));
const pointer = (clientX: number, more = {}) => ({
  clientX,
  pointerId: 1,
  isPrimary: true,
  button: 0,
  ...more,
});

function drag(from: number, to: number, name?: string) {
  fireEvent.pointerDown(handle(name), pointer(from));
  fireEvent.pointerMove(handle(name), pointer(to));
}

describe("ResizablePanels", () => {
  it("has its first sizes in the HTML, and hydrates without a word", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    const all = (
      <StrictMode>
        <Editor saveAs="editor" />
      </StrictMode>
    );
    box.innerHTML = renderToString(all);
    expect(box.innerHTML).toContain("flex:0 1 200px");
    expect(box.innerHTML).toContain("min-width:100px");
    const root = await act(async () => hydrateRoot(box, all));
    expect(complain).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });

  it("tells a screen reader what is moved and how far it can go", () => {
    render(<Editor />);
    expect(handle()).toHaveAttribute("aria-orientation", "vertical");
    expect(handle()).toHaveAttribute("aria-valuenow", "200");
    expect(handle()).toHaveAttribute("aria-valuemin", "100");
    expect(handle()).toHaveAttribute("aria-valuemax", "500");
    expect(handle()).toHaveAttribute("aria-controls", files().id);
  });

  it("moves with the arrows, Shift, Home and End", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    const committed = vi.fn();
    render(<Editor onSizesChange={changed} onSizesCommitted={committed} />);
    act(() => handle().focus());
    await user.keyboard("{ArrowRight}");
    expect(value()).toBe(210);
    expect(changed).toHaveBeenLastCalledWith({ files: 210, text: "fill" });
    expect(committed).toHaveBeenLastCalledWith({ files: 210, text: "fill" });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(value()).toBe(160);
    await user.keyboard("{End}");
    expect(value()).toBe(500);
    await user.keyboard("{Home}");
    expect(value()).toBe(100);
    committed.mockClear();
    await user.keyboard("{ArrowLeft}{Home}{ArrowUp}");
    expect(value()).toBe(100);
  });

  it("turns the arrows round from right to left", async () => {
    const user = userEvent.setup();
    render(<Editor dir="rtl" style={{ direction: "rtl" }} />);
    act(() => handle().focus());
    await user.keyboard("{ArrowLeft}");
    expect(value()).toBe(210);
  });

  it("follows the pointer, and keeps px when the window grows", () => {
    const committed = vi.fn();
    render(<Editor onSizesCommitted={committed} />);
    drag(200, 260);
    expect(files().style.flex).toBe("0 1 260px");
    expect(committed).not.toHaveBeenCalled();
    fireEvent.pointerUp(handle(), pointer(260));
    expect(committed).toHaveBeenCalledTimes(1);
    resize(1001);
    expect(value()).toBe(260);
    expect(handle()).toHaveAttribute("aria-valuemax", "900");
  });

  it("Escape puts everything back, also what was pushed", () => {
    render(<Preview />);
    drag(200, 580);
    expect(value()).toBe(399);
    expect(panel("Preview").style.flex).toBe("0 1 100px");
    fireEvent.keyDown(handle(), { key: "Escape" });
    expect(value()).toBe(200);
    expect(panel("Preview").style.flex).toBe("0 1 150px");
  });

  it("closes a collapsible panel below half its smallest size, and opens it at its last size", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Editor files={{ collapsible: true, onOpenChange }} />);
    drag(200, 60);
    expect(files()).toHaveAttribute("data-open");
    expect(value()).toBe(100);
    fireEvent.pointerMove(handle(), pointer(40));
    expect(files()).toHaveAttribute("data-closed");
    fireEvent.pointerUp(handle(), pointer(40));
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(files().style.flex).toBe("0 0 0px");
    expect(files()).toHaveClass("invisible");
    act(() => handle().focus());
    await user.keyboard("{Enter}");
    expect(value()).toBe(200);
    await user.keyboard("{Enter}");
    expect(value()).toBe(0);
    await user.keyboard("{ArrowRight}");
    expect(value()).toBe(100);
  });

  it("closes the panel after the handle when only that one closes", async () => {
    const user = userEvent.setup();
    render(
      <ResizablePanels>
        <ResizablePanel>Text</ResizablePanel>
        <ResizableHandle label="Resize the files" />
        <ResizablePanel defaultSize={200} collapsible collapsedSize={40}>
          Chat
        </ResizablePanel>
      </ResizablePanels>,
    );
    act(() => handle().focus());
    await user.keyboard("{Enter}");
    expect(panel("Chat").style.flex).toBe("0 0 40px");
    expect(panel("Chat")).not.toHaveClass("invisible");
    expect(value()).toBe(560);
  });

  it("closes nothing with the arrows, however far they go", async () => {
    const user = userEvent.setup();
    render(<Editor files={{ collapsible: true, defaultSize: 60, minSize: 48 }} />);
    act(() => handle().focus());
    await user.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}");
    expect(files()).toHaveAttribute("data-open");
    expect(value()).toBe(48);
  });

  it("opens the panel that is closed first, when both beside the handle can close", async () => {
    const user = userEvent.setup();
    render(
      <ResizablePanels>
        <ResizablePanel collapsible>Text</ResizablePanel>
        <ResizableHandle label="Resize the files" />
        <ResizablePanel defaultSize={200} collapsible defaultOpen={false}>
          Chat
        </ResizablePanel>
      </ResizablePanels>,
    );
    act(() => handle().focus());
    await user.keyboard("{Enter}");
    expect(panel("Chat")).toHaveAttribute("data-open");
    expect(panel("Text")).toHaveAttribute("data-open");
    await user.keyboard("{Enter}");
    expect(panel("Text")).toHaveAttribute("data-closed");
  });

  it("gives the focus to the handle when the panel it is in closes", () => {
    const { rerender } = render(<Editor files={{ collapsible: true, open: true }} />);
    screen.getByRole("button", { name: "Open a file" }).focus();
    rerender(<Editor files={{ collapsible: true, open: false }} />);
    expect(handle()).toHaveFocus();
  });

  it("leaves open to whoever holds it", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Editor files={{ collapsible: true, open: true, onOpenChange }} />);
    act(() => handle().focus());
    await user.keyboard("{Enter}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(files()).toHaveAttribute("data-open");
  });

  it("closes, opens and resets from a button inside", async () => {
    const user = userEvent.setup();
    render(
      <Editor files={{ collapsible: true }}>
        <FoldButton />
      </Editor>,
    );
    act(() => handle().focus());
    await user.keyboard("{ArrowRight}");
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(value()).toBe(0);
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(value()).toBe(210);
    await user.click(screen.getByRole("button", { name: "Reset all" }));
    expect(value()).toBe(200);
  });

  it("offers the same in a menu after a click, and a double click resets", async () => {
    vi.useFakeTimers();
    const click = () => {
      fireEvent.pointerDown(handle(), pointer(200));
      fireEvent.pointerUp(handle(), pointer(200));
    };
    render(<Editor files={{ collapsible: true }} />);
    drag(200, 300);
    fireEvent.pointerUp(handle(), pointer(300));
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByRole("menu")).toBeNull();
    click();
    click();
    act(() => void vi.advanceTimersByTime(1000));
    expect(value()).toBe(200);
    expect(screen.queryByRole("menu")).toBeNull();

    click();
    act(() => void vi.advanceTimersByTime(300));
    vi.useRealTimers();
    const user = userEvent.setup();
    expect(await screen.findByRole("menu", { name: "Resize the files" })).toBeVisible();
    await user.click(screen.getByRole("menuitem", { name: "Make larger" }));
    expect(value()).toBe(250);
    await user.click(screen.getByRole("menuitem", { name: "Make smaller" }));
    expect(value()).toBe(200);
    await user.click(screen.getByRole("menuitem", { name: "Close panel" }));
    expect(value()).toBe(0);
    await waitFor(() => expect(screen.getByRole("menu")).toHaveAttribute("data-closed"));
  });

  it("opens the menu for a screen reader's click, which has no pointer", async () => {
    render(<Editor />);
    fireEvent.click(handle(), { detail: 0 });
    expect(await screen.findByRole("menu")).toBeVisible();
    expect(screen.queryByRole("menuitem", { name: "Close panel" })).toBeNull();
  });

  it("measures once it is shown", () => {
    total = 0;
    render(<Editor />);
    expect(handle()).not.toHaveAttribute("aria-valuenow");
    expect(files().style.flex).toBe("0 1 200px");
    resize(601);
    expect(value()).toBe(200);
  });

  it("keeps the others' sizes when a panel goes and comes back", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Preview />);
    act(() => handle("Resize the preview").focus());
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    act(() => handle().focus());
    await user.keyboard("{ArrowRight}");
    rerender(<Preview shown={false} />);
    expect(value()).toBe(210);
    rerender(<Preview />);
    expect(value()).toBe(210);
    expect(panel("Preview").style.flex).toBe("0 1 170px");
  });

  it("makes the last ones smaller when there isn't room for all, and gives it back", () => {
    render(<Preview />);
    resize(252);
    expect(files().style.minWidth).toBe("100px");
    expect(panel("Preview").style.minWidth).toBe("50px");
    resize(602);
    expect(panel("Preview").style.minWidth).toBe("100px");
  });

  it("lets the last one take the rest when none fills", () => {
    render(
      <ResizablePanels>
        <ResizablePanel defaultSize={100}>One</ResizablePanel>
        <ResizableHandle label="Resize" />
        <ResizablePanel defaultSize={100}>Two</ResizablePanel>
      </ResizablePanels>,
    );
    expect(panel("One").style.flexGrow).toBe("0");
    expect(panel("Two").style.flexGrow).toBe("1");
  });

  it("follows sizes from outside, and changes none by itself", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    render(<Held onChange={changed} />);
    expect(value()).toBe(250);
    act(() => handle().focus());
    await user.keyboard("{ArrowRight}");
    expect(changed).toHaveBeenCalledWith({ files: 260, text: "fill" });
    expect(value()).toBe(300);
  });

  it("remembers what people chose", async () => {
    const user = userEvent.setup();
    const first = render(<Editor saveAs="editor" files={{ collapsible: true }} />);
    act(() => handle().focus());
    await user.keyboard("{ArrowRight}{Enter}");
    first.unmount();
    render(<Editor saveAs="editor" files={{ collapsible: true }} />);
    expect(value()).toBe(0);
    act(() => handle().focus());
    await user.keyboard("{Enter}");
    expect(value()).toBe(210);
  });

  it("is out of use when disabled", () => {
    render(<Editor disabled />);
    expect(handle()).toHaveAttribute("aria-disabled", "true");
    expect(handle()).not.toHaveAttribute("tabindex");
    fireEvent.click(handle(), { detail: 0 });
    drag(200, 300);
    expect(value()).toBe(200);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("stands above each other, and nests", () => {
    render(
      <ResizablePanels orientation="vertical">
        <ResizablePanel defaultSize="30%">Top</ResizablePanel>
        <ResizableHandle label="Resize the top" />
        <ResizablePanel>
          <Editor />
        </ResizablePanel>
      </ResizablePanels>,
    );
    expect(panel("Top").style.minHeight).toBe("48px");
    expect(handle("Resize the top")).toHaveAttribute("aria-orientation", "horizontal");
    expect(value()).toBe(200);
  });

  it("joins the Tab order when what comes later doesn't fit", async () => {
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
      return this.querySelector("article") ? 500 : 0;
    });
    const { rerender } = render(<Editor files={{ children: <p>Loading</p> }} />);
    expect(screen.queryByRole("group", { name: "files" })).toBeNull();
    rerender(<Editor files={{ children: <article>All of it</article> }} />);
    expect(await screen.findByRole("group", { name: "files" })).toHaveAttribute("tabindex", "0");
  });

  it("passes className, style, refs and props on", () => {
    const group = createRef<HTMLElement>();
    const one = createRef<HTMLElement>();
    const line = createRef<HTMLElement>();
    render(
      <ResizablePanels ref={group} className="h-80" data-mine="">
        <ResizablePanel ref={one} className="overflow-hidden" style={{ color: "red" }}>
          One
        </ResizablePanel>
        <ResizableHandle ref={line} label="Resize" className="z-20" variant="grip" />
        <ResizablePanel>Two</ResizablePanel>
      </ResizablePanels>,
    );
    expect(group.current).toHaveClass("h-80");
    expect(group.current).not.toHaveClass("h-full");
    expect(group.current).toHaveAttribute("data-mine");
    expect(one.current).toHaveClass("overflow-hidden");
    expect(one.current).toHaveStyle({ color: "rgb(255, 0, 0)" });
    expect(line.current).toHaveClass("z-20");
    expect(line.current).toBe(handle("Resize"));
  });

  it("throws a sentence that helps when a part stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ResizablePanel>One</ResizablePanel>)).toThrow("inside <ResizablePanels>");
  });

  it("passes axe", async () => {
    const { container } = render(<Preview />);
    await expectNoA11yViolations(container);
  });
});
