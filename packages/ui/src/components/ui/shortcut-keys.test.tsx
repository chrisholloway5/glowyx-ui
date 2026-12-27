import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShortcutKeys } from "./shortcut-keys.js";

const onMac = () => vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
/** What a screen reader has of it, and what others see. */
const read = (element: Element) => ({
  said: element.querySelector("[data-slot=shortcut-keys-text]")?.textContent,
  seen: element.querySelector("[aria-hidden=true]")?.textContent,
});

afterEach(() => vi.restoreAllMocks());

describe("ShortcutKeys", () => {
  it.each([
    ["mod+shift+p", "CtrlShiftP", "Control, Shift, P"],
    ["g then h", "GthenH", "G then H"],
    [["mod+/", "?"], "Ctrl/or?", "Control, Slash or Question mark"],
    ["alt+arrowup", "Alt↑", "Alt, Arrow Up"],
    ["mod++", "Ctrl+", "Control, Plus"],
  ])("draws %s in keys and says it in words", (keys, seen, said) => {
    render(<ShortcutKeys data-testid="keys" keys={keys} />);
    expect(read(screen.getByTestId("keys"))).toEqual({ seen, said });
  });

  it("has the keys of a Mac there, and other words where they are given", () => {
    onMac();
    const words = { or: "oder", names: { command: "Befehl", "?": "Fragezeichen" } };
    render(<ShortcutKeys data-testid="keys" keys={["mod+alt+k", "?"]} labels={words} />);
    expect(read(screen.getByTestId("keys"))).toEqual({
      seen: "⌘⌥Koder?",
      said: "Befehl, Option, K oder Fragezeichen",
    });
  });

  it("is taken over from a server without a word, and then has the right keys", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    onMac();
    const box = document.createElement("div");
    box.innerHTML = renderToString(<ShortcutKeys keys="mod+k" />);
    expect(read(box).seen).toMatch(/K$/);
    const root = await act(async () => hydrateRoot(box, <ShortcutKeys keys="mod+k" />));
    expect(read(box)).toEqual({ seen: "⌘K", said: "Command, K" });
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("has the keys of the system it is told, also on a server and on another one", () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(<ShortcutKeys system="apple" keys="mod+k" />);
    expect(read(box)).toEqual({ seen: "⌘K", said: "Command, K" });
    onMac();
    render(<ShortcutKeys system="other" data-testid="keys" keys="mod+k" />);
    expect(read(screen.getByTestId("keys"))).toEqual({ seen: "CtrlK", said: "Control, K" });
  });
});
