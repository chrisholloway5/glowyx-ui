import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AppStoreButton, AppStoreButtons } from "./app-store-button.js";

const agents = {
  android: "Mozilla/5.0 (Linux; Android 15; Phone) AppleWebKit/537.36 Mobile Safari/537.36",
  ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1",
  macos: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Safari/537.36",
  linux: "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0",
  unknown: "Something else",
};
const visitWith = (agent: string, touchPoints = 0) => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
  Object.defineProperty(navigator, "maxTouchPoints", { value: touchPoints, configurable: true });
};
/** A computer: a wide window and a mouse. The other queries are answered with no. */
const onComputer = () =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: query.includes("pointer: fine"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );

const RouterLink = (props: ComponentPropsWithoutRef<"a">) => <a {...props} href="/routed" />;

const all = (
  <AppStoreButtons suggest>
    <AppStoreButton href="/ios" title="iPhone" system="ios" />
    <AppStoreButton href="/android" title="Android" system="android" />
    <AppStoreButton href="/mac" title="Mac" system="macos" platform="desktop" />
    <AppStoreButton href="/windows" title="Windows" system={["windows"]} platform="desktop" />
    <AppStoreButton href="/linux" title="Linux" system="linux" platform="terminal" />
    <AppStoreButton href="/web" title="Web" platform="web" />
  </AppStoreButtons>
);
const given = ["/ios", "/android", "/mac", "/windows", "/linux", "/web"];
const order = (root: ParentNode = document) =>
  [...root.querySelectorAll("a")].map((link) => link.getAttribute("href"));

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "maxTouchPoints");
});

