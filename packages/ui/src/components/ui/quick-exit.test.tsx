import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { QuickExit } from "./quick-exit.js";

const box = () => document.querySelector("[data-slot=quick-exit]");
const link = () => screen.getByRole("link", { name: "Leave this page", hidden: true });
const count = () => document.querySelector("[data-slot=quick-exit-count]");
const key = (name: string, init: KeyboardEventInit = {}) => {
  fireEvent.keyDown(document.body, { key: name, ...init });
  fireEvent.keyUp(document.body, { key: name, ...init });
};
const isEmpty = () => document.body.style.display === "none";

// jsdom goes only to another place in the same page, which is enough to see that it went.
beforeEach(() => {
  vi.useFakeTimers();
  document.title = "Help with violence at home";
  history.replaceState(null, "", "/help");
});
afterEach(() => {
  vi.useRealTimers();
  document.body.removeAttribute("style");
  document.documentElement.removeAttribute("style");
  for (const icon of document.querySelectorAll("link[rel~=icon]")) icon.remove();
});

describe("QuickExit", () => {
  it("is a plain link on a server, with its place and no script needed", () => {
    const html = renderToString(<QuickExit href="https://www.example.org/" />);
    expect(html).toContain('href="https://www.example.org/"');
    expect(html).toContain('rel="noreferrer nofollow"');
    expect(html).toContain("Leave this page");
  });

  it("empties the page and names the tab anew before it leaves, in place of its own history entry", () => {
    const icon = document.head.appendChild(document.createElement("link"));
    icon.rel = "shortcut icon";
    icon.href = "/logo.png";
    document.body.style.backgroundColor = "rgb(20, 20, 30)";
    const entries = history.length;
    const onExit = vi.fn(() => expect(location.hash).toBe("#weather"));
    const onClick = vi.fn(() => expect(isEmpty()).toBe(true));
    render(<QuickExit href="#weather" onExit={onExit} onClick={onClick} />);
    fireEvent.click(link());
    expect(isEmpty()).toBe(true);
    expect(document.documentElement.style.background).toBe("rgb(20, 20, 30)");
    expect(document.title).toBe("New tab");
    expect(icon.href).toBe("data:,");
    expect(location.hash).toBe("#weather");
    expect(history.length).toBe(entries);
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("isn't held up by a page that asks before it closes, nor by a handler that says no", () => {
    const ask = vi.fn();
    window.addEventListener("beforeunload", ask);
    render(<QuickExit href="#weather" onClick={(event) => event.preventDefault()} />);
    fireEvent.click(link(), { shiftKey: true });
    window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    window.removeEventListener("beforeunload", ask);
    expect(ask).not.toHaveBeenCalled();
    expect(location.hash).toBe("#weather");
  });

  it("opens a second page only when asked", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const { rerender } = render(<QuickExit href="#a" />);
    fireEvent.click(link());
    expect(open).not.toHaveBeenCalled();
    rerender(<QuickExit href="#b" newTab exitTitle="Weather" />);
    fireEvent.click(link());
    expect(open).toHaveBeenCalledWith("#b", "_blank", "noopener,noreferrer");
    expect(document.title).toBe("Weather");
    open.mockRestore();
  });

  it("leaves on Shift three times, and says how many are left", () => {
    render(<QuickExit href="#weather" />);
    expect(link()).toHaveAccessibleDescription("Press Shift 3 times to leave");
    expect(count()).toBeEmptyDOMElement();
    key("Shift");
    expect(count()).toHaveTextContent("Press Shift 2 more times to leave");
    expect(document.querySelectorAll("circle[fill=currentColor]")).toHaveLength(1);
    key("Shift");
    expect(count()).toHaveTextContent("Press Shift once more to leave");
    expect(isEmpty()).toBe(false);
    key("Shift");
    expect(isEmpty()).toBe(true);
    expect(location.hash).toBe("#weather");
  });

  it("begins again after another key, a press of the mouse, or five seconds", () => {
    render(<QuickExit href="#weather" />);
    const twice = () => {
      key("Shift");
      key("Shift");
    };
    twice();
    key("a");
    expect(count()).toBeEmptyDOMElement();
    twice();
    fireEvent.pointerDown(document.body);
    twice();
    act(() => vi.advanceTimersByTime(5000));
    expect(count()).toBeEmptyDOMElement();
    twice();
    expect(isEmpty()).toBe(false);
  });

  it("counts neither capital letters, a held key, nor Alt and Shift", () => {
    render(<QuickExit href="#weather" />);
    for (const letter of ["A", "B", "C"]) {
      fireEvent.keyDown(document.body, { key: "Shift" });
      key(letter, { shiftKey: true });
      fireEvent.keyUp(document.body, { key: "Shift" });
      key("Shift", { altKey: true });
      expect(count()).toBeEmptyDOMElement();
    }
    fireEvent.keyDown(document.body, { key: "Shift" });
    for (let i = 0; i < 4; i++) fireEvent.keyDown(document.body, { key: "Shift", repeat: true });
    fireEvent.keyUp(document.body, { key: "Shift" });
    expect(count()).toHaveTextContent("2 more");
  });

  it("hears the keys although something in the page keeps them to itself", () => {
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it stands for an editor
      <div onKeyDown={(event) => event.stopPropagation()}>
        <input aria-label="Name" />
        <QuickExit href="#weather" />
      </div>,
    );
    const field = screen.getByRole("textbox");
    for (let i = 0; i < 3; i++) {
      fireEvent.keyDown(field, { key: "Shift" });
      fireEvent.keyUp(field, { key: "Shift" });
    }
    expect(isEmpty()).toBe(true);
  });

  it("does without the shortcut, and speaks another language", () => {
    const { rerender } = render(<QuickExit href="#weather" shortcut={false} />);
    for (let i = 0; i < 3; i++) key("Shift");
    expect(isEmpty()).toBe(false);
    expect(link()).not.toHaveAccessibleDescription();
    rerender(
      <QuickExit
        href="#weather"
        label="Seite verlassen"
        shortcutLabel={(left) => `Noch ${left}-mal Umschalt`}
      />,
    );
    expect(screen.getByRole("link", { name: "Seite verlassen" })).toHaveAccessibleDescription(
      "Noch 3-mal Umschalt",
    );
    key("Shift");
    expect(count()).toHaveTextContent("Noch 2-mal Umschalt");
  });

  it("gives its box the classes and the link the rest", () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <QuickExit
        ref={ref}
        href="#weather"
        position="bottom"
        size="lg"
        variant="destructive"
        className="m-8"
        style={{ opacity: 0.9 }}
        id="exit"
      />,
    );
    expect(ref.current).toBe(link());
    expect(link()).toHaveAttribute("id", "exit");
    expect(box()).toHaveClass("m-8");
    expect(box()).not.toHaveClass("m-4");
    expect(box()).toHaveStyle({ opacity: "0.9" });
    expect(box()).toHaveAttribute("data-position", "bottom");
    expect(box()).toHaveAttribute("aria-live", "polite");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    const { container } = render(<QuickExit href="https://www.example.org/" />);
    await expectNoA11yViolations(container);
  });
});
