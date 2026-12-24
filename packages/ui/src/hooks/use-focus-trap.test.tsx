import { act, render, screen, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef, useState, version } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type UseFocusTrapOptions, useFocusTrap } from "./use-focus-trap.js";

interface PanelProps extends UseFocusTrapOptions {
  name?: string;
  children?: ReactNode;
}

function Panel({ name = "panel", children, ...options }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, options);
  return (
    <div ref={ref} data-testid={name}>
      {children}
    </div>
  );
}

const button = (name: string) => screen.getByText(name);
/** Whether it, or something around it, is inert. */
const isInert = (element: Element) => element.closest("[inert]") !== null;
const inertCount = () => document.querySelectorAll("[inert]").length;
/** The focus goes back a moment later, when React is done. */
const settle = () => act(async () => {});
const focusOn = (element: HTMLElement) => act(() => element.focus());

// React 18 knows no `inert` that is true.
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

function Site({ open, panel, extra }: { open: boolean; panel?: ReactNode; extra?: ReactNode }) {
  return (
    <>
      <header>
        <button type="button">Menu</button>
      </header>
      <main>
        <p>
          <button type="button">Open</button>
        </p>
        <aside {...inert}>
          <button type="button">Asleep</button>
        </aside>
        {extra}
        {open && panel}
      </main>
      <p role="status">Saved</p>
      <button type="button" data-help>
        Help
      </button>
    </>
  );
}
const two = (
  <>
    <button type="button">First</button>
    <button type="button">Second</button>
  </>
);

function Chosen() {
  const second = useRef<HTMLButtonElement>(null);
  return (
    <Panel initialFocus={second}>
      <button type="button">First</button>
      <button type="button" ref={second}>
        Second
      </button>
    </Panel>
  );
}

function SendTo({ open, back }: { open: boolean; back: boolean }) {
  const other = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button">Open</button>
      <button type="button" ref={other}>
        Other
      </button>
      {open && <Panel returnFocus={back && other}>{two}</Panel>}
    </>
  );
}

function Stack({ outer, inner }: { outer: boolean; inner: boolean }) {
  return (
    <>
      <button type="button">Open</button>
      {outer && (
        <Panel name="outer">
          <button type="button">Delete</button>
        </Panel>
      )}
      {inner && (
        <Panel name="inner">
          <button type="button">Yes</button>
        </Panel>
      )}
    </>
  );
}

function Toggled() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && (
        <Panel>
          <button type="button" onClick={() => setOpen(false)}>
            Close
          </button>
        </Panel>
      )}
    </>
  );
}

