import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UsePrintOptions, type UsePrintReturn, usePrint } from "./use-print.js";

let hook: UsePrintReturn;

function Page({ rows = false, ...options }: UsePrintOptions & { rows?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  hook = usePrint(ref, { ...options, ...(rows && { onBefore: () => setAll(true) }) });
  return (
    <main>
      <nav>Menu</nav>
      <section>
        <div ref={ref} data-testid="receipt">
          {all ? "Every row" : "First rows"}
          <img alt="" src="/logo.png" loading="lazy" />
        </div>
      </section>
    </main>
  );
}

function Elsewhere({ element }: { element: HTMLElement | null }) {
  hook = usePrint({ current: element });
  return null;
}

/** What the page is like at the moment the dialog opens. */
let seen: { html: string; title: string; dark: boolean; css: string }[];
let printed: ReturnType<typeof vi.fn>;
/** What a browser does while its dialog is open, before print() returns. */
let dialog: () => void;

const marks = () => document.querySelectorAll("[data-glowyx-print], style");
const closed = () => window.dispatchEvent(new Event("afterprint"));
/** Presses print, and lets the pictures come. */
async function print() {
  let promise = Promise.resolve();
  await act(async () => {
    promise = hook.print();
  });
  await act(async () => {
    for (const img of document.images) fireEvent.load(img);
    await promise;
  });
}

beforeEach(() => {
  seen = [];
  dialog = () => act(() => void closed());
  printed = vi.fn(() => {
    seen.push({
      html: document.body.innerHTML,
      title: document.title,
      dark: document.documentElement.classList.contains("dark"),
      css: [...document.querySelectorAll("style")].map((style) => style.textContent).join(),
    });
    dialog();
  });
  vi.stubGlobal("print", printed);
  // jsdom says that it is Safari.
  vi.spyOn(navigator, "vendor", "get").mockReturnValue("Google Inc.");
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
  document.title = "Shop";
});
afterEach(() => {
  act(() => void fireEvent.keyDown(document.body));
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.documentElement.className = "";
});

describe("usePrint", () => {
  it("marks the way to the element, and takes the marks away", async () => {
    render(<Page title="Receipt 2041" page="A5" margin="12mm" />, { wrapper: StrictMode });
    await print();
    expect(printed).toHaveBeenCalledTimes(1);
    expect(seen[0]?.html).toMatch(/<main [^>]*="path"[^>]*><nav>Menu<\/nav><section [^>]*="path"/);
    expect(seen[0]?.html).toMatch(/data-testid="receipt" data-glowyx-print="area"/);
    expect(seen[0]?.title).toBe("Receipt 2041");
    expect(seen[0]?.css).toMatch(/@page \{ size: A5; margin: 12mm \}/);
    expect(marks()).toHaveLength(0);
    expect(document.title).toBe("Shop");
    expect(hook.printing).toBe(false);
  });

  it("writes no @page unless it is asked to", async () => {
    render(<Page />);
    await print();
    expect(seen[0]?.css).not.toContain("@page");
  });

  it("waits for onBefore and what it draws", async () => {
    render(<Page rows />);
    await print();
    expect(seen[0]?.html).toContain("Every row");
  });

  it("loads lazy pictures first, and gives up on them after ten seconds", async () => {
    vi.useFakeTimers();
    render(<Page />);
    await act(async () => void hook.print());
    expect(document.images[0]).toHaveAttribute("loading", "eager");
    await act(() => vi.advanceTimersByTimeAsync(9999));
    expect(printed).not.toHaveBeenCalled();
    expect(hook.printing).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(printed).toHaveBeenCalledTimes(1);
  });

  it("prints once for two quick presses", async () => {
    render(<Page />);
    const { print: first } = hook;
    act(() => void hook.print());
    await print();
    expect(printed).toHaveBeenCalledTimes(1);
    expect(hook.print).toBe(first);
    await print();
    expect(printed).toHaveBeenCalledTimes(2);
  });

  it.each([true, false])("prints a dark page in light colours: %s", async (light) => {
    document.documentElement.className = "dark app";
    render(<Page light={light} />);
    await print();
    expect(seen[0]?.dark).toBe(!light);
    expect(document.documentElement).toHaveClass("dark", "app");
  });

  it("keeps the marks in Safari until the next key", async () => {
    vi.spyOn(navigator, "vendor", "get").mockReturnValue("Apple Computer, Inc.");
    render(<Page />);
    await print();
    expect(marks().length).toBeGreaterThan(0);
    expect(hook.printing).toBe(true);
    fireEvent.keyDown(screen.getByTestId("receipt"));
    expect(marks()).toHaveLength(0);
    expect(hook.printing).toBe(false);
  });

  it("is printing during a second print too, where the first has not ended yet", async () => {
    vi.spyOn(navigator, "vendor", "get").mockReturnValue("Apple Computer, Inc.");
    render(<Page />);
    await print();
    await print();
    expect(printed).toHaveBeenCalledTimes(2);
    expect(hook.printing).toBe(true);
    expect(document.querySelectorAll("style")).toHaveLength(1);
    fireEvent.keyDown(document.body);
    expect(hook.printing).toBe(false);
  });

  it("ends with the next press where no event tells of the end", async () => {
    dialog = () => {};
    render(<Page />);
    await print();
    expect(marks().length).toBeGreaterThan(0);
    fireEvent.pointerDown(document.body);
    expect(marks()).toHaveLength(0);
  });

  it("hands on an error from onBefore, and can print again", async () => {
    const onBefore = vi.fn().mockRejectedValueOnce(new Error("offline"));
    render(<Page onBefore={onBefore} />);
    await act(() => expect(hook.print()).rejects.toThrow("offline"));
    expect(hook.printing).toBe(false);
    expect(printed).not.toHaveBeenCalled();
    await print();
    expect(printed).toHaveBeenCalledTimes(1);
  });

  it("doesn't print when it was unmounted meanwhile", async () => {
    let go = () => {};
    const { unmount } = render(<Page onBefore={() => new Promise<void>((done) => (go = done))} />);
    const promise = hook.print();
    await act(async () => {});
    unmount();
    go();
    await promise;
    expect(printed).not.toHaveBeenCalled();
  });

  it("warns when there is no element", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Elsewhere element={null} />);
    await print();
    expect(printed).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(hook.printing).toBe(false);
  });

  it("finds the way out of a shadow root", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<p>Beside</p><div><b></b></div>";
    const element = root.querySelector("b");
    render(<Elsewhere element={element} />);
    let inside = "";
    dialog = () => {
      inside = root.innerHTML;
      closed();
    };
    await print();
    expect(inside).toMatch(/<div [^>]*"path"[^>]*><b [^>]*"area".*<style>/s);
    expect(host.outerHTML).toBe("<div></div>");
    expect(root.innerHTML).toBe("<p>Beside</p><div><b></b></div>");
    host.remove();
  });
});