describe("AppStoreButton", () => {
  it("is one link, named by both lines in order", () => {
    const ref = createRef<HTMLElement>();
    render(<AppStoreButton ref={ref} href="/app" title="Android" className="mt-2" badge="Beta" />);
    const link = screen.getByRole("link", { name: "Get it for Android Beta" });
    expect(link).toBe(ref.current);
    expect(link).toHaveAttribute("href", "/app");
    expect(link).toHaveClass("mt-2");
    expect(link).not.toHaveAttribute("target");
  });

  it("without an address is a text and not a link", () => {
    render(<AppStoreButton title="Windows" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    const text = document.querySelector("[data-slot=app-store-button]");
    expect(text).toHaveTextContent("Coming soon Windows");
  });

  it("is a router's link with render", () => {
    render(<AppStoreButton title="Android" render={<RouterLink />} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/routed");
    expect(screen.getByRole("link")).toHaveAccessibleName("Get it for Android");
  });

  it("names a new tab", () => {
    render(<AppStoreButton href="/app" title="Android" target="_blank" />);
    expect(screen.getByRole("link")).toHaveAccessibleName(
      "Get it for Android (opens in a new tab)",
    );
    expect(screen.getByRole("link")).toHaveAttribute("rel", "noopener");
  });

  it("gives a badge of your own its room, and takes the name from it", () => {
    render(
      <AppStoreButton href="/app" title="Android">
        <img src="/badge.svg" alt="Download our app" />
      </AppStoreButton>,
    );
    expect(screen.getByRole("link", { name: "Download our app" })).toBeInTheDocument();
    expect(screen.queryByText("Android")).toBeNull();
  });
});

describe("with a QR code", () => {
  const button = (
    <AppStoreButton
      href="/app"
      title="Android"
      qr={<svg data-testid="code" aria-hidden="true" />}
    />
  );

  it("is a plain link on a phone, and on a server", () => {
    render(button);
    expect(screen.getByRole("link", { name: "Get it for Android" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(renderToString(button)).toContain('href="/app"');
  });

  it("opens the code on a computer, with the link beside it", async () => {
    onComputer();
    render(button);
    expect(screen.queryByRole("link")).toBeNull();
    const trigger = screen.getByRole("button", { name: "Get it for Android" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await userEvent.click(trigger);
    const popup = await screen.findByRole("dialog", { name: "Get it for Android" });
    expect(popup).toHaveAccessibleDescription(/camera of your phone/);
    expect(within(popup).getByTestId("code")).toBeInTheDocument();
    expect(within(popup).getByRole("link", { name: "Open the page here" })).toHaveAttribute(
      "href",
      "/app",
    );
    await expectNoA11yViolations(document.body);
  });
});

describe("a window that gets wide later", () => {
  /** Says whether it is a computer, and tells those who listen when that changes. */
  function resizable() {
    const listeners = new Set<() => void>();
    let isComputer = false;
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          get matches() {
            return isComputer && query.includes("pointer: fine");
          },
          media: query,
          addEventListener: (_: string, listener: () => void) => listeners.add(listener),
          removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
        }) as unknown as MediaQueryList,
    );
    return () =>
      act(() => {
        isComputer = true;
        for (const listener of [...listeners]) listener();
      });
  }

  it.each(["stays", "has gone on"])("moves no focus but its own: it %s", async (where) => {
    const widen = resizable();
    const page = (
      <>
        <AppStoreButton href="/app" title="Android" qr={<svg aria-hidden="true" />} />
        <input aria-label="Search" />
      </>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    onTestFinished(() => container.remove());
    // Before the page wakes up.
    container.querySelector("a")?.focus();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page);
    });
    if (where === "has gone on") screen.getByLabelText("Search").focus();
    widen();
    const button = screen.getByRole("button", { name: "Get it for Android" });
    expect(where === "stays" ? button : screen.getByLabelText("Search")).toHaveFocus();
    act(() => root?.unmount());
  });
});

describe("AppStoreButtons", () => {
  it.each([
    ["android", 5, "/android"],
    ["ios", 5, "/ios"],
    ["macos", 0, "/mac"],
    // A tablet that says it is a Mac.
    ["macos", 5, "/ios"],
    ["windows", 0, "/windows"],
    ["linux", 0, "/linux"],
  ] as const)("on %s with %i fingers it starts with %s, and hides none", (name, fingers, first) => {
    visitWith(agents[name], fingers);
    render(all);
    expect(order()).toEqual([first, ...given.filter((each) => each !== first)]);
  });

  it("keeps your order for a system it doesn't know, and without suggest", () => {
    visitWith(agents.unknown);
    const { unmount } = render(all);
    expect(order()).toEqual(given);
    unmount();
    visitWith(agents.android);
    render(
      <AppStoreButtons>
        <AppStoreButton href="/ios" title="iPhone" system="ios" />
        <AppStoreButton href="/android" title="Android" system="android" />
      </AppStoreButtons>,
    );
    expect(order()).toEqual(["/ios", "/android"]);
  });

  it("asks the platform hint first", () => {
    visitWith(agents.linux);
    Object.defineProperty(navigator, "userAgentData", {
      value: { platform: "Windows" },
      configurable: true,
    });
    onTestFinished(() => {
      Reflect.deleteProperty(navigator, "userAgentData");
    });
    render(all);
    expect(order()[0]).toBe("/windows");
  });

  it("changes the order after hydration only, without a mismatch", async () => {
    visitWith(agents.windows);
    const container = document.createElement("div");
    container.innerHTML = renderToString(all);
    document.body.append(container);
    onTestFinished(() => container.remove());
    expect(order(container)).toEqual(given);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, all);
    });
    expect(order(container)[0]).toBe("/windows");
    expect(consoleError).not.toHaveBeenCalled();
    act(() => root?.unmount());
  });

  it("moves nothing while somebody has the focus in it", async () => {
    visitWith(agents.windows);
    const container = document.createElement("div");
    container.innerHTML = renderToString(all);
    document.body.append(container);
    onTestFinished(() => container.remove());
    container.querySelector("a")?.focus();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, all);
    });
    expect(order(container)).toEqual(given);
    expect(container.querySelector("a")).toHaveFocus();
    act(() => root?.unmount());
  });

  it("has no accessibility violations", async () => {
    const { container } = render(all);
    await expectNoA11yViolations(container);
  });
});