describe("useFocusTrap", () => {
  it("makes everything beside it inert, and leaves all as it was before", async () => {
    const panel = <Panel>{two}</Panel>;
    const { rerender } = render(<Site open={false} panel={panel} />);
    focusOn(button("Open"));
    rerender(<Site open panel={panel} />);
    for (const name of ["Menu", "Open", "Asleep", "Help"]) {
      expect(isInert(button(name)), name).toBe(true);
    }
    expect(isInert(button("First"))).toBe(false);
    expect(isInert(screen.getByRole("status"))).toBe(false);
    expect(button("First")).toHaveFocus();

    rerender(<Site open={false} panel={panel} />);
    await settle();
    expect(inertCount()).toBe(1);
    expect(isInert(button("Asleep"))).toBe(true);
    expect(button("Open")).toHaveFocus();
  });

  it("holds an element that is always there while it is enabled", async () => {
    const at = (enabled: boolean) => <Site open panel={<Panel enabled={enabled}>{two}</Panel>} />;
    const { rerender } = render(at(false));
    expect(inertCount()).toBe(1);
    expect(screen.getByTestId("panel")).not.toHaveAttribute("tabindex");
    focusOn(button("Open"));
    rerender(at(true));
    expect(button("First")).toHaveFocus();
    expect(screen.getByTestId("panel")).toHaveAttribute("tabindex", "-1");
    rerender(at(false));
    await settle();
    expect(button("Open")).toHaveFocus();
    expect(screen.getByTestId("panel")).not.toHaveAttribute("tabindex");
  });

  it("begins at initialFocus, at autoFocus, or at itself when it is empty", () => {
    const chosen = render(<Chosen />);
    expect(button("Second")).toHaveFocus();
    chosen.unmount();

    const auto = render(
      <Panel>
        <button type="button">First</button>
        {/* biome-ignore lint/a11y/noAutofocus: this is what is tested. */}
        <input aria-label="Name" autoFocus />
      </Panel>,
    );
    expect(screen.getByLabelText("Name")).toHaveFocus();
    auto.unmount();

    const none = render(<Panel initialFocus={false}>{two}</Panel>);
    expect(document.body).toHaveFocus();
    none.unmount();

    render(<Panel>Nothing to press</Panel>);
    expect(screen.getByTestId("panel")).toHaveFocus();
  });

  it("gives the focus back past what took it by autoFocus", async () => {
    const panel = (
      <Panel>
        {/* biome-ignore lint/a11y/noAutofocus: this is what is tested. */}
        <input aria-label="Name" autoFocus />
      </Panel>
    );
    const { rerender } = render(<Site open={false} panel={panel} />);
    focusOn(button("Open"));
    rerender(<Site open panel={panel} />);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    rerender(<Site open={false} panel={panel} />);
    await settle();
    expect(button("Open")).toHaveFocus();
  });

  it("goes near the opener when that is gone", async () => {
    const page = (open: boolean, rows: string[]) => (
      <>
        <button type="button">Top</button>
        <ul>
          {rows.map((row) => (
            <li key={row}>
              <button type="button">{row}</button>
            </li>
          ))}
        </ul>
        {open && <Panel>{two}</Panel>}
      </>
    );
    const { rerender } = render(page(false, ["Tea", "Milk"]));
    focusOn(button("Milk"));
    rerender(page(true, ["Tea", "Milk"]));
    rerender(page(false, ["Tea"]));
    await settle();
    expect(button("Tea")).toHaveFocus();
  });

  it("goes to what stands where it stood when a button turned into it and back", async () => {
    const page = (open: boolean) => (
      <>
        <button type="button">Top</button>
        <div>{open ? <Panel>{two}</Panel> : <button type="button">Edit</button>}</div>
      </>
    );
    const { rerender } = render(page(false));
    focusOn(button("Edit"));
    rerender(page(true));
    expect(button("First")).toHaveFocus();
    rerender(page(false));
    await settle();
    expect(button("Edit")).toHaveFocus();
  });

  it("obeys returnFocus, and leaves a focus alone that somebody has put elsewhere", async () => {
    const { rerender } = render(<SendTo open={false} back />);
    const turn = async (back: boolean) => {
      focusOn(button("Open"));
      rerender(<SendTo open back={back} />);
      rerender(<SendTo open={false} back={back} />);
    };
    await turn(true);
    await settle();
    expect(button("Other")).toHaveFocus();
    await turn(false);
    await settle();
    expect(document.body).toHaveFocus();
    turn(true);
    focusOn(button("Open"));
    await settle();
    expect(button("Open")).toHaveFocus();
  });

  it("keeps what the selector names, and only that", () => {
    render(<Site open panel={<Panel keep="[data-help]">{two}</Panel>} />);
    expect(isInert(button("Help"))).toBe(false);
    expect(isInert(button("Menu"))).toBe(true);
  });

  it("lets popups through that come later, and stops what the page draws later", async () => {
    const popup = createPortal(
      <div data-testid="popup">
        <p role="status">3 results</p>
        <button type="button">Choice</button>
      </div>,
      document.body,
    );
    const panel = <Panel>{two}</Panel>;
    const { rerender } = render(<Site open panel={panel} />);
    const late = <button type="button">Loaded</button>;
    rerender(
      <Site
        open
        panel={panel}
        extra={
          <>
            {late}
            {popup}
          </>
        }
      />,
    );
    await waitFor(() => expect(isInert(button("Loaded"))).toBe(true));
    expect(isInert(button("Choice"))).toBe(false);
  });

  it("stops what comes later beside a live region elsewhere on the page", async () => {
    const page = (loaded: boolean) => (
      <>
        <main>
          <p role="status">Loading</p>
          {loaded && <button type="button">Loaded</button>}
        </main>
        <Panel>{two}</Panel>
      </>
    );
    const { rerender } = render(page(false));
    rerender(page(true));
    await waitFor(() => expect(isInert(button("Loaded"))).toBe(true));
    expect(isInert(screen.getByRole("status"))).toBe(false);
  });

  it("lets two end in any order, and gives the focus back past both", async () => {
    for (const last of ["inner", "outer", "both"]) {
      const { rerender, unmount } = render(<Stack outer={false} inner={false} />);
      focusOn(button("Open"));
      rerender(<Stack outer inner={false} />);
      rerender(<Stack outer inner />);
      expect(button("Yes")).toHaveFocus();
      expect(isInert(button("Delete"))).toBe(true);
      if (last !== "both") rerender(<Stack outer={last === "outer"} inner={last === "inner"} />);
      await settle();
      if (last === "outer") expect(button("Delete")).toHaveFocus();
      if (last === "inner") expect(button("Yes")).toHaveFocus();
      expect(isInert(button("Open"))).toBe(true);
      rerender(<Stack outer={false} inner={false} />);
      await settle();
      expect(inertCount(), last).toBe(0);
      expect(button("Open"), last).toHaveFocus();
      unmount();
    }
  });

  it("takes the inner one for the newer when both come at once", () => {
    render(
      <Panel name="outer">
        <button type="button">Delete</button>
        <Panel name="inner">
          <button type="button">Yes</button>
        </Panel>
      </Panel>,
    );
    expect(isInert(button("Delete"))).toBe(true);
    expect(button("Yes")).toHaveFocus();
  });

  it("does the same in StrictMode", async () => {
    render(<Toggled />, { wrapper: StrictMode });
    focusOn(button("Open"));
    act(() => button("Open").click());
    await settle();
    expect(button("Close")).toHaveFocus();
    expect(isInert(button("Open"))).toBe(true);
    act(() => button("Close").click());
    await settle();
    expect(inertCount()).toBe(0);
    expect(button("Open")).toHaveFocus();
  });

  it("works inside a shadow root", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const beside = root.appendChild(document.createElement("p"));
    const outside = document.body.appendChild(document.createElement("p"));
    const { unmount } = render(<Panel>{two}</Panel>, {
      container: root.appendChild(document.createElement("div")),
    });
    expect(root.activeElement).toHaveTextContent("First");
    expect(beside).toHaveAttribute("inert");
    expect(outside).toHaveAttribute("inert");
    expect(host).not.toHaveAttribute("inert");
    unmount();
    host.remove();
    outside.remove();
  });

  it("does nothing on a server", () => {
    expect(renderToString(<Panel>Hello</Panel>)).toBe('<div data-testid="panel">Hello</div>');
  });
});
