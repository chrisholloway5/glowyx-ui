import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DrawerClose } from "./drawer.js";
import {
  MobileNav,
  MobileNavContent,
  type MobileNavContentProps,
  MobileNavFooter,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  type MobileNavProps,
  MobileNavTrigger,
} from "./mobile-nav.js";

interface SiteProps extends MobileNavProps {
  from?: MobileNavContentProps["from"];
}
const Site = ({ from, ...props }: SiteProps) => (
  <>
    <header style={{ position: "relative" }}>
      <MobileNav {...props}>
        <MobileNavTrigger />
        <MobileNavContent from={from}>
          <MobileNavList>
            <MobileNavGroup label="Shop" href="/shop">
              <MobileNavGroup label="Lamps">
                <MobileNavLink href="/shop/lamps/table">Table lamps</MobileNavLink>
              </MobileNavGroup>
              <MobileNavLink href="/shop/sale">Sale</MobileNavLink>
            </MobileNavGroup>
            <MobileNavLink href="#prices">Prices</MobileNavLink>
            <MobileNavLink href="https://example.com" target="_blank">
              Forum
            </MobileNavLink>
            <MobileNavLink href="/plain" onClick={(event) => event.preventDefault()}>
              Handled
            </MobileNavLink>
          </MobileNavList>
          <MobileNavFooter>
            <button type="button">Sign in</button>
          </MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
    </header>
    <button type="button">Elsewhere</button>
    <h2 id="prices">Prices</h2>
  </>
);

const trigger = () => screen.getByRole("button", { name: "Menu", hidden: true });
const content = () => document.querySelector("[data-slot=mobile-nav-content]");
const user = userEvent.setup();

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

