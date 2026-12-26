import { act, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { frames } from "../../test/frames.js";
import { useOverlayBody } from "./use-overlay-body.js";

/** jsdom has no layout: how high the content of the body is, which shows 100px of it. */
let content = 0;

beforeEach(() => {
  content = 300;
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => content);
});
afterEach(() => {
  vi.restoreAllMocks();
});

function Body({ children, title = true }: { children?: ReactNode; title?: boolean }) {
  const { ref, bodyProps } = useOverlayBody({ labelledBy: title ? "title" : undefined });
  return (
    <StrictMode>
      <h2 id="title">Terms</h2>
      <div ref={ref} data-testid="body" {...bodyProps}>
        {children}
      </div>
    </StrictMode>
  );
}

const body = () => screen.getByTestId("body");

describe("useOverlayBody", () => {
  it("says where there is more", async () => {
    render(<Body>Text</Body>);
    expect(body()).not.toHaveAttribute("data-more-above");
    expect(body()).toHaveAttribute("data-more-below", "");
    body().scrollTop = 50;
    body().dispatchEvent(new Event("scroll"));
    await frames();
    expect(body()).toHaveAttribute("data-more-above", "");
    expect(body()).toHaveAttribute("data-more-below", "");
    body().scrollTop = 200;
    body().dispatchEvent(new Event("scroll"));
    await frames();
    expect(body()).toHaveAttribute("data-more-above", "");
    expect(body()).not.toHaveAttribute("data-more-below");
  });

  it("is a Tab stop with the title's name while it overflows with nothing focusable in it", () => {
    render(<Body>Text</Body>);
    expect(screen.getByRole("region", { name: "Terms" })).toHaveAttribute("tabindex", "0");
  });

  it("is no landmark without a name", () => {
    render(<Body title={false}>Text</Body>);
    expect(screen.getByRole("group")).toHaveAttribute("tabindex", "0");
  });

  it("is none with something focusable in it, or when everything fits", () => {
    const { unmount } = render(
      <Body>
        <button type="button">Agree</button>
      </Body>,
    );
    expect(body()).not.toHaveAttribute("tabindex");
    expect(body()).not.toHaveAttribute("role");
    expect(body()).toHaveAttribute("data-more-below");
    unmount();
    content = 100;
    render(<Body>Text</Body>);
    expect([...body().attributes].map(({ name }) => name)).toEqual(["data-testid"]);
  });

  it("reads a long list only up to the first thing in it that takes the focus", () => {
    const checkVisibility = vi.fn(() => true);
    Element.prototype.checkVisibility = checkVisibility;
    render(
      <Body>
        {Array.from({ length: 200 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the rows never move
          <button key={i} type="button">
            Cancel
          </button>
        ))}
      </Body>,
    );
    Reflect.deleteProperty(Element.prototype, "checkVisibility");
    expect(body()).not.toHaveAttribute("tabindex");
    // Twice in StrictMode.
    expect(checkVisibility.mock.calls.length).toBeLessThan(5);
  });

  it("looks again when the content grows", async () => {
    content = 100;
    const { rerender } = render(<Body>Text</Body>);
    expect(body()).not.toHaveAttribute("data-more-below");
    content = 300;
    rerender(
      <Body>
        Text
        <p>An error that came later</p>
      </Body>,
    );
    await frames();
    expect(body()).toHaveAttribute("data-more-below", "");
    expect(body()).toHaveAttribute("tabindex", "0");
  });

  it("gives the Tab stop up for a control that comes or is enabled later", async () => {
    render(
      <Body>
        <button type="button" disabled>
          Agree
        </button>
      </Body>,
    );
    expect(body()).toHaveAttribute("tabindex", "0");
    // The first look is over by then: it would see the button enabled anyway.
    await frames();
    screen.getByRole("button").removeAttribute("disabled");
    await frames();
    expect(body()).not.toHaveAttribute("tabindex");
  });

  it("doesn't take away a Tab stop that has the focus", async () => {
    const { rerender } = render(<Body>Text</Body>);
    act(() => body().focus());
    const button = <button type="button">Agree</button>;
    rerender(<Body>{button}</Body>);
    await frames();
    expect(body()).toHaveFocus();
    expect(body()).toHaveAttribute("tabindex", "0");
    act(() => screen.getByRole("button").focus());
    await frames();
    expect(body()).not.toHaveAttribute("tabindex");
  });

  it("keeps it while it has the focus, also when everything fits again", async () => {
    const { rerender } = render(<Body>Text</Body>);
    act(() => body().focus());
    content = 100;
    rerender(
      <Body>
        <p>Less</p>
      </Body>,
    );
    await frames();
    expect(body()).not.toHaveAttribute("data-more-below");
    expect(body()).toHaveFocus();
    expect(body()).toHaveAttribute("tabindex", "0");
    act(() => body().blur());
    await frames();
    expect(body()).not.toHaveAttribute("tabindex");
  });

  it("sets nothing on a server", () => {
    expect(renderToString(<Body>Text</Body>)).toContain('<div data-testid="body">');
  });
});
