import { act, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "./use-media-query.js";

const WIDE = "(min-width: 48rem)";
const TOUCH = "(pointer: coarse)";

/** A window whose answers a test sets. */
function stubMedia(answers: Record<string, boolean>) {
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return answers[query] ?? false;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
  return {
    listeners,
    set(query: string, matches: boolean) {
      answers[query] = matches;
      act(() => {
        for (const listener of [...listeners]) listener();
      });
    },
  };
}

/** What each render was told, in order. */
let told: boolean[] = [];
function Answer({ query = WIDE, server }: { query?: string; server?: boolean | undefined }) {
  const matches = useMediaQuery(query, { server });
  told.push(matches);
  return <p>{matches ? "yes" : "no"}</p>;
}

function Page() {
  const [open, setOpen] = useState(false);
  return open ? (
    <Answer />
  ) : (
    <button type="button" onClick={() => setOpen(true)}>
      Open
    </button>
  );
}

afterEach(() => {
  told = [];
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("useMediaQuery", () => {
  it("follows the answer", () => {
    const media = stubMedia({ [WIDE]: false });
    render(<Answer />);
    expect(screen.getByText("no")).toBeInTheDocument();
    media.set(WIDE, true);
    expect(screen.getByText("yes")).toBeInTheDocument();
    media.set(WIDE, false);
    expect(screen.getByText("no")).toBeInTheDocument();
  });

  it.each([
    [undefined, "no", [false, true]],
    [true, "yes", [true]],
  ] as const)("begins with server's %s and hydrates without a mismatch", (server, first, after) => {
    stubMedia({ [WIDE]: true });
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<Answer server={server} />);
    expect(box).toHaveTextContent(first);
    told = [];
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(box, <Answer server={server} />);
    });
    expect(box).toHaveTextContent("yes");
    expect(told).toEqual(after);
    expect(complaint).not.toHaveBeenCalled();
    complaint.mockRestore();
    act(() => root?.unmount());
  });

  it("is right in the first render of a component that comes later", () => {
    stubMedia({ [WIDE]: true });
    render(<Page />);
    act(() => screen.getByRole("button").click());
    expect(told).toEqual([true]);
  });

  it("answers for another query in the same render", () => {
    const media = stubMedia({ [WIDE]: true, [TOUCH]: false });
    const { rerender } = render(<Answer query={WIDE} />);
    rerender(<Answer query={TOUCH} />);
    expect(told).toEqual([true, false]);
    media.set(TOUCH, true);
    expect(screen.getByText("yes")).toBeInTheDocument();
  });

  it("is false without matchMedia", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(renderHook(() => useMediaQuery(WIDE, { server: true })).result.current).toBe(false);
  });

  it("shares one listener and leaves none", () => {
    const media = stubMedia({ [WIDE]: true });
    const first = render(<Answer />);
    const second = render(<Answer />);
    expect(media.listeners.size).toBe(1);
    first.unmount();
    expect(media.listeners.size).toBe(1);
    second.unmount();
    expect(media.listeners.size).toBe(0);
  });
});
