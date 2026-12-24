import { act, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useHydrated } from "./use-hydrated.js";

function Answer({ seen }: { seen?: (hydrated: boolean) => void }) {
  const hydrated = useHydrated();
  seen?.(hydrated);
  return <output>{String(hydrated)}</output>;
}

function Late({ seen }: { seen: (hydrated: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && <Answer seen={seen} />}
    </>
  );
}

async function hydrate(element: React.ReactElement) {
  const box = document.createElement("div");
  document.body.append(box);
  box.innerHTML = renderToString(element);
  const onRecoverableError = vi.fn();
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(box, element, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
  return () => {
    act(() => root.unmount());
    box.remove();
  };
}

describe("useHydrated", () => {
  it("is false on a server", () => {
    expect(renderToString(<Answer />)).toContain("false");
  });

  it("wakes a server's page up without a mismatch, then turns true", async () => {
    const seen = vi.fn();
    const leave = await hydrate(<Answer seen={seen} />);
    expect(screen.getByRole("status")).toHaveTextContent("true");
    // The server, the hydration, and one more.
    expect(seen.mock.calls.flat()).toEqual([false, false, true]);
    leave();
  });

  it("is true in the first render of a component that mounts later", async () => {
    const seen = vi.fn();
    const leave = await hydrate(<Late seen={seen} />);
    act(() => screen.getByRole("button").click());
    expect(seen.mock.calls).toEqual([[true]]);
    leave();
  });

  it("renders an app without a server once", () => {
    const seen = vi.fn();
    render(<Answer seen={seen} />);
    expect(seen.mock.calls).toEqual([[true]]);
  });

  it("holds under StrictMode", async () => {
    const leave = await hydrate(
      <StrictMode>
        <Answer />
      </StrictMode>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("true");
    leave();
  });
});
