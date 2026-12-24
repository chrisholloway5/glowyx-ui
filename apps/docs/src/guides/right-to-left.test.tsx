// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { copied } from "../content/copied";
import { readSnippet } from "../content/recipes";
import { items } from "../lists/items";
import { drawnGuide } from "../site/drawn-guide.test-util";

const defaultOf = (id: string, prop: string) => {
  const item = items.find((each) => each.id === id);
  if (!item || !("props" in item)) throw new Error(`no props of ${id}`);
  const rows = item.props.flatMap(({ rows }) => Object.entries(rows));
  return rows.find(([name]) => name === prop)?.[1];
};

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
