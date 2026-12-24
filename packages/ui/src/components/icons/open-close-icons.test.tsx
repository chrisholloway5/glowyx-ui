import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BookToggleIcon,
  BoxToggleIcon,
  FolderToggleIcon,
  LinkToggleIcon,
  LockToggleIcon,
  MailToggleIcon,
  PhoneToggleIcon,
  PlugToggleIcon,
} from "./open-close-icons.js";

const icons = [
  ["lock", LockToggleIcon],
  ["folder", FolderToggleIcon],
  ["mail", MailToggleIcon],
  ["box", BoxToggleIcon],
  ["book", BookToggleIcon],
  ["link", LinkToggleIcon],
  ["plug", PlugToggleIcon],
  ["phone", PhoneToggleIcon],
] as const;

const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`);

// The movements themselves: e2e/items/open-close-icons.spec.ts.
describe.each(icons)("the %s", (name, Icon) => {
  it("is drawn in either state by the server, and follows its button without `on`", () => {
    expect(renderToString(<Icon on />)).toContain("[--glowyx-icon-on:1]");
    expect(renderToString(<Icon on={false} />)).toContain("[--glowyx-icon-on:0]");
    expect(renderToString(<Icon />)).toContain("aria-expanded");
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<Icon ref={ref} id="mine" className="text-primary" />);
    expect(ref.current).toBe(slot(`${name}-toggle-icon`));
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("text-primary");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<Icon label="Open" />);
    expect(slot(`${name}-toggle-icon`)).toHaveAccessibleName("Open");
  });

  it("turns round in right-to-left text only where the thing has a front and a back", () => {
    render(<Icon />);
    expect(slot(`${name}-toggle-icon`)?.classList.contains("rtl:-scale-x-100")).toBe(
      ["folder", "book", "plug"].includes(name),
    );
  });
});

describe("LinkToggleIcon", () => {
  it("leaves nothing of the bar in links that are apart", () => {
    render(<LinkToggleIcon on={false} />);
    const bars = document.querySelectorAll("[data-slot=link-toggle-icon-bar]");
    expect(bars).toHaveLength(2);
    for (const bar of bars) expect(bar).toHaveClass("opacity-(--glowyx-icon-on)");
  });
});

describe("what is asked for besides", () => {
  it("draws a keyhole", () => {
    const { rerender } = render(<LockToggleIcon />);
    expect(slot("lock-toggle-icon-keyhole")).toBeNull();
    rerender(<LockToggleIcon keyhole />);
    expect(slot("lock-toggle-icon-keyhole")).toBeInTheDocument();
  });

  it.each([
    ["folder", FolderToggleIcon],
    ["mail", MailToggleIcon],
  ] as const)("puts a sheet into the open %s only", (name, Icon) => {
    const { rerender } = render(<Icon />);
    expect(slot(`${name}-toggle-icon-sheet`)).toBeNull();
    rerender(<Icon filled />);
    expect(slot(`${name}-toggle-icon-sheet`)).toHaveClass("opacity-(--glowyx-icon-on)");
  });
});
