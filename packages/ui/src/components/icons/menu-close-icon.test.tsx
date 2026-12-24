import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "../ui/drawer.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../ui/menu.js";
import { MenuCloseIcon } from "./menu-close-icon.js";

const icon = () => document.querySelector("[data-slot=menu-close-icon]") as SVGSVGElement;
const lines = () => icon().querySelectorAll("[data-slot=menu-close-icon-line]");

describe("MenuCloseIcon", () => {
  it("is drawn open by the server when it is on", () => {
    const html = renderToString(<MenuCloseIcon on />);
    expect(html).toContain('data-on=""');
    expect(html).toContain("[--glowyx-icon-on:1]");
  });

  // What the icon follows. That it does is proved in a browser: e2e/items/menu-close-icon.spec.ts.
  it.each([
    [
      "Drawer",
      <Drawer key="drawer">
        <DrawerTrigger aria-label="Pages">
          <MenuCloseIcon />
        </DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Pages</DrawerTitle>
        </DrawerContent>
      </Drawer>,
    ],
    [
      "Menu",
      <Menu key="menu">
        <MenuTrigger aria-label="Pages">
          <MenuCloseIcon />
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Orders</MenuItem>
        </MenuContent>
      </Menu>,
    ],
  ])("finds aria-expanded on the trigger of a %s", async (_, piece) => {
    render(piece);
    const trigger = screen.getByRole("button", { name: "Pages" });
    expect(trigger).toContainElement(icon());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    // A Menu opens a moment after the press.
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
  });

  it("has as many lines as asked, and a shaft for an arrow made of two", () => {
    const { rerender } = render(<MenuCloseIcon />);
    expect(lines()).toHaveLength(3);
    rerender(<MenuCloseIcon lines={2} />);
    expect(lines()).toHaveLength(2);
    rerender(<MenuCloseIcon lines={2} to="arrow" />);
    expect(lines()).toHaveLength(3);
  });

  it("turns round from right to left where it has a side", () => {
    const { rerender } = render(<MenuCloseIcon />);
    expect(icon()).not.toHaveClass("rtl:-scale-x-100");
    rerender(<MenuCloseIcon to="arrow" />);
    expect(icon()).toHaveClass("rtl:-scale-x-100");
    rerender(<MenuCloseIcon align="start" />);
    expect(icon()).toHaveClass("rtl:-scale-x-100");
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<MenuCloseIcon ref={ref} id="menu" className="text-primary" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "menu");
    expect(icon()).toHaveClass("text-primary");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<MenuCloseIcon label="Closed" />);
    expect(screen.getByRole("img", { name: "Closed" })).toBe(icon());
  });
});
