import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Dock, DockItem } from "./dock.js";

const icon = <svg aria-hidden="true" />;

testEffectContract({
  slug: "dock",
  render: (props) => (
    <Dock label="Main" {...props}>
      <DockItem label="Home" href="#home">
        {icon}
      </DockItem>
      <DockItem label="Search">{icon}</DockItem>
    </Dock>
  ),
});

// @ts-expect-error A bar of icons needs a name.
export const nameless = <Dock />;
// @ts-expect-error So does each icon.
export const unnamed = <DockItem href="#home" />;

describe("Dock's parts", () => {
  it("is a named landmark with a list of named links and buttons", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home" href="/" aria-current="page">
          {icon}
        </DockItem>
        <DockItem label="Search">{icon}</DockItem>
      </Dock>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(within(nav).getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
    expect(within(nav).getByRole("list")).toHaveAttribute("role", "list");
    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("aria-current", "page");
    expect(home).not.toHaveAttribute("aria-label");
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("type", "button");
  });

  it("reads an icon's own title to nobody", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home">
          <svg role="img">
            <title>House</title>
          </svg>
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Home");
  });

  it("is a group of tools when render says so", () => {
    render(
      <Dock
        label="Tools"
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
        render={<div role="group" />}
      >
        <DockItem label="Undo">{icon}</DockItem>
      </Dock>,
    );
    expect(screen.getByRole("group", { name: "Tools" }).tagName).toBe("DIV");
  });

  it("takes a router's link, without a type of ours", () => {
    render(
      <Dock label="Main">
        <DockItem label="Inbox" render={<a href="/inbox" />}>
          {icon}
        </DockItem>
      </Dock>,
    );
    const link = screen.getByRole("link", { name: "Inbox" });
    expect(link).toHaveAttribute("href", "/inbox");
    expect(link).not.toHaveAttribute("type");
  });

  it("turns a button off, and never a link", () => {
    const pressed = vi.fn();
    render(
      <Dock label="Main">
        <DockItem label="Undo" disabled onClick={pressed}>
          {icon}
        </DockItem>
        <DockItem label="Home" href="/" disabled>
          {icon}
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("button")).toBeDisabled();
    fireEvent.click(screen.getByRole("button"));
    expect(pressed).not.toHaveBeenCalled();
    expect(screen.getByRole("link")).not.toHaveAttribute("disabled");
  });

  it("gives an item's className, ref and handlers to the link itself", () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Dock label="Main">
        <DockItem ref={ref} label="Home" href="/" className="caller" onClick={onClick}>
          {icon}
        </DockItem>
      </Dock>,
    );
    expect(ref.current).toBe(screen.getByRole("link"));
    expect([...(ref.current?.classList ?? [])].at(-1)).toBe("caller");
    fireEvent.click(screen.getByRole("link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lights its lamps in the theme's cobalt, or in a colour of the caller's", () => {
    const bar = (color?: string) => (
      <Dock label="Main" color={color}>
        <DockItem label="Home">{icon}</DockItem>
      </Dock>
    );
    const { rerender } = render(bar());
    const colour = () =>
      screen.getByRole("navigation").style.getPropertyValue("--glowyx-dock-color");
    expect(colour()).toContain("--glow-1");
    rerender(bar("red"));
    expect(colour()).toBe("red");
  });

  it("draws the focus ring in the theme's ring colour at full strength", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home">{icon}</DockItem>
      </Dock>,
    );
    expect(document.querySelector("[data-dock-icon]")).toHaveClass(
      "group-focus-visible/dock-item:shadow-[0_0_0_calc(3px/var(--glowyx-dock-scale,1))_var(--ring,oklch(0.55_0.22_265))]",
      "group-focus-visible/dock-item:outline-hidden",
    );
  });
});
