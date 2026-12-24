// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { copied } from "../content/copied";
import { readSnippet } from "../content/recipes";
import { items } from "../lists/items";
import { drawnGuide } from "../site/drawn-guide.test-util";
import { DirectionPanel } from "./direction-panel";

const defaultOf = (id: string, prop: string) => {
  const item = items.find((each) => each.id === id);
  if (!item || !("props" in item)) throw new Error(`no props of ${id}`);
  const rows = item.props.flatMap(({ rows }) => Object.entries(rows));
  return rows.find(([name]) => name === prop)?.[1];
};

describe("The panel", () => {
  afterEach(cleanup);
  const press = async (name: string, key: string) => {
    const tab = screen.getByRole("tab", { name });
    // The list has to know where the focus is before the key comes.
    await act(async () => tab.focus());
    await act(async () => void fireEvent.keyDown(tab, { key }));
  };

  // What the guide says of the provider, and what its sentences ask the visitor to try.
  it("sends the left arrow the way it says", async () => {
    render(<DirectionPanel />);
    // The slider's value is a status of its own.
    const said = () => screen.getAllByRole("status").at(-1)?.textContent;
    expect(said()).toContain("goes left");
    await press("الأسبوع", "ArrowLeft");
    expect(document.activeElement?.textContent).toBe("الشهر");

    fireEvent.click(screen.getByRole("switch", { name: "DirectionProvider" }));
    expect(said()).toContain("goes right");
    await press("الأسبوع", "ArrowLeft");
    expect(document.activeElement?.textContent).toBe("اليوم");
  });

  it("lays the page out by dir alone", () => {
    render(<DirectionPanel />);
    const page = screen.getByRole("tablist").closest("[lang=ar]");
    expect(page?.getAttribute("dir")).toBe("rtl");
    fireEvent.click(screen.getByRole("switch", { name: 'dir="rtl"' }));
    expect(page?.getAttribute("dir")).toBe("ltr");
  });
});

describe("Right to left", () => {
  it("says where the provider comes from for those who copied", async () => {
    const { text } = await drawnGuide("right-to-left");
    const from = /from "([^"]+direction-provider)"/.exec(copied(readSnippet("rtl-layout.tsx")));
    expect(from).not.toBeNull();
    expect(text).toContain(from?.[1]);
  });

  it("is right about the sides that toasts and drawers start on, and their mirrors", () => {
    expect(defaultOf("toast", "position")).toMatchObject({ default: '"bottom-right"' });
    expect(defaultOf("toast", "position")?.type).toContain('"bottom-left"');
    expect(defaultOf("drawer", "side")).toMatchObject({ default: '"right"' });
    expect(defaultOf("drawer", "side")?.type).toContain('"left"');
  });
});
