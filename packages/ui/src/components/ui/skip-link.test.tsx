import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SkipLink, type SkipLinkProps } from "./skip-link.js";

const scroll = vi.fn();

beforeEach(() => {
  // jsdom has no scrollIntoView.
  Element.prototype.scrollIntoView = scroll;
});

afterEach(() => {
  scroll.mockReset();
  vi.restoreAllMocks();
});

const several = [
  { href: "#main", label: "Skip to content" },
  { href: "#search", label: "Skip to search" },
];

function Page(props: SkipLinkProps) {
  return (
    <>
      <SkipLink {...props} />
      <nav aria-label="Main">
        <a href="/prices">Prices</a>
        <input id="search" aria-label="Search" />
      </nav>
      <main id="main">
        <h1>Guides</h1>
        <a href="/first">First guide</a>
      </main>
    </>
  );
}

describe("SkipLink", () => {
  it("is the first stop, a real link with a name and a target", async () => {
    render(<Page />);
    await userEvent.tab();
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute("href", "#main");
    expect(link).toHaveAttribute("data-slot", "skip-link");
  });

  it("moves the focus with the page, so that the next Tab is in the content", async () => {
    render(<Page />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    const main = screen.getByRole("main");
    expect(main).toHaveFocus();
    expect(scroll.mock.contexts).toEqual([main]);
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "First guide" })).toHaveFocus();
    expect(main).not.toHaveAttribute("tabindex");
  });

  it("makes the jump itself, so that no router takes the hash for a page", () => {
    render(<Page />);
    // False: the browser's own jump, and what routers listen for, was prevented.
    expect(fireEvent.click(screen.getByRole("link", { name: "Skip to content" }))).toBe(false);
  });

  it("leaves a press that opens a new tab, and one the app has handled", () => {
    const { rerender } = render(<Page />);
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(fireEvent.click(link, { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    rerender(<Page onClick={(event) => event.preventDefault()} />);
    fireEvent.click(link);
    expect(screen.getByRole("main")).not.toHaveFocus();
  });

  it("leaves a link to another page to the browser or the router", () => {
    render(<Page href="/help#main" />);
    // jsdom can't leave the page, and says so.
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(fireEvent.click(screen.getByRole("link", { name: "Skip to content" }))).toBe(true);
    expect(screen.getByRole("main")).not.toHaveFocus();
  });

  it("finds a target whose id is written with other letters", () => {
    render(
      <>
        <SkipLink href="#%C3%BCbersicht">Zum Inhalt</SkipLink>
        <SkipLink href="#100%">Zur Liste</SkipLink>
        <main id="übersicht" />
        <div id="100%" data-testid="list" />
      </>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Zum Inhalt" }));
    expect(screen.getByRole("main")).toHaveFocus();
    fireEvent.click(screen.getByRole("link", { name: "Zur Liste" }));
    expect(screen.getByTestId("list")).toHaveFocus();
  });

  it("finds a target beside it in a shadow root before one in the page", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const container = root.appendChild(document.createElement("div"));
    const { unmount } = render(<Page />, { container, baseElement: document.body });
    render(<main id="main">The page around it</main>);
    fireEvent.click(root.querySelector("[data-slot=skip-link]") as Element);
    expect(root.activeElement).toBe(root.querySelector("main"));
    unmount();
    host.remove();
  });

  it("warns once about a target that isn't there or can't take the focus", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <SkipLink href="#nowhere" />
        <button type="button" id="off" disabled>
          Off
        </button>
        <SkipLink href="#off">Skip to a button</SkipLink>
      </>,
    );
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(fireEvent.click(link)).toBe(true);
    expect(fireEvent.click(link)).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining('"#nowhere"'));
    expect(fireEvent.click(screen.getByRole("link", { name: "Skip to a button" }))).toBe(true);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("is a named list when it has several links, each of them a stop", async () => {
    const { rerender } = render(<Page links={several} />);
    const nav = screen.getByRole("navigation", { name: "Skip links" });
    expect(nav.querySelectorAll("ul > li > a")).toHaveLength(2);
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveFocus();
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("textbox", { name: "Search" })).toHaveFocus();
    rerender(<Page links={several} label="Sprungmarken" />);
    expect(screen.getByRole("navigation", { name: "Sprungmarken" })).toBe(nav);
  });

  it("draws nothing for an empty list", () => {
    const { container } = render(<SkipLink links={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("passes on ref, className, props and render", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <SkipLink ref={ref} className="top-8" id="skip" render={<a href="#main" lang="en" />} />,
    );
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(ref.current).toBe(link);
    expect(link).toHaveClass("top-8");
    expect(link).not.toHaveClass("top-2");
    expect(link).toHaveAttribute("id", "skip");
    expect(link).toHaveAttribute("lang", "en");
    rerender(<SkipLink ref={ref} className="top-8" links={several} />);
    expect(ref.current).toBe(screen.getByRole("navigation"));
    expect(ref.current).toHaveClass("top-8");
  });

  it("is a link to an anchor in the server's HTML", () => {
    expect(renderToString(<SkipLink>Zum Inhalt</SkipLink>)).toContain('href="#main"');
  });

  it("has no accessibility violations", async () => {
    const { container, rerender } = render(<Page />);
    await expectNoA11yViolations(container);
    rerender(<Page links={several} />);
    await expectNoA11yViolations(container);
  });
});
