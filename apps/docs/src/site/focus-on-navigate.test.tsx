// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FocusOnNavigate, focusFilter, focusPage } from "./focus-on-navigate";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

function Site() {
  return (
    <>
      <FocusOnNavigate />
      <aside>
        <a href="/docs/two/">Two, beside</a>
      </aside>
      <main id="content" tabIndex={-1} key={path}>
        <h2 id="props">Props</h2>
        <a href="/docs/two/">Two</a>
        <a href="/docs/three/">Three</a>
      </main>
    </>
  );
}

function start(address: string) {
  history.replaceState(null, "", address);
  path = location.pathname;
  const { rerender } = render(<Site />);
  return (to: string, back = false) => {
    if (back) history.replaceState(null, "", to);
    else history.pushState(null, "", to);
    path = location.pathname;
    act(() => {
      if (back) dispatchEvent(new PopStateEvent("popstate"));
    });
    rerender(<Site />);
  };
}
const focused = () => document.activeElement?.textContent || document.activeElement?.tagName;

beforeEach(() => {
  document.body.focus();
});
afterEach(cleanup);

it("leads from a button that goes back to the field of its list, but only from the keyboard", () => {
  render(
    <main>
      <input type="search" aria-label="Filter" />
    </main>,
  );
  focusFilter({ detail: 1 });
  expect(document.activeElement).toBe(document.body);
  focusFilter({ detail: 0 });
  expect(document.activeElement).toBe(screen.getByRole("searchbox"));
});

describe("FocusOnNavigate", () => {
  it("leaves the first page alone, and a link within a page", () => {
    const go = start("/docs/one/");
    expect(document.activeElement).toBe(document.body);
    go("/docs/one/#props");
    expect(document.activeElement).toBe(document.body);
  });

  it("goes to the next page's content, or to the section that its address names", () => {
    const go = start("/docs/one/");
    go("/docs/two/");
    expect(document.activeElement?.id).toBe("content");
    go("/docs/three/#props");
    expect(document.activeElement?.id).toBe("props");
    go("/docs/one/#not-there");
    expect(document.activeElement?.id).toBe("content");
  });

  it("goes back to the link that led away, the one in the content before the one beside it", () => {
    const go = start("/docs/one/");
    go("/docs/two/");
    go("/docs/one/", true);
    expect(focused()).toBe("Two");
    go("/docs/other/");
    go("/docs/one/", true);
    expect(document.activeElement?.id).toBe("content");
  });
});

describe("focusPage", () => {
  it("takes an address with a sign in it that stands for nothing", () => {
    start("/docs/one/");
    focusPage("#50%");
    expect(document.activeElement?.id).toBe("content");
  });
});
