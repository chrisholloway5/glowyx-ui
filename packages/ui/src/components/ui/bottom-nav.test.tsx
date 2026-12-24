import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { BottomNav, BottomNavAction, BottomNavItem, type BottomNavProps } from "./bottom-nav.js";

const icon = <svg />;

const pages = (props: Partial<BottomNavProps> = {}) => (
  <BottomNav {...props}>
    <BottomNavItem href="/" label="Home" icon={icon} />
    <BottomNavItem href="/inbox" label="Inbox" icon={icon} badge={4} />
    <BottomNavItem href="/you" label="You" icon={icon} currentIcon={<svg data-testid="filled" />} />
  </BottomNav>
);
const places = (props: Partial<BottomNavProps> = {}) => (
  <BottomNav {...props}>
    <BottomNavItem value="home" label="Home" icon={icon} />
    <BottomNavItem value="map" label="Map" icon={icon} />
  </BottomNav>
);

const nav = () => screen.getByRole("navigation");
const link = (name: string | RegExp) => screen.getByRole("link", { name });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const scrollTo = vi.fn();

beforeEach(() => {
  // jsdom scrolls nothing. The links would leave the page, which it can't either.
  document.documentElement.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  document.addEventListener("click", stay);
});
afterEach(() => {
  scrollTo.mockReset();
  document.removeEventListener("click", stay);
});
const stay = (event: Event) => event.preventDefault();

