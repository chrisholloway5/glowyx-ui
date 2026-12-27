import { fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { useLeaveGuard } from "./use-leave-guard.js";
import { type LinkRouter, type UseRouterLinksOptions, useRouterLinks } from "./use-router-links.js";

/** Where the browser itself would have gone. jsdom goes nowhere, so a listener after the hook's notes it. */
let browser: string[] = [];
const note = (event: MouseEvent) => {
  const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement);
  if (!(link instanceof HTMLAnchorElement) || event.defaultPrevented) return;
  event.preventDefault();
  browser.push(link.getAttribute("href") ?? "");
};
type Go = (to: string) => void;
let router: { push: Mock<Go>; prefetch: Mock<Go> };
beforeEach(() => {
  browser = [];
  router = { push: vi.fn<Go>(), prefetch: vi.fn<Go>() };
});
afterEach(() => {
  window.removeEventListener("click", note);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

interface AppProps extends Omit<UseRouterLinksOptions, "within"> {
  children?: ReactNode;
  own?: LinkRouter;
}

function App({ children, own, ...options }: AppProps) {
  useRouterLinks(own ?? router, options);
  return <main>{children}</main>;
}

function show(children: ReactNode, options: Omit<AppProps, "children"> = {}) {
  const shown = render(
    <StrictMode>
      <App {...options}>{children}</App>
    </StrictMode>,
  );
  window.addEventListener("click", note);
  return shown;
}
const press = (name: string, init?: MouseEventInit) =>
  fireEvent.click(screen.getByText(name), init);

describe("a click on a plain link", () => {
  it("goes to the router with all of its address, and the browser stays", () => {
    show(
      <a href="/about?tab=team#contact">
        <span>About</span>
      </a>,
    );
    press("About");
    expect(router.push.mock.calls).toEqual([["/about?tab=team#contact"]]);
    expect(browser).toEqual([]);
  });

  it("shows the page from its top again if it is the one that is open", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    window.history.replaceState(null, "", "/terms?lang=en#paying");
    show(
      <>
        <a href="/terms?lang=en">Terms</a>
        <a href="/terms">Terms in German</a>
        <a href="/privacy#top">Privacy</a>
      </>,
    );
    press("Terms in German");
    press("Privacy");
    expect(scrollTo).not.toHaveBeenCalled();
    press("Terms");
    expect(router.push).toHaveBeenLastCalledWith("/terms?lang=en");
    expect(scrollTo.mock.calls).toEqual([[{ top: 0, left: 0, behavior: "instant" }]]);
    // Some hosts end each address with a slash, and the links of the page don't.
    window.history.replaceState(null, "", "/terms/?lang=en");
    press("Terms");
    expect(scrollTo).toHaveBeenCalledTimes(2);
    window.history.replaceState(null, "", "/");
  });

  it("goes there from an address that starts at the page people are on", () => {
    window.history.replaceState(null, "", "/shop/lamps");
    show(<a href="chairs">Chairs</a>);
    press("Chairs");
    expect(router.push).toHaveBeenCalledWith("/shop/chairs");
    window.history.replaceState(null, "", "/");
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Cmd", { metaKey: true }],
    ["Shift", { shiftKey: true }],
    ["Alt", { altKey: true }],
    ["the middle button", { button: 1 }],
  ])("is the browser's with %s", (_, init) => {
    show(<a href="/about">About</a>);
    press("About", init);
    expect(router.push).not.toHaveBeenCalled();
    expect(browser).toEqual(["/about"]);
  });

  it.each<[string, ComponentProps<"a">]>([
    ["to another site", { href: "https://example.com/about" }],
    ["to another tab", { href: "/about", target: "_blank" }],
    ["to the window around a frame", { href: "/about", target: "_top" }],
    ["marked as external", { href: "/about", rel: "nofollow external" }],
    ["that saves a file", { href: "/about", download: true }],
    ["to a file", { href: "/files/prices.pdf?v=2" }],
    ["to a place on this page", { href: "#contact" }],
    ["to a mail program", { href: "mailto:help@example.com" }],
  ])("is the browser's %s", (_, link) => {
    show(<a {...link}>Prices</a>);
    press("Prices");
    expect(router.push).not.toHaveBeenCalled();
    expect(browser).toHaveLength(1);
  });

  it("is left alone when the app has done something else with it", () => {
    show(
      <a href="/about" onClick={(event) => event.preventDefault()}>
        About
      </a>,
    );
    press("About");
    expect(router.push).not.toHaveBeenCalled();
    expect(browser).toEqual([]);
  });

  it("is the router's in a page that names a version or a person", () => {
    show(
      <>
        <a href="/docs/v1.2">Version</a>
        <a href="/people/ada.b">Ada</a>
      </>,
    );
    press("Version");
    press("Ada");
    expect(router.push.mock.calls).toEqual([["/docs/v1.2"], ["/people/ada.b"]]);
  });

  it("is found in a shadow root too", () => {
    show(<div data-testid="host" />);
    const root = screen.getByTestId("host").attachShadow({ mode: "open" });
    root.innerHTML = '<a href="/about"><b>About</b></a>';
    fireEvent.click(root.querySelector("b") as Element, { composed: true });
    expect(router.push).toHaveBeenCalledWith("/about");
  });
});

describe("an app under a path", () => {
  it("gives the router its addresses without the path, and the rest to the browser", () => {
    show(
      <>
        <a href="/shop/lamps?in=stock">Lamps</a>
        <a href="/shop">Start</a>
        <a href="/shop/">Start again</a>
        <a href="/shops">Other shops</a>
        <a href="/">Company</a>
      </>,
      { base: "/shop/" },
    );
    for (const name of ["Lamps", "Start", "Start again", "Other shops", "Company"]) press(name);
    expect(router.push.mock.calls).toEqual([["/lamps?in=stock"], ["/"], ["/"]]);
    expect(browser).toEqual(["/shops", "/"]);
  });
});

it("asks skip with the router's address, and leaves the link to the browser when it says so", () => {
  const skip = vi.fn((to: string) => to.startsWith("/admin"));
  show(
    <>
      <a href="/shop/admin/users">Users</a>
      <a href="/shop/lamps">Lamps</a>
    </>,
    { base: "/shop", skip },
  );
  press("Users");
  press("Lamps");
  expect(skip.mock.calls).toEqual([["/admin/users"], ["/lamps"]]);
  expect(browser).toEqual(["/shop/admin/users"]);
  expect(router.push.mock.calls).toEqual([["/lamps"]]);
});

function Part() {
  const part = useRef<HTMLElement>(null);
  useRouterLinks(router, { within: part });
  return (
    <>
      <a href="/outside">Outside</a>
      <section ref={part}>
        <a href="/inside">Inside</a>
      </section>
    </>
  );
}

it("takes only the links within an element when it is given one", () => {
  render(<Part />);
  window.addEventListener("click", note);
  press("Outside");
  press("Inside");
  expect(browser).toEqual(["/outside"]);
  expect(router.push.mock.calls).toEqual([["/inside"]]);
});

function Form() {
  const { blocked, proceed } = useLeaveGuard(true, { router });
  return (
    <>
      <a href="/about">About</a>
      <output>{blocked ? `Leave for ${blocked.to}?` : "Here"}</output>
      <button type="button" onClick={proceed}>
        Leave
      </button>
    </>
  );
}

it("waits for the answer of a leave guard", () => {
  show(<Form />);
  press("About");
  expect(screen.getByRole("status")).toHaveTextContent("Leave for /about?");
  expect(router.push).not.toHaveBeenCalled();
  press("Leave");
  expect(router.push.mock.calls).toEqual([["/about"]]);
  expect(browser).toEqual([]);
});

describe("getting a page ready", () => {
  beforeEach(() => void vi.useFakeTimers());
  const over = (name: string) => fireEvent.pointerOver(screen.getByText(name));
  const links = (
    <>
      <a href="/about#team">About</a>
      <a href="/about">About us</a>
      <a href="/prices">Prices</a>
      <a href="https://example.com/">Elsewhere</a>
      <p>Text</p>
    </>
  );

  it("begins when the pointer rests on a link, once for each page", () => {
    show(links);
    over("About");
    vi.advanceTimersByTime(40);
    expect(router.prefetch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(40);
    expect(router.prefetch.mock.calls).toEqual([["/about"]]);
    over("About us");
    vi.advanceTimersByTime(500);
    over("Elsewhere");
    vi.advanceTimersByTime(500);
    expect(router.prefetch).toHaveBeenCalledTimes(1);
  });

  it("doesn't for a pointer that passes by", () => {
    show(links);
    over("About");
    vi.advanceTimersByTime(30);
    over("Prices");
    vi.advanceTimersByTime(30);
    over("Text");
    vi.advanceTimersByTime(500);
    expect(router.prefetch).not.toHaveBeenCalled();
  });

  it("begins with the focus too, and at once with a press", () => {
    show(links);
    fireEvent.focusIn(screen.getByText("Prices"));
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(screen.getByText("About"));
    expect(router.prefetch.mock.calls).toEqual([["/prices"], ["/about"]]);
  });

  it("waits for the press where people save data", () => {
    vi.stubGlobal("navigator", { connection: { saveData: true } });
    show(links);
    over("About");
    vi.advanceTimersByTime(500);
    expect(router.prefetch).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByText("About"));
    expect(router.prefetch).toHaveBeenCalledTimes(1);
  });

  it("isn't needed: a router without prefetch does", () => {
    const push = vi.fn();
    show(links, { own: { push } });
    over("About");
    vi.advanceTimersByTime(500);
    press("About");
    expect(push).toHaveBeenCalledWith("/about#team");
  });
});

it("keeps its listeners when the app draws again, and takes them away when it goes", () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  const { rerender, unmount } = render(<App own={{ push: () => {} }} />);
  const added = add.mock.calls.length;
  const push = vi.fn();
  rerender(
    <App own={{ push }}>
      <a href="/about">About</a>
    </App>,
  );
  expect(add.mock.calls.length).toBe(added);
  press("About");
  expect(push).toHaveBeenCalledWith("/about");
  unmount();
  expect(remove.mock.calls.length).toBe(added);
});

it("does nothing on a server", () => {
  expect(renderToString(<App />)).toBe("<main></main>");
});
