import { render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useAttach } from "./use-attach.js";

function Probe({
  as: As = "p",
  attach,
}: {
  as?: "p" | "h2";
  attach: (el: Element) => (() => void) | undefined;
}) {
  const ref = useRef<HTMLElement>(null);
  useAttach(ref, attach);
  return <As ref={ref as never}>Text</As>;
}

/** Elements that are attached now, in order. */
function recorder() {
  const held: Element[] = [];
  const attach = vi.fn((el: Element) => {
    held.push(el);
    return () => void held.splice(held.indexOf(el), 1);
  });
  return { held, attach };
}

describe("useAttach", () => {
  it("holds the element while the component is mounted", () => {
    const { held, attach } = recorder();
    const { unmount } = render(<Probe attach={attach} />);
    expect(held).toEqual([screen.getByText("Text")]);
    unmount();
    expect(held).toEqual([]);
  });

  it("lets the old element go when render puts another in its place", () => {
    const { held, attach } = recorder();
    const { rerender } = render(<Probe attach={attach} />);
    rerender(<Probe as="h2" attach={attach} />);
    expect(held).toEqual([screen.getByRole("heading")]);
    expect(attach).toHaveBeenCalledTimes(2);
  });

  it("holds it once in StrictMode", () => {
    const { held, attach } = recorder();
    const { unmount } = render(<Probe attach={attach} />, { wrapper: StrictMode });
    expect(held).toEqual([screen.getByText("Text")]);
    expect(attach).toHaveBeenCalledTimes(2);
    unmount();
    expect(held).toEqual([]);
  });

  it("attaches again when attach changes", () => {
    const first = recorder();
    const second = recorder();
    const { rerender } = render(<Probe attach={first.attach} />);
    rerender(<Probe attach={second.attach} />);
    expect(first.held).toEqual([]);
    expect(second.held).toEqual([screen.getByText("Text")]);
  });

  it("does nothing on a render that changes neither", () => {
    const { attach } = recorder();
    const { rerender } = render(<Probe attach={attach} />);
    rerender(<Probe attach={attach} />);
    expect(attach).toHaveBeenCalledTimes(1);
  });

  it("takes an attach that leaves nothing to undo", () => {
    const attach = vi.fn(() => undefined);
    const { rerender, unmount } = render(<Probe attach={attach} />);
    rerender(<Probe as="h2" attach={attach} />);
    unmount();
    expect(attach).toHaveBeenCalledTimes(2);
  });
});
