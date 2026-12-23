import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KeyboardTable } from "./props-table";

/** The text of each kbd in the first cell of a one-row keyboard table. */
function keysOf(keys: string): string[] {
  const html = renderToStaticMarkup(<KeyboardTable keys={[{ keys, action: "Does something." }]} />);
  return [...html.matchAll(/<kbd[^>]*>(.*?)<\/kbd>/g)].map((match) => match[1] ?? "");
}

describe("KeyboardTable", () => {
  it("gives each key of a phrase its own kbd", () => {
    expect(keysOf("Arrow Right and Arrow Left")).toEqual(["Arrow Right", "Arrow Left"]);
    expect(keysOf("Arrow Up and Arrow Down")).toEqual(["Arrow Up", "Arrow Down"]);
    expect(keysOf("Page Up, Page Down")).toEqual(["Page Up", "Page Down"]);
    expect(keysOf("Enter, Space or Arrow Down")).toEqual(["Enter", "Space", "Arrow Down"]);
    expect(keysOf("Shift + Arrow Up or Arrow Down")).toEqual(["Shift", "Arrow Up", "Arrow Down"]);
    expect(keysOf("Tab")).toEqual(["Tab"]);
  });

  it("keeps the joining words as plain text between the keys", () => {
    const html = renderToStaticMarkup(
      <KeyboardTable keys={[{ keys: "Page Up, Page Down", action: "Scrolls." }]} />,
    );
    expect(html.replace(/<[^>]*>/g, "|")).toContain("Page Up|, |Page Down");
  });
});