describe("BottomNav", () => {
  it("is a named landmark with a list of links, and has no role of a tab", async () => {
    const { container } = render(pages({ path: "/inbox/12" }));
    expect(screen.getByRole("navigation", { name: "Main" })).toBe(nav());
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(container.querySelector("[role^=tab]")).toBeNull();
    expect(screen.getAllByRole("link", { current: "page" })).toEqual([link(/^Inbox/)]);
    await expectNoA11yViolations(container);
  });

  it("marks one link in a server's HTML", () => {
    const html = renderToString(pages({ path: "/inbox" }));
    expect(html.match(/ aria-current=/g)).toHaveLength(1);
  });

  it("makes the badge a part of the name", () => {
    render(
      <BottomNav>
        <BottomNavItem href="/a" label="Inbox" icon={icon} badge={120} />
        <BottomNavItem href="/b" label="Alerts" icon={icon} badge />
        <BottomNavItem href="/c" label="Tasks" icon={icon} badge={2} badgeLabel="2 due today" />
        <BottomNavItem href="/d" label="Notes" icon={icon} badge={0} />
      </BottomNav>,
    );
    expect(link(/^Inbox\s?, 120 new$/)).toHaveTextContent("99+");
    expect(link(/^Alerts\s?, new$/)).toBeInTheDocument();
    expect(link(/^Tasks\s?, 2 due today$/)).toBeInTheDocument();
    expect(link("Notes")).toHaveTextContent(/^Notes$/);
  });

  it("keeps the names of items that don't show them", () => {
    const { rerender } = render(pages({ path: "/you", showLabels: "current" }));
    expect(screen.getByText("Home")).toHaveClass("sr-only");
    expect(screen.getByText("You")).not.toHaveClass("sr-only");
    rerender(pages({ path: "/you", showLabels: "none" }));
    expect(link("You")).toBeInTheDocument();
    expect(screen.getByText("You")).toHaveClass("sr-only");
  });

  it("shows the other icon on the current item alone", () => {
    const { rerender } = render(pages({ path: "/" }));
    expect(screen.queryByTestId("filled")).toBeNull();
    rerender(pages({ path: "/you" }));
    expect(screen.getByTestId("filled")).toBeInTheDocument();
  });

  it("holds the value itself, with buttons for items without an address", async () => {
    const onValueChange = vi.fn();
    render(places({ defaultValue: "home", onValueChange }));
    expect(button("Home")).toHaveAttribute("aria-current", "true");
    await userEvent.click(button("Map"));
    expect(onValueChange.mock.calls).toEqual([["map"]]);
    expect(button("Map")).toHaveAttribute("aria-current", "true");
    expect(button("Home")).not.toHaveAttribute("aria-current");
  });

  it("leaves a value that the caller holds to the caller", async () => {
    const onValueChange = vi.fn();
    render(places({ value: "home", onValueChange }));
    await userEvent.click(button("Map"));
    expect(onValueChange).toHaveBeenCalledWith("map");
    expect(button("Home")).toHaveAttribute("aria-current", "true");
  });

  it("goes to the start when the current item is pressed again, unless that is prevented", async () => {
    const onReselect = vi.fn();
    const onValueChange = vi.fn();
    const { rerender } = render(places({ defaultValue: "home", onReselect, onValueChange }));
    await userEvent.click(button("Home"));
    expect(onReselect).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });

    scrollTo.mockClear();
    rerender(places({ defaultValue: "home", onReselect: (event) => event.preventDefault() }));
    await userEvent.click(button("Home"));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("follows the link from a page under it, and with a key that opens a new tab", () => {
    const onReselect = vi.fn();
    const { rerender } = render(pages({ path: "/inbox/12", onReselect }));
    fireEvent.click(link(/^Inbox/));
    expect(onReselect).not.toHaveBeenCalled();
    rerender(pages({ path: "/inbox", onReselect }));
    fireEvent.click(link(/^Inbox/), { ctrlKey: true });
    expect(onReselect).not.toHaveBeenCalled();
    fireEvent.click(link(/^Inbox/));
    expect(onReselect).toHaveBeenCalledTimes(1);
  });

  it("isn't there while somebody types and the keyboard takes a part of the height", () => {
    const tall = window.innerHeight;
    render(
      <>
        <input aria-label="Name" />
        {pages()}
      </>,
    );
    const resize = (height: number) =>
      act(() => {
        window.innerHeight = height;
        window.dispatchEvent(new Event("resize"));
      });
    resize(tall / 2);
    expect(nav()).not.toHaveAttribute("data-away");
    act(() => screen.getByRole("textbox").focus());
    expect(nav()).toHaveAttribute("data-away");
    expect(nav()).toHaveClass("invisible");
    resize(tall);
    expect(nav()).not.toHaveAttribute("data-away");
  });

  it("tells the page its room, unless it stands still where it is", () => {
    const inset = () => document.documentElement.style.getPropertyValue("--glowyx-inset-bottom");
    const { rerender } = render(pages());
    expect(inset()).toBe("0px");
    rerender(pages({ position: "static" }));
    expect(inset()).toBe("");
  });

  it("takes a ref, a class and a router's link", () => {
    const [bar, item] = [createRef<HTMLElement>(), createRef<HTMLElement>()];
    render(
      <BottomNav ref={bar} className="mine" hideFrom="lg">
        <BottomNavItem
          ref={item}
          href="/a"
          label="A"
          icon={icon}
          render={<a href="/a" data-router="" />}
        />
      </BottomNav>,
    );
    expect(bar.current).toBe(nav());
    expect(nav()).toHaveClass("mine", "lg:hidden");
    expect(item.current).toBe(link("A"));
    expect(link("A")).toHaveAttribute("data-router");
  });

  it("has a button in the middle with a name", async () => {
    const write = vi.fn();
    const { container } = render(
      <BottomNav>
        <BottomNavItem href="/a" label="A" icon={icon} />
        <BottomNavAction label="New entry" onClick={write} />
        <BottomNavItem href="/b" label="B" icon={icon} />
      </BottomNav>,
    );
    await userEvent.click(button("New entry"));
    expect(write).toHaveBeenCalledTimes(1);
    expect(button("New entry")).toHaveAttribute("type", "button");
    await expectNoA11yViolations(container);
  });

  it("warns once of more than five", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const six = (
      <BottomNav>
        {["a", "b", "c", "d", "e", "f"].map((name) => (
          <BottomNavItem key={name} href={`/${name}`} label={name} icon={icon} />
        ))}
      </BottomNav>
    );
    render(six);
    render(six);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("6 items");
    warn.mockRestore();
  });
});
