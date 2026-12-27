import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { frames } from "../../test/frames.js";
import { type UseHashOptions, useHash } from "./use-hash.js";

let setHash: ReturnType<typeof useHash>[1];
const seen: string[] = [];

function Hash(options: UseHashOptions) {
  const [hash, set] = useHash(options);
  setHash = set;
  seen.push(hash);
  return <output>{hash}</output>;
}

/** Sets state in the render that sees another address, as one that waits for something does. */
function Panel() {
  const [hash, set] = useHash();
  setHash = set;
  const [before, setBefore] = useState(hash);
  if (before !== hash) setBefore(hash);
  return <output>{hash || "closed"}</output>;
}

const shown = () => screen.getAllByRole("status").map((each) => each.textContent);
const set = (...args: Parameters<typeof setHash>) => act(() => setHash(...args));

beforeEach(() => {
  seen.length = 0;
  history.replaceState(null, "", "/faq?q=tea#returns");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("useHash", () => {
  it("has the hash in the first render, decoded and without its sign", () => {
    history.replaceState(null, "", "#caf%C3%A9%20au%20lait");
    render(<Hash />);
    expect(seen[0]).toBe("café au lait");
  });

  it("is the server value while hydrating, then the real one before anything is painted", () => {
    const root = document.body.appendChild(document.createElement("div"));
    root.innerHTML = renderToString(<Hash server="orders" />);
    expect(root.textContent).toBe("orders");
    seen.length = 0;
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    let app: Root | undefined;
    act(() => {
      app = hydrateRoot(root, <Hash server="orders" />);
    });
    expect(seen[0]).toBe("orders");
    expect(root.textContent).toBe("returns");
    expect(errors).not.toHaveBeenCalled();
    act(() => app?.unmount());
    root.remove();
  });

  it("sees that the address is what it was before, also where a render sets state", () => {
    history.replaceState(null, "", "/faq");
    render(<Panel />);
    set("new");
    expect(shown()).toEqual(["new"]);
    set(null);
    expect(shown()).toEqual(["closed"]);
  });

  it("writes in place, keeps the search part and the state of the entry, and tells every hook", () => {
    history.replaceState({ idx: 4, __NA: true }, "");
    render([<Hash key="a" />, <Hash key="b" />]);
    const entries = history.length;
    set("delivery");
    expect(shown()).toEqual(["delivery", "delivery"]);
    expect(location.pathname + location.search + location.hash).toBe("/faq?q=tea#delivery");
    expect(history.state).toEqual({ idx: 4 });
    expect(history.length).toBe(entries);
  });

  it("takes the sign away for null and for an empty text", () => {
    render(<Hash />);
    set(null);
    expect(location.href).toMatch(/\/faq\?q=tea$/);
    expect(shown()).toEqual([""]);
    set("a");
    set("");
    expect(location.href).toMatch(/\/faq\?q=tea$/);
  });

  it("writes nothing for the present value", () => {
    render(<Hash />);
    const push = vi.spyOn(history, "pushState");
    const replace = vi.spyOn(history, "replaceState");
    set("returns", { history: "push" });
    set("#returns");
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("goes back to the former value after a push", async () => {
    render(<Hash />);
    set("delivery", { history: "push" });
    expect(shown()).toEqual(["delivery"]);
    await act(async () => {
      const back = new Promise((resolve) =>
        window.addEventListener("popstate", resolve, { once: true }),
      );
      history.back();
      await back;
    });
    expect(shown()).toEqual(["returns"]);
  });

  it("brings any text back as it was, and doesn't throw for a broken escape", () => {
    history.replaceState(null, "", "#50%");
    render(<Hash />);
    expect(shown()).toEqual(["50%"]);
    for (const text of ["100%41", "a b/c?d#e", "straße", "one\ntwo"]) {
      set(text);
      expect(screen.getByRole("status").textContent).toBe(text);
    }
  });

  it("hears of a router's link in the next frame", async () => {
    render(
      <>
        <Hash />
        <button type="button" onClick={() => history.pushState(null, "", "#prices")}>
          Prices
        </button>
      </>,
    );
    fireEvent.click(screen.getByText("Prices"));
    await frames();
    expect(shown()).toEqual(["prices"]);
  });

  it("still changes what is shown when the browser refuses to write", () => {
    render([<Hash key="a" />, <Hash key="b" />]);
    vi.spyOn(history, "replaceState").mockImplementation(() => {
      throw new DOMException("Too many", "SecurityError");
    });
    set("delivery");
    expect(shown()).toEqual(["delivery", "delivery"]);
    vi.restoreAllMocks();
    set("returns");
    expect(shown()).toEqual(["returns", "returns"]);
  });
});
