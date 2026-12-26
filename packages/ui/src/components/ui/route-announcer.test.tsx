import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { RouteAnnouncer, type RouteAnnouncerProps } from "./route-announcer.js";

/** An app: its header stays, and what is in `main` changes with the path. */
const App = ({ children, ...props }: RouteAnnouncerProps & { children?: ReactNode }) => (
  <StrictMode>
    <RouteAnnouncer {...props} />
    <header>
      <a href="/start">In the header</a>
    </header>
    <main key={props.path?.split("?")[0]}>{children}</main>
  </StrictMode>
);
const Title = ({ children }: { children: string }) => <h1>{children}</h1>;
const heading = (name: string) => screen.getByRole("heading", { name });
const spoken = () => document.querySelector("[role=status]")?.textContent;
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  document.title = "Garden";
  history.replaceState(null, "", "/");
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("RouteAnnouncer", () => {
  it("does nothing on the first load, and has its place to speak from the start", async () => {
    const { container } = render(
      <App path="/a" announce>
        <Title>Start</Title>
      </App>,
    );
    await pass(3000);
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await expectNoA11yViolations(container);
  });

  it("puts the focus on the new heading, which gets no ring and keeps no tabindex", async () => {
    const { rerender } = render(
      <App path="/a">
        <Title>Start</Title>
        <a href="/b">Prices</a>
      </App>,
    );
    screen.getByRole("link", { name: "Prices" }).focus();
    rerender(
      <App path="/b">
        <Title>Prices</Title>
      </App>,
    );
    expect(heading("Prices")).toHaveFocus();
    expect(heading("Prices")).toHaveAttribute("tabindex", "-1");
    expect(heading("Prices").style.outlineStyle).toBe("none");
    screen.getByRole("link", { name: "In the header" }).focus();
    expect(heading("Prices")).not.toHaveAttribute("tabindex");
    // The heading was read out, so nothing else is said.
    await pass(3000);
    expect(spoken()).toBe("");
  });

  it("waits for a heading that comes late, and moves the focus once", async () => {
    const { rerender } = render(<App path="/a" />);
    rerender(<App path="/b">Loading</App>);
    await pass(400);
    expect(document.body).toHaveFocus();
    rerender(
      <App path="/b">
        <Title>Prices</Title>
      </App>,
    );
    await pass(60);
    expect(heading("Prices")).toHaveFocus();
    screen.getByRole("link", { name: "In the header" }).focus();
    await pass(2000);
    expect(screen.getByRole("link", { name: "In the header" })).toHaveFocus();
  });

  it("goes to main when no heading comes within a second", async () => {
    const { rerender } = render(<App path="/a" />);
    rerender(<App path="/b">Loading</App>);
    await pass(900);
    expect(document.body).toHaveFocus();
    await pass(200);
    expect(screen.getByRole("main")).toHaveFocus();
    rerender(
      <App path="/b">
        <Title>Prices</Title>
      </App>,
    );
    await pass(1000);
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("isn't taken in by the old page, which may stay for a moment", async () => {
    const page = (path: string, title: string) => (
      <>
        <RouteAnnouncer path={path} />
        <main>
          <Title>{title}</Title>
        </main>
      </>
    );
    const { rerender } = render(page("/a", "Start"));
    rerender(page("/b", "Start"));
    await pass(300);
    expect(document.body).toHaveFocus();
    rerender(page("/b", "Prices"));
    await pass(60);
    expect(heading("Prices")).toHaveFocus();
    // Two pages may have the same title.
    (document.activeElement as HTMLElement).blur();
    rerender(page("/c", "Prices"));
    await pass(1100);
    expect(heading("Prices")).toHaveFocus();
  });

  it("leaves the focus in a field, and says the title instead", async () => {
    const { rerender } = render(<App path="/a" />);
    rerender(
      <App path="/b">
        <Title>Sign in</Title>
        {/* biome-ignore lint/a11y/noAutofocus: that is what this is about */}
        <input aria-label="Email" autoFocus />
      </App>,
    );
    await pass(2000);
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(spoken()).toBe("Sign in");
  });

  it("leaves it alone once the reader has pressed Tab", async () => {
    const { rerender } = render(<App path="/a" />);
    rerender(<App path="/b" />);
    fireEvent.keyDown(document.body, { key: "Tab" });
    screen.getByRole("link").focus();
    rerender(
      <App path="/b">
        <Title>Prices</Title>
      </App>,
    );
    await pass(2000);
    expect(screen.getByRole("link")).toHaveFocus();
    expect(spoken()).toBe("Prices");
  });

  it("waits until a dialog has closed and given the focus back, and stays out of one that is open", async () => {
    const page = (path: string, dialog?: object) => (
      <>
        <button type="button">Menu</button>
        {dialog && (
          <div role="dialog" aria-label="Menu" {...dialog}>
            <button type="button">In the dialog</button>
          </div>
        )}
        <App path={path}>
          <Title>{path}</Title>
        </App>
      </>
    );
    const { rerender } = render(page("/a", {}));
    const inside = () => screen.getByRole("button", { name: "In the dialog" });
    inside().focus();
    rerender(page("/b", {}));
    await pass(200);
    rerender(page("/b", { "data-closed": "", "data-ending-style": "" }));
    await pass(200);
    expect(inside()).toHaveFocus();
    rerender(page("/b"));
    screen.getByRole("button", { name: "Menu" }).focus();
    await pass(60);
    expect(heading("/b")).toHaveFocus();
    expect(spoken()).toBe("");

    rerender(page("/b", {}));
    inside().focus();
    rerender(page("/c", {}));
    await pass(3000);
    expect(inside()).toHaveFocus();
    expect(spoken()).toBe("/c");
  });

  it("says nothing of a change after the path", async () => {
    const { rerender } = render(<App path="/a?page=1" announce />);
    rerender(<App path="/a?page=2" announce />);
    rerender(<App path="/a#prices" announce />);
    rerender(<App path="/a" announce title="Another title" />);
    await pass(3000);
    expect(document.body).toHaveFocus();
    expect(spoken()).toBe("");
  });

  it("speaks once of two quick changes, and only of the last", async () => {
    const said: string[] = [];
    const page = (path: string, title: string) => (
      <App
        path={path}
        focus="none"
        message={(words) => {
          said.push(words);
          return `${words}, page loaded`;
        }}
      >
        <Title>{title}</Title>
      </App>
    );
    const { rerender } = render(page("/a", "Start"));
    rerender(page("/b", "Prices"));
    await pass(20);
    rerender(page("/c", "Contact"));
    const heard = new Set<string | null | undefined>();
    for (let i = 0; i < 40; i++) {
      await pass(50);
      heard.add(spoken());
    }
    expect([...heard]).toEqual(["", "Contact, page loaded"]);
    expect(said).toEqual(["Contact"]);
  });

  it("reads out the title once the app has written it", async () => {
    const page = (path: string, props?: Partial<RouteAnnouncerProps>) => (
      <App path={path} focus="none" {...props}>
        <Title>{`Heading of ${path}`}</Title>
      </App>
    );
    const { rerender } = render(page("/a"));
    rerender(page("/b"));
    await pass(200);
    document.title = "Prices – Garden";
    await pass(600);
    expect(spoken()).toBe("Prices – Garden");
    // One that is the same on every page says nothing about this one.
    rerender(page("/c"));
    await pass(1700);
    expect(spoken()).toBe("Heading of /c");
    rerender(page("/d", { title: "A title of its own" }));
    await pass(600);
    expect(spoken()).toBe("A title of its own");
    rerender(page("/e", { title: () => `From ${document.querySelector("h1")?.textContent}` }));
    await pass(600);
    expect(spoken()).toBe("From Heading of /e");
  });

  it("goes to main, to an element of the app, or nowhere", async () => {
    const page = (path: string, focus: RouteAnnouncerProps["focus"], announce?: boolean) => (
      <App path={path} focus={focus} announce={announce}>
        <Title>{path}</Title>
        <section aria-label="Results" />
      </App>
    );
    const { rerender } = render(page("/a", "main"));
    rerender(page("/b", "main"));
    expect(screen.getByRole("main")).toHaveFocus();
    rerender(page("/c", () => document.querySelector("section")));
    expect(screen.getByRole("region")).toHaveFocus();
    screen.getByRole("link").focus();
    rerender(page("/d", "none", false));
    await pass(2000);
    expect(screen.getByRole("link")).toHaveFocus();
    expect(spoken()).toBe("");
  });

  it("goes to the place that the address names", () => {
    const page = (path: string) => (
      <App path={path}>
        <Title>{path}</Title>
        <h2 id="erstattung-für-bücher">Refunds</h2>
      </App>
    );
    const { rerender } = render(page("/a"));
    history.pushState(null, "", `/help#${encodeURIComponent("erstattung-für-bücher")}`);
    rerender(page("/help"));
    expect(heading("Refunds")).toHaveFocus();
  });

  it("takes a new page to its start when asked, and not one that people come back to", () => {
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    const page = (path: string, scroll?: "top") => (
      <App path={path} scroll={scroll}>
        <Title>{path}</Title>
      </App>
    );
    const { rerender } = render(page("/a"));
    history.pushState(null, "", "/b");
    rerender(page("/b"));
    expect(scrollTo).not.toHaveBeenCalled();
    history.pushState(null, "", "/c");
    rerender(page("/c", "top"));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    scrollTo.mockClear();
    // Back: the address is another one before the page is.
    history.replaceState(null, "", "/b");
    fireEvent.popState(window);
    rerender(page("/b", "top"));
    expect(scrollTo).not.toHaveBeenCalled();
    expect(heading("/b")).toHaveFocus();
    // A link to a place on this page is a popstate too, and no way back.
    history.replaceState(null, "", "/b#place");
    fireEvent.popState(window);
    history.pushState(null, "", "/d");
    rerender(page("/d", "top"));
    expect(scrollTo).toHaveBeenCalled();
  });

  it("stays in the part of the page that it is in", () => {
    const page = (path: string) => (
      <>
        <h1>The page around it</h1>
        <div>
          <App path={path}>
            <Title>{path}</Title>
          </App>
        </div>
      </>
    );
    const { rerender } = render(page("/a"));
    rerender(page("/b"));
    expect(heading("/b")).toHaveFocus();
  });
});