describe("MobileNav", () => {
  it.each(["side", "full"] as const)("opens a dialog with a title from %s", async (from) => {
    render(<Site from={from} />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger());
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", dialog.id);
    expect(within(dialog).getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    await expectNoA11yViolations(dialog);
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(content()).toBeNull());
    expect(trigger()).toHaveFocus();
  });

  it("is a disclosure from the top, that Escape, a press outside and Tab close", async () => {
    const onOpenChange = vi.fn();
    const { container } = render(<Site from="top" onOpenChange={onOpenChange} />);
    expect(trigger()).not.toHaveAttribute("aria-haspopup");
    await user.click(trigger());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger()).toHaveAttribute("aria-controls", content()?.id);
    await expectNoA11yViolations(container);

    act(() => screen.getByRole("link", { name: "Prices" }).focus());
    await user.keyboard("{Escape}");
    expect(trigger()).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );

    await user.click(trigger());
    await user.click(screen.getByRole("heading", { name: "Prices" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" }),
    );

    await user.click(trigger());
    act(() => screen.getByRole("button", { name: "Sign in" }).focus());
    await user.tab();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "focus-out" }),
    );
    // One change for each, not two.
    expect(onOpenChange).toHaveBeenCalledTimes(6);
  });

  it("has the branch of the current page open, and lets it be folded", async () => {
    render(<Site path="/shop/lamps/table" defaultOpen />);
    const link = await screen.findByRole("link", { name: "Table lamps" });
    expect(link).toHaveAttribute("aria-current", "page");
    const shop = screen.getByRole("button", { name: "Shop" });
    expect(shop).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Lamps" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/shop");
    await user.click(shop);
    expect(shop).toHaveAttribute("aria-expanded", "false");
    expect(shop).toHaveAttribute("aria-current", "true");
  });

  it("shows the level of the current page, and gives the focus back on the way up", async () => {
    render(<Site levels="drill" path="/shop/lamps/table" defaultOpen />);
    const back = await screen.findByRole("button", { name: "Back to Shop" });
    const panel = () => document.querySelector("[data-slot=nav-levels-panel]:not([inert])");
    expect(panel()).toContainElement(back);
    expect(panel()).toHaveTextContent("Table lamps");
    await user.click(back);
    expect(panel()).toHaveTextContent("Overview");
    expect(document.activeElement).toHaveTextContent("Lamps");
    expect(document.activeElement).toHaveAttribute("aria-current", "true");
    await user.click(screen.getByRole("button", { name: "Back to Main" }));
    expect(document.activeElement).toHaveTextContent("Shop");
  });

  it("closes for a link, before it jumps to a place on the page", async () => {
    const onOpenChange = vi.fn();
    render(<Site onOpenChange={onOpenChange} />);
    await user.click(trigger());
    await user.click(await screen.findByRole("link", { name: "Forum" }));
    await user.keyboard("{Control>}");
    await user.click(screen.getByRole("link", { name: "Prices" }));
    await user.keyboard("{/Control}");
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    // jsdom knows no other tab and goes there itself.
    history.replaceState(null, "", "/");

    let hashWhenClosing: string | undefined;
    onOpenChange.mockImplementation(() => {
      hashWhenClosing = location.hash;
    });
    await user.click(screen.getByRole("link", { name: "Prices" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "link-press" }),
    );
    expect(hashWhenClosing).toBe("");
    await waitFor(() => expect(location.hash).toBe("#prices"));
    expect(content()).toBeNull();

    await user.click(trigger());
    await user.click(await screen.findByRole("link", { name: "Handled" }));
    await waitFor(() => expect(content()).toBeNull());
  });

  it("jumps a second time to a place whose name is no code, and stays when there is none", async () => {
    const scrolled = vi.fn();
    vi.spyOn(window, "scrollTo").mockImplementation(scrolled);
    const jumped = vi.fn();
    render(
      <MobileNav>
        <MobileNavTrigger />
        <MobileNavContent>
          <MobileNavList>
            <MobileNavLink href="#50%">Half price</MobileNavLink>
            <MobileNavLink href="#gone">Gone</MobileNavLink>
          </MobileNavList>
        </MobileNavContent>
      </MobileNav>,
    );
    const place = document.createElement("div");
    place.id = "50%";
    place.scrollIntoView = jumped;
    document.body.append(place);
    for (const name of ["Half price", "Gone"]) {
      history.replaceState(null, "", name === "Gone" ? "#gone" : "#50%");
      await user.click(trigger());
      await user.click(await screen.findByRole("link", { name }));
      await waitFor(() => expect(content()).toBeNull());
      await act(() => new Promise((done) => setTimeout(done, 20)));
    }
    place.remove();
    expect(jumped).toHaveBeenCalledOnce();
    expect(scrolled).not.toHaveBeenCalled();
  });

  it("closes when its button is no longer shown", async () => {
    const onOpenChange = vi.fn();
    render(<Site defaultOpen onOpenChange={onOpenChange} />);
    // jsdom lays nothing out, so no element has a box there.
    const rects = vi.spyOn(trigger(), "getClientRects");
    rects.mockReturnValue([new DOMRect(0, 0, 40, 40)] as unknown as DOMRectList);
    act(() => void window.dispatchEvent(new Event("resize")));
    expect(onOpenChange).not.toHaveBeenCalled();
    rects.mockReturnValue([] as unknown as DOMRectList);
    act(() => void window.dispatchEvent(new Event("resize")));
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.objectContaining({ reason: "resize" }),
    );
  });

  it("closes for the browser's Back, and leaves no entry behind", async () => {
    const onOpenChange = vi.fn();
    render(
      <StrictMode>
        <Site backCloses onOpenChange={onOpenChange} />
      </StrictMode>,
    );
    const before = history.length;
    await user.click(trigger());
    await screen.findByRole("dialog");
    expect(history.length).toBe(before + 1);
    act(() => history.back());
    await waitFor(() => expect(content()).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "history" }),
    );

    await user.click(trigger());
    await screen.findByRole("dialog");
    expect(history.state).toMatchObject({ glowyxMobileNav: true });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(history.state).toBeNull());
    expect(location.pathname).toBe("/");
  });

  it("takes its entry out before a link sets off, and tells the link's owner once", async () => {
    const onClick = vi.fn();
    const pages: unknown[] = [];
    // Where a router's link would go to its page.
    const go = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      pages.push(history.state);
    };
    document.addEventListener("click", go);
    render(
      <MobileNav backCloses defaultOpen>
        <MobileNavTrigger />
        <MobileNavContent>
          <MobileNavList>
            <MobileNavLink href="/plans" onClick={onClick}>
              Plans
            </MobileNavLink>
          </MobileNavList>
        </MobileNavContent>
      </MobileNav>,
    );
    await user.click(await screen.findByRole("link", { name: "Plans" }));
    await waitFor(() => expect(content()).toBeNull());
    document.removeEventListener("click", go);
    expect(pages).toEqual([null]);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("takes a header of one's own, keeps its name, and begins where it is told", async () => {
    const first = createRef<HTMLElement>();
    const onOpenChange = vi.fn();
    render(
      <MobileNav onOpenChange={onOpenChange} path="/shop">
        <MobileNavTrigger />
        <MobileNavContent
          from="full"
          initialFocus={first}
          header={
            <>
              <DrawerClose>Shut</DrawerClose>
              <MobileNavLink href="#top" className="logo" icon="*">
                Logo
              </MobileNavLink>
            </>
          }
        >
          <MobileNavList>
            <MobileNavLink ref={first} href="/shop">
              Shop
            </MobileNavLink>
          </MobileNavList>
        </MobileNavContent>
      </MobileNav>,
    );
    await user.click(trigger());
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    await waitFor(() => expect(within(dialog).getByRole("link", { name: "Shop" })).toHaveFocus());
    expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
    expect(dialog.querySelector("[data-slot=mobile-nav-header]")).toBeNull();
    await expectNoA11yViolations(dialog);
    // Outside of a list it is a link with the looks it is given, in no list.
    const logo = within(dialog).getByRole("link", { name: "Logo" });
    expect(logo.closest("li")).toBeNull();
    expect(logo).toHaveClass("logo", { exact: true });
    await user.click(logo);
    await waitFor(() => expect(content()).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "link-press" }),
    );
    await user.click(trigger());
    await user.click(await screen.findByRole("button", { name: "Shut" }));
    await waitFor(() => expect(content()).toBeNull());
  });

  it("marks the current page outside of a list too, but not the pages above it", async () => {
    const nowhere = createRef<HTMLElement>();
    const at = (path: string) => (
      <MobileNav defaultOpen path={path}>
        <MobileNavTrigger />
        {/* Nothing has this ref: the focus then goes to the first thing in it. */}
        <MobileNavContent initialFocus={nowhere} header={null}>
          <MobileNavLink href="/">Logo</MobileNavLink>
          <MobileNavList>
            <MobileNavLink href="/shop">Shop</MobileNavLink>
          </MobileNavList>
          <MobileNavFooter>
            <MobileNavLink href="/contact">Contact</MobileNavLink>
            <MobileNavLink href="/help" match="prefix">
              Help
            </MobileNavLink>
            <MobileNavLink href="/visit" current={false}>
              Visit
            </MobileNavLink>
          </MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
    );
    const { rerender } = render(at("/contact"));
    const current = () =>
      screen
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page")
        .map((link) => link.textContent);
    await waitFor(() => expect(screen.getByRole("link", { name: "Logo" })).toHaveFocus());
    expect(current()).toEqual(["Contact"]);
    for (const [path, names] of [
      ["/", ["Logo"]],
      ["/contact/map", []],
      ["/help/returns", ["Help"]],
      ["/visit", []],
    ] as const) {
      rerender(at(path));
      expect(current(), path).toEqual(names);
    }
  });

  it("stays as its owner says", async () => {
    const onOpenChange = vi.fn();
    render(<Site open={false} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(content()).toBeNull();
  });

  it("renders its button on a server, and says where a part belongs", () => {
    expect(renderToString(<Site />)).toContain('aria-label="Menu"');
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<MobileNavTrigger />)).toThrow(/inside a <MobileNav>/);
  });
});

