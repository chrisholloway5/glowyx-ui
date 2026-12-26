import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SandboxPreview,
  SandboxPreviewBar,
  SandboxPreviewConsole,
  SandboxPreviewFrame,
} from "./sandbox-preview.js";

const frameOf = () => document.querySelector("iframe") as HTMLIFrameElement;
const root = () => document.querySelector("[data-slot=sandbox-preview]") as HTMLElement;

/** What the frame would send. jsdom runs no script in it. */
function say(data: unknown, source: Window | null = frameOf().contentWindow) {
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { data, source }));
  });
}
const ready = () => say({ "glowyx-sandbox": "ready" });
const write = (...lines: { level: string; text: string; line?: number; column?: number }[]) =>
  say({ "glowyx-sandbox": "lines", lines });

describe("SandboxPreview", () => {
  it("puts the page into a frame with a name, which never has the rights of yours", () => {
    render(
      <SandboxPreview
        title="A counter"
        html="<p>Hello</p>"
        // Somebody may write it all the same, in JavaScript.
        allow={["scripts", "same-origin" as "forms", "forms"]}
      />,
    );
    const frame = screen.getByTitle("A counter");
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts allow-forms");
    expect(frame.getAttribute("srcdoc")).toContain("<p>Hello</p>");
    expect(frame.getAttribute("srcdoc")).not.toContain("allow-same-origin");
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  });

  it("gives an address the same closed frame, and refuses one that isn't safe", () => {
    const { rerender } = render(<SandboxPreview title="A" src="https://app.example/a" />);
    expect(frameOf().getAttribute("src")).toBe("https://app.example/a");
    expect(frameOf().getAttribute("sandbox")).toBe("allow-scripts allow-forms");
    expect(screen.queryByRole("button", { name: "Console" })).toBeNull();
    rerender(<SandboxPreview title="A" src="javascript:alert(1)" />);
    expect(frameOf()).toBeNull();
    for (const button of screen.getAllByRole("button", { name: "Run" })) {
      expect(button).toBeDisabled();
    }
  });

  it("is loading until the page says that it is there", () => {
    render(<SandboxPreview title="A" html="a" />);
    expect(root()).toHaveAttribute("data-state", "loading");
    ready();
    expect(root()).toHaveAttribute("data-state", "running");
  });

  it("hears its own frame alone", () => {
    const onMessage = vi.fn();
    render(<SandboxPreview title="A" html="a" onMessage={onMessage} />);
    const news = { "glowyx-sandbox": "message", data: { score: 3 } };
    say(news, window);
    say(news, null);
    expect(onMessage).not.toHaveBeenCalled();
    say(news);
    expect(onMessage.mock.calls).toEqual([[{ score: 3 }]]);
  });

  it("hands on what a page at an address sends, as it is", () => {
    const onMessage = vi.fn();
    render(<SandboxPreview title="A" src="https://app.example" onMessage={onMessage} />);
    say({ "glowyx-sandbox": "lines", lines: [] });
    expect(onMessage).toHaveBeenCalledWith({ "glowyx-sandbox": "lines", lines: [] });
    fireEvent.load(frameOf());
    expect(root()).toHaveAttribute("data-state", "running");
  });

  it("lists what the page writes, and counts its errors in words", async () => {
    const onError = vi.fn();
    render(<SandboxPreview title="A" html="a" onError={onError} />);
    const button = screen.getByRole("button", { name: "Console" });
    await userEvent.click(button);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    write(
      { level: "log", text: "started" },
      { level: "error", text: "x is not defined", line: 4, column: 9 },
      { level: "blocked", text: "https://elsewhere.example" },
    );
    expect(button).toHaveAccessibleName("Console 1 error");
    const lines = within(screen.getByRole("list", { name: "Console" })).getAllByRole("listitem");
    expect(lines.map((line) => line.textContent)).toEqual([
      "started",
      "Error: x is not defined4:9",
      "Blocked: https://elsewhere.example",
    ]);
    expect(onError.mock.calls).toEqual([
      [{ level: "error", text: "x is not defined", line: 4, column: 9 }],
    ]);
    write({ level: "error", text: "again" });
    expect(button).toHaveAccessibleName("Console 2 errors");
  });

  it("keeps the last 200 lines", async () => {
    render(<SandboxPreview title="A" html="a" />);
    await userEvent.click(screen.getByRole("button", { name: "Console" }));
    write(...Array.from({ length: 150 }, (_, i) => ({ level: "log", text: `a${i}` })));
    write(...Array.from({ length: 150 }, (_, i) => ({ level: "log", text: `b${i}` })));
    const lines = screen.getAllByRole("listitem");
    expect(lines).toHaveLength(200);
    expect(lines[0]).toHaveTextContent("a100");
    expect(lines.at(-1)).toHaveTextContent("b149");
  });

  it("begins anew with Reload: another frame, an empty console, and a word once it is there", async () => {
    render(<SandboxPreview title="A" html="a" />);
    ready();
    write({ level: "error", text: "x" });
    const first = frameOf();
    const reload = screen.getByRole("button", { name: "Reload" });
    await userEvent.click(reload);
    expect(frameOf()).not.toBe(first);
    expect(reload).toHaveFocus();
    expect(screen.getByRole("button", { name: "Console" })).toHaveAccessibleName("Console");
    expect(root()).toHaveAttribute("data-state", "loading");
    ready();

    expect(await screen.findByText("The page has loaded")).toBeInTheDocument();
  });

  it("takes the page out with Stop, and brings it back with Run", async () => {
    render(<SandboxPreview title="A" html="a" />);
    ready();
    const stop = screen.getByRole("button", { name: "Stop" });
    await userEvent.click(stop);
    expect(frameOf()).toBeNull();
    expect(root()).toHaveAttribute("data-state", "idle");
    expect(stop).toHaveFocus();
    expect(stop).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getAllByRole("button", { name: "Run" })[1] as HTMLElement);
    expect(frameOf()).toBeInTheDocument();
  });

  it("waits for a press without autoRun, also after new HTML", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { rerender } = render(<SandboxPreview title="A" html="a" autoRun={false} />);
    expect(frameOf()).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Run" })[0] as HTMLElement);
    expect(frameOf()).toBeInTheDocument();
    rerender(<SandboxPreview title="A" html="b" autoRun={false} />);
    act(() => void vi.advanceTimersByTime(400));
    expect(frameOf()).toBeNull();
  });

  it("loads anew for another reloadKey, and not for lists written anew", () => {
    const page = (reloadKey: number) => (
      <SandboxPreview title="A" html="a" allow={["scripts"]} network={[]} reloadKey={reloadKey} />
    );
    const { rerender } = render(page(1));
    const first = frameOf();
    rerender(page(1));
    expect(frameOf()).toBe(first);
    rerender(page(2));
    expect(frameOf()).not.toBe(first);
  });

  it("goes on while it gets another title", () => {
    const { rerender } = render(<SandboxPreview title="Untitled" html="a" />);
    const first = frameOf();
    rerender(<SandboxPreview title="A counter" html="a" />);
    expect(screen.getByTitle("A counter")).toBe(first);
  });

  it("has three widths, of your own choice too", async () => {
    const onDeviceChange = vi.fn();
    render(<SandboxPreview title="A" html="a" onDeviceChange={onDeviceChange} />);
    const first = frameOf();
    const group = screen.getByRole("radiogroup", { name: "Width" });
    await userEvent.click(within(group).getByRole("radio", { name: "Phone" }));
    expect(onDeviceChange).toHaveBeenLastCalledWith("phone");
    expect(root()).toHaveAttribute("data-device", "phone");
    // The page goes on as it was.
    expect(frameOf()).toBe(first);
  });

  it("can be passed by with a keyboard", async () => {
    render(<SandboxPreview title="A" html="a" />);
    const skip = screen.getByRole("button", { name: "Skip the preview" });
    expect(skip.compareDocumentPosition(frameOf())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    skip.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("End of the preview")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Console" })).toHaveFocus();
  });

  it("speaks another language", () => {
    render(
      <SandboxPreview title="A" html="a" labels={{ reload: "Recarregar", console: "Consola" }} />,
    );
    expect(screen.getByRole("button", { name: "Recarregar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Consola" })).toBeInTheDocument();
  });

  it("takes parts of its own, a ref and the props of a div", () => {
    const ref = createRef<HTMLElement>();
    render(
      <SandboxPreview ref={ref} title="A" html="a" variant="plain" id="mine" className="h-96">
        <SandboxPreviewBar>
          <button type="button">Copy</button>
        </SandboxPreviewBar>
        <SandboxPreviewFrame className="basis-96" />
      </SandboxPreview>,
    );
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("h-96");
    expect(root()).toHaveAttribute("id", "mine");
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Console" })).toBeNull();
  });

  it("starts nothing on a server", () => {
    const html = renderToString(<SandboxPreview title="A" html="<b>a</b>" />);
    expect(html).not.toContain("<iframe");
    expect(html).toContain('data-state="loading"');
  });

  it("says what is missing around a part", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SandboxPreviewConsole />)).toThrow("must be used inside SandboxPreview");
  });

  describe("with a clock", () => {
    beforeEach(() => void vi.useFakeTimers());

    it("makes one reload of five changes in 100 ms", () => {
      const { rerender } = render(<SandboxPreview title="A" html="a" />);
      const frames = new Set([frameOf()]);
      for (const html of ["b", "c", "d", "e", "f"]) {
        rerender(<SandboxPreview title="A" html={html} />);
        act(() => void vi.advanceTimersByTime(20));
        frames.add(frameOf());
      }
      expect(frames.size).toBe(1);
      act(() => void vi.advanceTimersByTime(400));
      frames.add(frameOf());
      expect(frames.size).toBe(2);
      expect(frameOf().getAttribute("srcdoc")).toContain('f"></iframe>');
    });

    it("says so where no script runs", () => {
      render(
        <SandboxPreview title="A" html="a">
          <SandboxPreviewFrame />
          <SandboxPreviewConsole defaultOpen />
        </SandboxPreview>,
      );
      fireEvent.load(frameOf());
      act(() => void vi.advanceTimersByTime(1600));
      expect(root()).toHaveAttribute("data-state", "running");
      expect(screen.getByRole("listitem")).toHaveTextContent("Warning: The page’s scripts can’t");
    });

    it("says nothing of the kind to a page that has spoken", () => {
      render(
        <SandboxPreview title="A" html="a">
          <SandboxPreviewFrame />
          <SandboxPreviewConsole defaultOpen />
        </SandboxPreview>,
      );
      ready();
      fireEvent.load(frameOf());
      act(() => void vi.advanceTimersByTime(1600));
      expect(screen.queryByRole("listitem")).toBeNull();
    });
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
