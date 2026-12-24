// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "../site/theme-toggle";
import { Controls } from "./controls";
import { makeTheme } from "./make-theme.ts";
import { defaultSettings, type ThemeSettings } from "./settings.ts";
import { arrive, type Shown } from "./shown.ts";
import { starters } from "./starters.ts";

const onChange = vi.fn();
const onKeep = vi.fn();
const lemon = { ...defaultSettings, brand: "#e6ff00" };

function Drawn({ shown, fieldKey = 0 }: { shown: Shown; fieldKey?: number }) {
  return (
    <Controls
      shown={shown}
      theme={makeTheme(shown.settings.brand)}
      fieldKey={fieldKey}
      onChange={onChange}
      onKeep={onKeep}
    />
  );
}
const at = (settings: Partial<ThemeSettings> = {}, kept?: ThemeSettings) =>
  arrive({ ...defaultSettings, ...settings }, kept);

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.className = "";
  localStorage.clear();
});

describe("the theme maker's controls", () => {
  it("hand on each change by itself", async () => {
    const user = userEvent.setup();
    render(<Drawn shown={at()} />);
    await user.click(screen.getByRole("button", { name: "Lemon" }));
    expect(onChange).toHaveBeenLastCalledWith({ brand: "#e6ff00" });
    fireEvent.keyDown(screen.getByRole("slider", { hidden: true }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith({ radius: 1.125 });
    const font = screen.getByRole("combobox", { name: "Font" });
    await user.clear(font);
    await user.type(font, "Onest");
    await user.click(await screen.findByRole("option", { name: "Onest" }));
    expect(onChange).toHaveBeenLastCalledWith({ font: "font-onest" });
    await user.click(screen.getByRole("switch", { name: "Use it across these docs" }));
    expect(onKeep).toHaveBeenCalledWith(true);
  });

  it("have a colour for whoever has none, and it isn't one of ours", async () => {
    const user = userEvent.setup();
    render(<Drawn shown={at()} />);
    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    const { brand } = onChange.mock.lastCall?.[0] ?? {};
    expect(brand).toMatch(/^#[\da-f]{6}$/);
    expect(starters.map(({ hex }) => hex)).not.toContain(brand);
  });

  it("keep one colour pressed, and none for a colour of your own", async () => {
    const { rerender } = render(<Drawn shown={at(lemon)} />);
    const dot = () => screen.getByRole("button", { name: "Lemon" });
    expect(dot().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(dot());
    expect(onChange).not.toHaveBeenCalled();
    rerender(<Drawn shown={at({ brand: "#123456" })} />);
    const group = screen.getByRole("group", { name: "Colours to start from" });
    expect(group.querySelector('[aria-pressed="true"]')).toBeNull();
  });

  it("share light and dark with the header", async () => {
    render(
      <>
        <ThemeToggle />
        <Drawn shown={at()} />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    await screen.findByRole("button", { name: "Switch to light theme" });
  });

  it("say what the switch will replace", () => {
    const words = () => {
      const id = screen.getByRole("switch").getAttribute("aria-describedby") ?? "";
      return document.getElementById(id)?.textContent;
    };
    const { rerender } = render(<Drawn shown={at()} />);
    expect(words()).toBe("Kept in this browser. Reset brings the Glowyx theme back.");
    rerender(<Drawn shown={at({ brand: "#be185d" }, lemon)} />);
    expect(words()).toMatch(/^You have kept another theme\./);
  });

  it("clear a mistake with another key", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Drawn shown={at()} />);
    const field = () => screen.getByRole("textbox", { name: "Brand colour" }) as HTMLInputElement;
    await user.clear(field());
    await user.type(field(), "tea");
    screen.getByText(/That isn't a colour/);
    rerender(<Drawn shown={at()} fieldKey={1} />);
    expect(field().value).toBe("#2351de");
    expect(screen.queryByText(/That isn't a colour/)).toBeNull();
  });

  it("keep quiet while the outcome is the same", async () => {
    const { rerender } = render(<Drawn shown={at()} />);
    const note = screen.getByText(/^Buttons are the colour you chose/);
    expect(note.getAttribute("role")).toBe("status");
    let changes = 0;
    const observer = new MutationObserver((records) => {
      changes += records.length;
    });
    observer.observe(note, { childList: true, characterData: true, subtree: true });
    for (let i = 0; i < 10; i += 1) {
      rerender(<Drawn shown={at({ brand: `#2351d${i}` })} />);
    }
    await Promise.resolve();
    expect(changes).toBe(0);
    rerender(<Drawn shown={at(lemon)} />);
    await Promise.resolve();
    expect(changes).toBeGreaterThan(0);
    observer.disconnect();
  });

  it("have nothing that axe finds", async () => {
    const { container } = render(<Drawn shown={at()} />);
    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
    });
    expect(violations.map(({ id }) => id)).toEqual([]);
  });
});