describe("MobileNav before its drawer is there", () => {
  const file = "./drawer.js";
  /** With modules of its own, as they keep the drawer once it is there. */
  const site = async (props: MobileNavProps = {}) => {
    const { MobileNav, MobileNavContent, MobileNavTrigger } = await import("./mobile-nav.js");
    return (
      <MobileNav {...props}>
        <MobileNavTrigger />
        <MobileNavContent>
          <a href="/orders">Orders</a>
        </MobileNavContent>
      </MobileNav>
    );
  };
  beforeEach(async () => {
    vi.resetModules();
    vi.doUnmock(file);
    // Read once, or a busy computer would do so within a test's wait.
    await import("./drawer.js");
  });

  it("opens with a press that came first, and can be closed again while it waits", async () => {
    let arrive = () => {};
    const line = new Promise<void>((done) => {
      arrive = done;
    });
    vi.resetModules();
    vi.doMock(file, async () => {
      await line;
      return vi.importActual(file);
    });
    const onOpenChange = vi.fn();
    render(await site({ onOpenChange }));
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(content()).toBeNull();
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger());
    arrive();
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(trigger()).toHaveAttribute("aria-controls", dialog.id);
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(content()).toBeNull());
    expect(trigger()).toHaveFocus();
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false, true, false]);
  });

  it("closes when the drawer didn't come, and tries again with the next press", async () => {
    const lost = vi.fn(() => {
      throw new Error("no network");
    });
    vi.resetModules();
    vi.doMock(file, lost);
    const onOpenChange = vi.fn();
    render(await site({ onOpenChange }));
    await waitFor(() => expect(lost).toHaveBeenCalled());
    // Nobody has asked for it yet, so nobody is told.
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(trigger());
    await waitFor(() => expect(trigger()).toHaveAttribute("aria-expanded", "false"));
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "load-error" }),
    );
    expect(trigger()).toHaveFocus();
    vi.doUnmock(file);
    await user.click(trigger());
    expect(await screen.findByRole("dialog", { name: "Menu" })).toBeInTheDocument();
  });

  it("isn't fetched for a button that the window's width hides, until it is pressed", async () => {
    const asked = vi.fn(() => vi.importActual<object>(file));
    vi.resetModules();
    vi.doMock(file, asked);
    const checkVisibility = vi.fn(() => false);
    Object.assign(HTMLElement.prototype, { checkVisibility });
    try {
      render(await site());
      await new Promise((done) => setTimeout(done, 50));
      expect(checkVisibility).toHaveBeenCalled();
      expect(asked).not.toHaveBeenCalled();
      await user.click(trigger());
      expect(await screen.findByRole("dialog", { name: "Menu" })).toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "checkVisibility");
    }
  });
});
