import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { Input } from "./input.js";
import {
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  type NavbarProps,
} from "./navbar.js";

const site = (props: Partial<NavbarProps> = {}) => (
  <Navbar {...props}>
    <NavbarBrand>Harbour Books</NavbarBrand>
    <NavbarContent label="Main" align="center">
      <NavbarLink href="/shop">Shop</NavbarLink>
      <NavbarLink href="/shop/used">Second hand</NavbarLink>
      <NavbarLink href="/events">Events</NavbarLink>
    </NavbarContent>
    <NavbarActions>
      <NavbarLink href="/sign-in">Sign in</NavbarLink>
      <button type="button">Basket</button>
    </NavbarActions>
  </Navbar>
);
const bar = () => screen.getByRole("banner");
const current = () => screen.queryAllByRole("link", { current: "page" });
const link = (name: string) => screen.getByRole("link", { name });

/** jsdom lays nothing out: a page of 3,000 px in a window of 600. */
async function scrollTo(y: number) {
  const page = document.documentElement;
  Object.defineProperties(page, {
    scrollHeight: { value: 3000, configurable: true },
    clientHeight: { value: 600, configurable: true },
    scrollTop: { value: y, configurable: true, writable: true },
  });
  await act(async () => {
    document.dispatchEvent(new Event("scroll"));
    await new Promise((done) => requestAnimationFrame(() => done(undefined)));
  });
}
afterEach(() => {
  const page = document.documentElement as Partial<HTMLElement>;
  for (const each of ["scrollHeight", "clientHeight", "scrollTop"] as const) delete page[each];
  document.documentElement.removeAttribute("style");
});

describe("Navbar", () => {
  it("is the page's banner, with a named navigation that holds a list of links", async () => {
    const { container } = render(site());
    expect(bar()).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    // A link among the actions stands alone.
    expect(link("Sign in").closest("li")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("marks one link, the longest that fits, and in a server's HTML too", () => {
    const { rerender } = render(site({ path: "/shop/used/maps" }));
    expect(current()).toEqual([link("Second hand")]);
    rerender(site({ path: "/sign-in" }));
    expect(current()).toEqual([link("Sign in")]);
    rerender(site({ path: "/" }));
    expect(current()).toEqual([]);
    const html = renderToString(site({ path: "/shop/used" }));
    expect(html.match(/ aria-current=/g)).toHaveLength(1);
  });

  it("lets a link say itself that it is the current one", () => {
    render(
      <Navbar path="/a">
        <NavbarContent label="Main">
          <NavbarLink href="/a">A</NavbarLink>
          <NavbarLink href="/b" current>
            B
          </NavbarLink>
        </NavbarContent>
      </Navbar>,
    );
    expect(current()).toEqual([link("B")]);
  });

  it("slides the line from the last current link to the next, but not at first or with reduced motion", () => {
    const animations = recordAnimate();
    const { rerender } = render(site({ path: "/shop" }));
    expect(animations).toHaveLength(0);
    rerender(site({ path: "/events" }));
    expect(animations).toHaveLength(1);
    expect(link("Events")).toContainElement(animations[0]?.target as HTMLElement);
    setReducedMotion(true);
    rerender(site({ path: "/shop" }));
    expect(animations).toHaveLength(1);
  });

  it("says where the brand leads, and names a logo without words", () => {
    render(
      <Navbar>
        <NavbarBrand>Nordlys</NavbarBrand>
        <NavbarBrand href="/start" name="Harbour Books">
          <svg aria-hidden="true" />
        </NavbarBrand>
        <NavbarBrand homeLabel={null}>Plain</NavbarBrand>
      </Navbar>,
    );
    expect(screen.getByRole("link", { name: /^Nordlys\s?, Home$/ })).toHaveAttribute("href", "/");
    expect(link("Harbour Books, Home")).toHaveAttribute("href", "/start");
    expect(link("Plain")).toBeInTheDocument();
  });

  it("is a plain place for other things without a label", () => {
    const { container } = render(
      <Navbar>
        <NavbarContent>
          <Input aria-label="Search" />
        </NavbarContent>
      </Navbar>,
    );
    expect(container.querySelector("nav, ul")).toBeNull();
  });

  it("is see-through at the top alone, in the colours that its tone asks for", async () => {
    const { rerender } = render(site({ variant: "clear", tone: "light" }));
    expect(bar()).toHaveAttribute("data-clear");
    expect(bar()).toHaveClass("dark", "bg-transparent");
    await scrollTo(200);
    expect(bar()).not.toHaveAttribute("data-clear");
    expect(bar()).not.toHaveClass("dark");
    await scrollTo(0);
    rerender(site({ variant: "clear", tone: "dark" }));
    expect(bar()).toHaveClass("light");
    rerender(site({ variant: "clear" }));
    expect(bar()).not.toHaveClass("light");
    expect(bar()).not.toHaveClass("dark");
    // A tone is for what lies on a picture.
    rerender(site({ tone: "light" }));
    expect(bar()).not.toHaveClass("dark");
  });

  it("gets its line when the page has scrolled, unless it stands still", async () => {
    const { rerender } = render(site());
    expect(bar()).toHaveClass("border-transparent");
    await scrollTo(200);
    expect(bar()).toHaveClass("border-border");
    rerender(site({ position: "static" }));
    expect(bar()).toHaveClass("border-transparent");
    rerender(site({ position: "static", variant: "line" }));
    expect(bar()).toHaveClass("border-border");
  });

  it("leaves on the way down, and is back at the first turn", async () => {
    render(site({ hideOnScroll: true }));
    await scrollTo(300);
    expect(bar()).toHaveAttribute("data-away");
    // Its room stays in the scroll padding, or it would lie on what the browser jumps up to.
    expect(document.documentElement.style.scrollPaddingTop).not.toBe("");
    await scrollTo(280);
    expect(bar()).not.toHaveAttribute("data-away");
  });

  it("stays while it has the focus, and while something in it is open", async () => {
    render(site({ hideOnScroll: true }));
    act(() => link("Shop").focus());
    await scrollTo(300);
    expect(bar()).not.toHaveAttribute("data-away");
    act(() => link("Shop").blur());
    expect(bar()).toHaveAttribute("data-away");
    const basket = screen.getByRole("button", { name: "Basket" });
    await act(async () => basket.setAttribute("aria-expanded", "true"));
    expect(bar()).not.toHaveAttribute("data-away");
    await act(async () => basket.setAttribute("aria-expanded", "false"));
    expect(bar()).toHaveAttribute("data-away");
  });

  it("follows no scrolling without hideOnScroll, and none at all when static", async () => {
    const { rerender } = render(site());
    await scrollTo(300);
    expect(bar()).not.toHaveAttribute("data-away");
    rerender(site({ hideOnScroll: true, position: "static" }));
    await scrollTo(600);
    expect(bar()).not.toHaveAttribute("data-away");
  });

  it("gives its ref, takes a class and another element", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Navbar ref={ref} className="z-10" render={<div data-testid="bar" />}>
        <NavbarBrand>Nordlys</NavbarBrand>
      </Navbar>,
    );
    expect(ref.current).toBe(screen.getByTestId("bar"));
    expect(ref.current).toHaveClass("z-10");
    expect(ref.current).not.toHaveClass("z-40");
  });
});
