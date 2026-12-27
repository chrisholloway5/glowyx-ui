import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate } from "../../../test/observers.js";
import { DirectionProvider } from "../../lib/direction-provider.js";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  type NavigationMenuProps,
  NavigationMenuTrigger,
} from "./navigation-menu.js";

afterEach(() => {
  vi.useRealTimers();
});

/** jsdom can't go to another page. */
const stay = (event: { preventDefault: () => void }) => event.preventDefault();

function Example({ more, ...props }: Partial<NavigationMenuProps> & { more?: ReactNode }) {
  return (
    <NavigationMenu label="Main" {...props}>
      <NavigationMenuList onClick={stay}>
        <NavigationMenuItem value="products">
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink href="/products" match="exact" title="Overview" />
            <NavigationMenuPanelLink
              href="/products/reports"
              icon={<svg />}
              title="Reports"
              description="Numbers for the whole team."
            />
            <p>
              <a href="/everything">Everything</a>
            </p>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="learn">
          <NavigationMenuTrigger>Learn</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink href="/guides" title="Guides" />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/prices">Prices</NavigationMenuLink>
        </NavigationMenuItem>
        {more}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

const trigger = (name = "Products") => screen.getByRole("button", { name });
const link = (name: string) => screen.queryByRole("link", { name });
const isOpen = (name = "Products") => trigger(name).getAttribute("aria-expanded") === "true";
/** Lets some time go by, with fake timers. */
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** jsdom lays nothing out, but gives back a width that is set: 50px for each word. */
const Widths = ({ row }: { row: number }) => (
  <style>{`[data-slot=navigation-menu-list]{width:${row}px;column-gap:0}[data-slot=navigation-menu-item]{width:50px;box-sizing:border-box}`}</style>
);

describe("NavigationMenu", () => {
  it("is a named landmark with a list of buttons and links, and no menu", async () => {
    render(<Example />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(link("Prices")).toHaveAttribute("href", "/prices");
    expect(screen.queryByRole("menu")).toBeNull();
    await userEvent.click(trigger());
    // The panel is no landmark of its own.
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(link("Reports")).toHaveAccessibleDescription("Numbers for the whole team.");
  });

  it("opens with Enter, Space and Down, and goes into the panel with Down", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(trigger()).toHaveFocus();
    for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
      await user.keyboard(key);
      expect(isOpen(), key).toBe(true);
      expect(trigger()).toHaveFocus();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(link("Overview")).toBeNull());
    }
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(link("Overview")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(link("Reports")).toHaveFocus();
  });

  it("leaves Down with a modifier to the browser", () => {
    render(<Example defaultValue="products" />);
    const isLeft = fireEvent.keyDown(trigger(), { key: "ArrowDown", altKey: true });
    expect(isLeft).toBe(true);
    expect(link("Overview")).not.toHaveFocus();
  });

  it("goes along the bar with the arrow keys, turned from right to left", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Example />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(trigger("Learn")).toHaveFocus();
    unmount();
    render(
      <DirectionProvider direction="rtl">
        <Example />
      </DirectionProvider>,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(trigger()).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(trigger("Learn")).toHaveFocus();
  });

  it("closes with Escape, and the focus goes back to the trigger", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}");
    expect(link("Overview")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(isOpen()).toBe(false);
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("opens with a tap once and stays open, and closes with the next", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.pointer({ keys: "[TouchA]", target: trigger() });
    expect(isOpen()).toBe(true);
    await user.pointer({ keys: "[TouchA]", target: trigger() });
    expect(isOpen()).toBe(false);
    await user.pointer({ keys: "[TouchA]", target: trigger("Learn") });
    await user.pointer({ keys: "[TouchA]", target: trigger() });
    expect(isOpen()).toBe(true);
    expect(isOpen("Learn")).toBe(false);
  });

  it("opens for a mouse that rests on the trigger, and closes after it has left", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Example />);
    await user.hover(trigger());
    expect(isOpen()).toBe(false);
    await pass(100);
    expect(isOpen()).toBe(true);
    await user.unhover(trigger());
    fireEvent.mouseMove(document.body, { clientX: 900, clientY: 900 });
    await pass(300);
    expect(isOpen()).toBe(false);
  });

  it("keeps a panel that hovering has opened once its trigger is pressed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    // At once, and long after it has opened.
    for (const wait of [100, 900]) {
      await user.hover(trigger());
      await pass(wait);
      await user.click(trigger());
      expect(isOpen(), `${wait}ms`).toBe(true);
      await user.unhover(trigger());
      fireEvent.mouseMove(document.body, { clientX: 900, clientY: 900 });
      await pass(500);
      expect(isOpen(), `${wait}ms`).toBe(true);
      // The next press closes it.
      await user.click(trigger());
      expect(isOpen(), `${wait}ms`).toBe(false);
      await user.unhover(trigger());
      await pass(500);
    }
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      "products",
      null,
      "products",
      null,
    ]);
  });

  it("doesn't open for a pen that hovers, nor for a mouse with openOn click", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { rerender } = render(<Example />);
    fireEvent.pointerEnter(trigger(), { pointerType: "pen" });
    fireEvent.mouseEnter(trigger());
    fireEvent.mouseMove(trigger());
    await pass(500);
    expect(isOpen()).toBe(false);

    rerender(<Example openOn="click" />);
    await user.hover(trigger("Learn"));
    await pass(500);
    expect(isOpen("Learn")).toBe(false);
    await user.click(trigger("Learn"));
    // Nor does it give way to another one that the mouse goes over.
    await user.hover(trigger());
    await pass(500);
    expect(isOpen("Learn")).toBe(true);
    expect(isOpen()).toBe(false);
  });

  it("closes when a link is followed, whatever kind it is, but not for a new tab", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    for (const name of ["Reports", "Everything", "Prices"]) {
      await user.click(trigger());
      expect(isOpen()).toBe(true);
      await user.keyboard("{Control>}");
      await user.click(link(name) as HTMLElement);
      await user.keyboard("{/Control}");
      expect(isOpen(), name).toBe(true);
      await user.click(link(name) as HTMLElement);
      expect(isOpen(), name).toBe(false);
      expect(onValueChange.mock.lastCall?.[0]).toBeNull();
      expect(onValueChange.mock.lastCall?.[1].reason).toBe("link-press");
    }
  });

  it("hands the focus on to the place on this page that a link leads to", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example
          more={
            <NavigationMenuItem value="page">
              <NavigationMenuTrigger>Page</NavigationMenuTrigger>
              <NavigationMenuContent>
                <NavigationMenuPanelLink href="#caf%C3%A9" title="Café" />
              </NavigationMenuContent>
            </NavigationMenuItem>
          }
        />
        <section id="café" aria-label="Café" />
      </>,
    );
    await user.click(trigger("Page"));
    await user.click(link("Café") as HTMLElement);
    await waitFor(() => expect(screen.getByRole("region", { name: "Café" })).toHaveFocus());
    await waitFor(() => expect(link("Café")).toBeNull());
    expect(screen.getByRole("region", { name: "Café" })).toHaveFocus();
  });

  it("can be held by the app, which may refuse a change", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example value="learn" />);
    expect(isOpen("Learn")).toBe(true);
    await user.click(trigger());
    expect(isOpen("Learn")).toBe(true);
    // A value that no item has would open an empty panel.
    rerender(<Example value="gone" />);
    expect(isOpen("Learn")).toBe(false);
    await waitFor(() => expect(link("Guides")).toBeNull());
    rerender(<Example value={null} onValueChange={(_, details) => details.cancel()} />);
    await user.click(trigger());
    expect(isOpen()).toBe(false);
  });

  it("has the links of closed panels in the server's HTML, hidden", () => {
    const html = renderToString(<Example path="/products/reports" />);
    expect(html).toContain('href="/products/reports"');
    render(<Example />);
    expect(link("Reports")).toBeNull();
    // One copy only, wherever it is by now.
    expect(document.querySelectorAll('a[href="/products/reports"]')).toHaveLength(1);
    expect(document.querySelector('a[href="/products/reports"]')?.closest("[hidden]")).toBeTruthy();
  });

  it("marks the current page and the trigger that holds it, on the server too", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Example path="/products/reports/3" />);
    const marked = () =>
      [...page.querySelectorAll("[aria-current],[data-slot=navigation-menu-trigger][data-active]")]
        .map((element) => element.getAttribute("href") ?? element.textContent)
        .sort();
    expect(marked()).toEqual(["/products/reports", "Products"]);

    const { rerender, baseElement } = render(<Example path="/products/reports/3" />);
    page.replaceChildren(...[...baseElement.children].map((child) => child.cloneNode(true)));
    expect(marked()).toEqual(["/products/reports", "Products"]);
    expect(trigger("Learn")).not.toHaveAttribute("data-active");
    expect(trigger()).not.toHaveAttribute("aria-current");

    rerender(<Example path="/prices" />);
    expect(link("Prices")).toHaveAttribute("aria-current", "page");
    expect(trigger()).not.toHaveAttribute("data-active");
    // The overview is only current on itself.
    rerender(<Example path="/products/other" />);
    expect(document.querySelector("[aria-current]")).toBeNull();
  });

  it("lets the line glide from the last current word to the next, a trigger or a link", () => {
    const animations = recordAnimate();
    const { rerender } = render(<Example path="/prices" />);
    expect(animations).toHaveLength(0);
    rerender(<Example path="/guides" />);
    expect(animations).toHaveLength(1);
    rerender(<Example path="/prices" />);
    expect(animations).toHaveLength(2);
  });

  it("puts links that follow each other in a list, and leaves the rest as it is", async () => {
    render(<Example defaultValue="products" />);
    const list = (link("Overview") as HTMLElement).closest("ul") as HTMLElement;
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(list).not.toContainElement(link("Everything"));
  });

  it("puts what has no room under More, a panel as a heading with its links", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <Widths row={50} />
        <Example path="/products/reports" onValueChange={onValueChange} />
      </>,
    );
    const nav = screen.getByRole("navigation");
    expect(within(nav).getAllByRole("button")).toEqual([trigger("More")]);
    // More stands for the current page, as Products is in it.
    expect(trigger("More")).toHaveAttribute("data-active");
    await user.click(trigger("More"));
    expect(onValueChange.mock.lastCall?.[0]).toBe("more");
    const products = screen.getByRole("list", { name: "Products" });
    expect(within(products).getAllByRole("link")).toHaveLength(2);
    expect(link("Reports")).toHaveAttribute("aria-current", "page");
    // Names only: there are many of them.
    expect(link("Reports")).not.toHaveAccessibleDescription();
    expect(link("Prices")).toHaveAttribute("href", "/prices");
    expect(document.querySelectorAll('a[href="/guides"]')).toHaveLength(1);
  });

  it("opens More for an item without room, and nothing for one that has come back", async () => {
    const { rerender } = render(
      <>
        <Widths row={100} />
        <Example value="learn" moreLabel="Rest" />
      </>,
    );
    expect(isOpen("Rest")).toBe(true);
    expect(link("Guides")).not.toBeNull();
    rerender(
      <>
        <Widths row={100} />
        <Example value="more" moreLabel="Rest" />
      </>,
    );
    expect(isOpen("Rest")).toBe(true);
  });

  it("can't be opened when it is out of use", async () => {
    const user = userEvent.setup();
    render(
      <Example
        more={
          <NavigationMenuItem value="soon">
            <NavigationMenuTrigger disabled>Soon</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuPanelLink href="/soon" title="Soon there" />
            </NavigationMenuContent>
          </NavigationMenuItem>
        }
      />,
    );
    await user.click(trigger("Soon"));
    await user.keyboard("{ArrowDown}");
    expect(isOpen("Soon")).toBe(false);
  });

  it("passes on handlers, merges className last, forwards refs and marks every part", async () => {
    const user = userEvent.setup();
    const refs = {
      nav: createRef<HTMLElement>(),
      list: createRef<HTMLUListElement>(),
      item: createRef<HTMLLIElement>(),
      trigger: createRef<HTMLButtonElement>(),
      content: createRef<HTMLDivElement>(),
      link: createRef<HTMLAnchorElement>(),
      panelLink: createRef<HTMLAnchorElement>(),
    };
    const onClick = vi.fn(stay);
    render(
      <NavigationMenu ref={refs.nav} label="Main" className="max-w-80" size="lg">
        <NavigationMenuList ref={refs.list} className="gap-4" onClick={onClick}>
          <NavigationMenuItem ref={refs.item} className="shrink">
            <NavigationMenuTrigger ref={refs.trigger} className="px-6" onClick={onClick}>
              Products
            </NavigationMenuTrigger>
            <NavigationMenuContent ref={refs.content} className="w-96" columns={2}>
              <NavigationMenuPanelLink
                ref={refs.panelLink}
                className="p-6"
                href="/a"
                title="A"
                onClick={onClick}
              />
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink ref={refs.link} className="px-6" href="/b">
              B
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    await user.click(trigger());
    await user.click(link("A") as HTMLElement);
    // Twice each: on the part itself and on the row around it, though the panel isn't in the row.
    expect(onClick).toHaveBeenCalledTimes(4);
    const looks: Record<keyof typeof refs, [slot: string, has: string, hasNot: string]> = {
      nav: ["navigation-menu", "max-w-80", "max-w-full"],
      list: ["navigation-menu-list", "gap-4", "gap-1"],
      item: ["navigation-menu-item", "shrink", "shrink-0"],
      trigger: ["navigation-menu-trigger", "px-6", "px-3.5"],
      content: ["navigation-menu-content", "w-96", "w-136"],
      link: ["navigation-menu-link", "px-6", "px-3.5"],
      panelLink: ["navigation-menu-panel-link", "p-6", "p-2.5"],
    };
    for (const [part, [slot, has, hasNot]] of Object.entries(looks)) {
      const element = refs[part as keyof typeof refs].current;
      expect(element).toHaveAttribute("data-slot", slot);
      expect(element).toHaveClass(has);
      expect(element).not.toHaveClass(hasNot);
    }
    expect(refs.nav.current).toHaveAttribute("data-size", "lg");
  });

  it("tells a part that stands alone where it belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<NavigationMenuLink href="/">Alone</NavigationMenuLink>)).toThrow(
      "NavigationMenuLink goes inside a <NavigationMenu>.",
    );
    vi.restoreAllMocks();
  });

  it("has no axe violations, closed, open and with More", async () => {
    const { rerender } = render(<Example path="/products" />);
    await expectNoA11yViolations(document.body);
    rerender(<Example path="/products" value="products" />);
    await expectNoA11yViolations(document.body);
    rerender(
      <>
        <Widths row={100} />
        <Example value="more" />
      </>,
    );
    expect(isOpen("More")).toBe(true);
    await expectNoA11yViolations(document.body);
  });
});
