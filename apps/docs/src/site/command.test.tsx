// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Command } from "./command";

const writeText = vi.fn();
let resized: () => void;
const press = () => act(async () => screen.getByRole("button").click());

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  render(<Command command="npm install glowyx-ui" what="the npm command" />);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Command", () => {
  it("colours the program and the rest", () => {
    const line = document.querySelector("code");
    expect(line?.textContent).toBe("npm install glowyx-ui");
    expect([...(line?.children ?? [])].map((part) => part.textContent)).toEqual([
      "npm",
      " install glowyx-ui",
    ]);
  });

  it("copies, says so, and says Copy again after a while", async () => {
    const button = screen.getByRole("button", { name: "Copy the npm command" });
    await press();
    expect(writeText).toHaveBeenCalledWith("npm install glowyx-ui");
    expect(button.getAttribute("aria-label")).toBe("Copied the npm command");
    expect(screen.getByRole("status").textContent).toBe("Copied");
    // Pressed once more, it stays for as long again.
    act(() => vi.advanceTimersByTime(2000));
    await press();
    act(() => vi.advanceTimersByTime(2000));
    expect(button.getAttribute("aria-label")).toBe("Copied the npm command");
    act(() => vi.advanceTimersByTime(500));
    expect(button.textContent).toBe("Copy");
  });

  it("says when it couldn't, also where there is no clipboard", async () => {
    writeText.mockRejectedValue(new Error("refused"));
    await press();
    expect(screen.getByRole("button", { name: "Failed the npm command" }).textContent).toBe(
      "Failed",
    );
    expect(screen.getByRole("status").textContent).toBe(
      "Couldn't copy. Select the command and copy it instead.",
    );
    act(() => vi.advanceTimersByTime(2500));
    vi.stubGlobal("navigator", {});
    await press();
    expect(screen.getByRole("status").textContent).toMatch(/^Couldn't copy/);
  });

  it("takes the focus only while it scrolls", () => {
    const line = document.querySelector("code") as HTMLElement;
    expect(line.hasAttribute("tabindex")).toBe(false);
    Object.defineProperty(line, "scrollWidth", { value: 400 });
    act(() => resized());
    expect(screen.getByRole("group", { name: "the npm command" })).toBe(line);
    expect(line.tabIndex).toBe(0);
  });
});
