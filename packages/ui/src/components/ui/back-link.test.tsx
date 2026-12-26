import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef, forwardRef, type MouseEvent } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { BackLink } from "./back-link.js";

const traverseTo = vi.fn((_key: string) => ({
  committed: Promise.resolve(),
  finished: Promise.resolve(),
}));

/** Lets the browser remember some pages of this site, the last of which is the one that people are on. */
function visit(...pages: (string | null)[]) {
  const entries = pages.map((page, index) => ({
    index,
    key: `key ${index}`,
    url: page === null ? null : new URL(page, location.origin).href,
  }));
  window.history.replaceState(null, "", pages.at(-1) as string);
  vi.stubGlobal("navigation", {
    entries: () => [...entries, { index: pages.length, key: "later", url: location.origin }],
    currentEntry: entries.at(-1),
    traverseTo,
  });
}

/** Clicks it, and says whether the browser would have followed the link. */
function press(init: MouseEventInit = {}): boolean {
  let follows = true;
  const end = (event: Event) => {
    follows = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", end, { once: true });
  fireEvent.click(screen.getByRole("link"), init);
  return follows;
}

const wentTo = () => traverseTo.mock.calls.map(([key]) => key);

const push = vi.fn();

/** As a router has it: it asks whether somebody has taken the click. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<"a">>(function RouterLink(
  { onClick, ...props },
  ref,
) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    push(props.href);
  };
  // biome-ignore lint: a link of a router has a handler of its own
  return <a ref={ref} {...props} onClick={follow} />;
});

beforeEach(() => {
  traverseTo.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("BackLink", () => {
  it("is a link in the server's HTML, with its words", () => {
    const html = renderToString(<BackLink href="/customers">Back to Customers</BackLink>);
    expect(html).toContain('href="/customers"');
    render(<BackLink href="/customers">Back to Customers</BackLink>);
    expect(screen.getByRole("link", { name: "Back to Customers" })).toBeInTheDocument();
  });

  it("goes back to the list that people came from, with its filters", () => {
    visit("/", "/customers/?country=pt&page=3", "/customers/7");
    render(<BackLink href="/customers" />);
    expect(press()).toBe(false);
    expect(wentTo()).toEqual(["key 1"]);
  });

  it("goes past the places and the tabs of its own page", () => {
    visit(
      "/customers?page=3",
      "/customers/7",
      "/customers/7?tab=orders",
      "/customers/7?tab=orders#8",
    );
    render(<BackLink href="/customers" />);
    expect(press()).toBe(false);
    expect(wentTo()).toEqual(["key 0"]);
  });

  it.each([
    ["people came from elsewhere", ["/customers?page=3", "/search?q=ada", "/customers/7"]],
    ["it is the first page here", ["/customers/7"]],
    ["the page before keeps its address to itself", ["/customers", null, "/customers/7"]],
  ])("is followed as a link when %s", (_, pages) => {
    visit(...pages);
    render(<BackLink href="/customers" />);
    expect(press()).toBe(true);
    expect(wentTo()).toEqual([]);
  });

  it("is followed as a link where the browser doesn't tell where people came from", () => {
    render(<BackLink href="/customers" />);
    expect(press()).toBe(true);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }])(
    "leaves a click with %o alone",
    (init) => {
      visit("/customers", "/customers/7");
      const onNavigate = vi.fn();
      render(<BackLink href="/customers" onNavigate={onNavigate} />);
      expect(press(init)).toBe(true);
      expect(wentTo()).toEqual([]);
      expect(onNavigate).not.toHaveBeenCalled();
    },
  );

  it("leaves a link for a new tab alone", () => {
    visit("/customers", "/customers/7");
    render(<BackLink href="/customers" target="_blank" />);
    expect(press()).toBe(true);
    expect(wentTo()).toEqual([]);
  });

  it("leads to whichever page people came from, with previous", () => {
    visit("/search?q=ada", "/help", "/help#phone");
    render(<BackLink href="/" to="previous" />);
    expect(press()).toBe(false);
    expect(wentTo()).toEqual(["key 0"]);
  });

  it("lets the app say which page it is", () => {
    visit("/?list=customers", "/?customer=7", "/?customer=7&edit");
    render(
      <BackLink href="/?list=customers" match={({ searchParams }) => searchParams.has("list")} />,
    );
    expect(press()).toBe(false);
    expect(wentTo()).toEqual(["key 0"]);
  });

  it("tells which way it goes, and can be stopped", () => {
    visit("/customers", "/customers/7");
    const onNavigate = vi.fn();
    const { rerender } = render(<BackLink href="/customers" onNavigate={onNavigate} />);
    press();
    expect(onNavigate).toHaveBeenLastCalledWith("history", expect.anything());
    rerender(<BackLink href="/orders" onNavigate={onNavigate} />);
    press();
    expect(onNavigate).toHaveBeenLastCalledWith("link", expect.anything());
    traverseTo.mockClear();
    rerender(<BackLink href="/customers" onNavigate={(_, event) => event.preventDefault()} />);
    expect(press()).toBe(false);
    rerender(<BackLink href="/customers" onClick={(event) => event.preventDefault()} />);
    expect(press()).toBe(false);
    expect(wentTo()).toEqual([]);
  });

  it("does nothing more when the app holds people back", async () => {
    visit("/customers", "/customers/7");
    const no = () => Promise.reject(new DOMException("Not saved", "AbortError"));
    traverseTo.mockReturnValueOnce({ committed: no(), finished: no() });
    render(<BackLink href="/customers" />);
    expect(press()).toBe(false);
    // A rejection that nobody has taken would fail this run.
    await new Promise((resolve) => setTimeout(resolve));
  });

  it("keeps a router's link from following too", () => {
    visit("/customers?page=3", "/customers/7");
    const { rerender } = render(
      <BackLink href="/customers" render={<RouterLink href="/customers" />} />,
    );
    press();
    expect(wentTo()).toEqual(["key 0"]);
    expect(push).not.toHaveBeenCalled();
    rerender(<BackLink href="/orders" render={<RouterLink href="/orders" />} />);
    press();
    expect(push).toHaveBeenCalledWith("/orders");
  });

  it("has its words beside the arrow alone too, and in a tooltip", async () => {
    const ref = createRef<HTMLElement>();
    render(
      <BackLink ref={ref} href="/customers" variant="icon" id="back" className="ms-1">
        Back to Customers
      </BackLink>,
    );
    const link = screen.getByRole("link", { name: "Back to Customers" });
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute("id", "back");
    expect(link).toHaveClass("ms-1");
    expect(link).toHaveAttribute("data-slot", "back-link");
    await userEvent.tab();
    expect(
      await screen.findByText("Back to Customers", { selector: "[data-slot=tooltip-content]" }),
    ).toBeInTheDocument();
    await expectNoA11yViolations(document.body);
  });
});
