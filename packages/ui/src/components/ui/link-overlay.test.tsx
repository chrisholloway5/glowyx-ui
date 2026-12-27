import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Card } from "./card.js";
import { Link } from "./link.js";

// The warnings come once for each page, so each test starts with a module of its own.
let LinkArea: typeof import("./link-overlay.js").LinkArea;
let LinkOverlay: typeof import("./link-overlay.js").LinkOverlay;
beforeEach(async () => {
  vi.resetModules();
  ({ LinkArea, LinkOverlay } = await import("./link-overlay.js"));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** What jsdom, which lays nothing out, would say of a surface and an area of these sizes. */
function layOut(surface: [number, number], area: [number, number]) {
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) =>
    pseudo === "::after"
      ? ({ width: `${surface[0]}px`, height: `${surface[1]}px` } as CSSStyleDeclaration)
      : real(element),
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(area[0]);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(area[1]);
}

describe("LinkArea and LinkOverlay", () => {
  it("are one link with the name of its own words", () => {
    const area = createRef<HTMLElement>();
    const link = createRef<HTMLElement>();
    render(
      <LinkArea ref={area} className="p-4" id="post">
        <h3>
          <LinkOverlay ref={link} href="/post">
            Baking in winter
          </LinkOverlay>
        </h3>
        <p>Six minutes to read</p>
        <Link href="/tag">Bread</Link>
      </LinkArea>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(2);
    const overlay = screen.getByRole("link", { name: "Baking in winter" });
    expect(overlay).toBe(link.current);
    expect(overlay).toHaveAttribute("href", "/post");
    expect(overlay).toHaveAttribute("data-slot", "link-overlay");
    expect(overlay).toHaveAttribute("data-variant", "plain");
    expect(area.current).toHaveAttribute("data-slot", "link-area");
    expect(area.current).toHaveClass("relative", "p-4");
    expect(area.current).toHaveAttribute("id", "post");
  });

  it("an area takes the element it is, such as a Card or an li", () => {
    render(
      <ul>
        <LinkArea render={<li />} data-testid="row">
          <LinkOverlay href="/a">A</LinkOverlay>
        </LinkArea>
      </ul>,
    );
    expect(screen.getByTestId("row").tagName).toBe("LI");
    render(<LinkArea render={<Card className="gap-2" />} data-testid="card" />);
    expect(screen.getByTestId("card")).toHaveClass("bg-card", "gap-2", "isolate");
  });

  it("the link takes a router's link and the other props of Link", async () => {
    const go = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <LinkArea>
        <LinkOverlay render={<a href="/routed" data-router="" />} newTab onClick={go}>
          Settings
        </LinkOverlay>
      </LinkArea>,
    );
    const link = screen.getByRole("link", { name: /Settings/ });
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveAttribute("target", "_blank");
    await userEvent.click(link);
    expect(go).toHaveBeenCalledTimes(1);
  });

  it("holds on to a ref that is a function, and to its cleanup", () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const { unmount } = render(
      <LinkOverlay ref={ref} href="/a">
        A
      </LinkOverlay>,
    );
    expect(ref).toHaveBeenCalledWith(screen.getByRole("link"));
    unmount();
    expect(cleanup.mock.calls.length + ref.mock.calls.length).toBe(2);
  });

  it("says in development that a surface doesn't fill its area", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    layOut([200, 40], [300, 180]);
    render(
      <LinkArea>
        <LinkOverlay href="/a">A</LinkOverlay>
      </LinkArea>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("200 by 40px and its LinkArea 300 by 180px");
  });

  it("says nothing where the area hands on what is pressed beside the surface", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    layOut([200, 40], [300, 180]);
    render(
      <LinkArea data-hands-on="">
        <LinkOverlay href="/a">A</LinkOverlay>
      </LinkArea>,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("says it once for a page of such cards, whatever the size of each", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const height of [40, 60, 80]) {
      layOut([200, height], [300, 180]);
      render(
        <LinkArea>
          <LinkOverlay href="/a">A</LinkOverlay>
        </LinkArea>,
      );
    }
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("says in development that an area has two of them, and once only", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <LinkArea>
        <LinkOverlay href="/a">A</LinkOverlay>
        <LinkOverlay href="/b">B</LinkOverlay>
      </LinkArea>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("two in one LinkArea");
  });

  it("says nothing when all is well, without an area, when hidden, or in production", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const one = (
      <LinkArea>
        <LinkOverlay href="/a">A</LinkOverlay>
      </LinkArea>
    );
    render(one);
    render(<LinkOverlay href="/a">A</LinkOverlay>);
    layOut([299.5, 180], [300, 180]);
    render(one);
    layOut([0, 0], [0, 0]);
    render(one);
    vi.stubEnv("NODE_ENV", "production");
    layOut([1, 1], [300, 180]);
    render(one);
    expect(warn).not.toHaveBeenCalled();
  });

  it("renders on a server, and has no accessibility violations", async () => {
    const card = (
      <LinkArea lift selectable>
        <LinkOverlay href="/post">Baking in winter</LinkOverlay>
        <p>Six minutes to read</p>
        <button type="button">Save</button>
      </LinkArea>
    );
    expect(renderToStaticMarkup(card)).toContain('href="/post"');
    const { container } = render(card);
    await expectNoA11yViolations(container);
  });
});
