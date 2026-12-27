import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type UseScriptOptions, useScript } from "./use-script.js";

/** Each test asks for its own address, for what is known of one stays beside the page. */
let count = 0;
const nextSrc = () => `/widget-${++count}.js`;

const tags = (src: string) => document.querySelectorAll(`script[src="${src}"]`);

function fire(src: string, event: string) {
  const tag = tags(src)[0];
  if (!tag) throw new Error(`No tag for ${src}`);
  act(() => {
    tag.dispatchEvent(new Event(event));
  });
}

function Widget({ src, ...options }: UseScriptOptions & { src: string | null }) {
  const status = useScript(src, options);
  return <output>{status}</output>;
}

afterEach(() => {
  for (const tag of document.querySelectorAll("script")) tag.remove();
  vi.useRealTimers();
});

describe("useScript", () => {
  it("says loading on a server, and idle for null", () => {
    expect(renderToString(<Widget src="/a.js" />)).toContain(">loading<");
    expect(renderToString(<Widget src={null} />)).toContain(">idle<");
  });

  it("makes one tag for two components that need the same script", () => {
    const src = nextSrc();
    const first = renderHook(() => useScript(src));
    const second = renderHook(() => useScript(src));
    expect(tags(src)).toHaveLength(1);
    expect(first.result.current).toBe("loading");
    fire(src, "load");
    expect(first.result.current).toBe("ready");
    expect(second.result.current).toBe("ready");
  });

  it("makes a component that mounts later ready at once", () => {
    const src = nextSrc();
    renderHook(() => useScript(src));
    fire(src, "load");
    const second = renderHook(() => useScript(src));
    expect(second.result.current).toBe("ready");
    expect(tags(src)).toHaveLength(1);
  });

  it("uses a tag that was already in the page", () => {
    const src = nextSrc();
    const tag = document.createElement("script");
    tag.src = src;
    document.head.append(tag);
    const { result } = renderHook(() => useScript(src));
    expect(result.current).toBe("loading");
    expect(tags(src)).toHaveLength(1);
    act(() => {
      tag.dispatchEvent(new Event("load"));
    });
    expect(result.current).toBe("ready");
  });

  it("takes a tag of the page for ready whose load event has passed", () => {
    const src = nextSrc();
    const tag = document.createElement("script");
    tag.src = src;
    document.head.append(tag);
    const asked = vi
      .spyOn(performance, "getEntriesByName")
      .mockImplementation((name) => (name === tag.src ? [{} as PerformanceEntry] : []));
    const { result } = renderHook(() => useScript(src));
    expect(result.current).toBe("ready");
    asked.mockRestore();
  });

  it("loads a module as one", () => {
    const src = nextSrc();
    renderHook(() => useScript(src, { module: true }));
    expect(tags(src)[0]).toHaveAttribute("type", "module");
  });

  it("tries again on the next mount after an error", () => {
    const src = nextSrc();
    const first = renderHook(() => useScript(src));
    fire(src, "error");
    expect(first.result.current).toBe("error");
    // The broken tag is taken away, so that mounting again tries again.
    expect(tags(src)).toHaveLength(0);
    first.unmount();
    const second = renderHook(() => useScript(src));
    expect(second.result.current).toBe("loading");
    expect(tags(src)).toHaveLength(1);
  });

  it("loads nothing without an address", () => {
    const { result, rerender } = renderHook(({ src }: { src: string | null }) => useScript(src), {
      initialProps: { src: null as string | null },
    });
    expect(result.current).toBe("idle");
    expect(document.querySelectorAll("script")).toHaveLength(0);
    const src = nextSrc();
    rerender({ src });
    expect(result.current).toBe("loading");
    expect(tags(src)).toHaveLength(1);
    // Taking the address away stops nothing that has run: the tag stays.
    rerender({ src: null });
    expect(result.current).toBe("idle");
    expect(tags(src)).toHaveLength(1);
  });

  it("waits for isReady after the script has loaded", () => {
    vi.useFakeTimers();
    const src = nextSrc();
    let ready = false;
    const { result } = renderHook(() => useScript(src, { isReady: () => ready }));
    expect(result.current).toBe("loading");
    fire(src, "load");
    expect(result.current).toBe("loading");
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current).toBe("loading");
    ready = true;
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current).toBe("ready");
  });

  it("takes an isReady that throws for not yet", () => {
    vi.useFakeTimers();
    const src = nextSrc();
    const shop: { maps?: { ready: boolean } } = {};
    const { result } = renderHook(() =>
      // As people write it, before `maps` is there.
      useScript(src, { isReady: () => (shop.maps as { ready: boolean }).ready }),
    );
    fire(src, "load");
    expect(result.current).toBe("loading");
    shop.maps = { ready: true };
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current).toBe("ready");
  });

  it("agrees with the server's page though the script is there already", async () => {
    const src = nextSrc();
    renderHook(() => useScript(src));
    fire(src, "load");
    const page = document.createElement("div");
    // A server knows of no script.
    page.innerHTML = "<output>loading</output>";
    const onRecoverableError = vi.fn();
    const root = await act(async () =>
      hydrateRoot(page, <Widget src={src} />, { onRecoverableError }),
    );
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(page).toHaveTextContent("ready");
    act(() => root.unmount());
  });

  it("tells everybody when a failed script is tried again", () => {
    const src = nextSrc();
    const first = renderHook(() => useScript(src));
    fire(src, "error");
    renderHook(() => useScript(src));
    expect(first.result.current).toBe("loading");
    fire(src, "load");
    expect(first.result.current).toBe("ready");
  });

  it("knows a tag of the page by its whole address", () => {
    const src = nextSrc();
    const tag = document.createElement("script");
    tag.src = new URL(src, location.href).href;
    document.head.append(tag);
    renderHook(() => useScript(src));
    expect(document.scripts).toHaveLength(1);
  });

  it("ends in error when isReady never says yes", () => {
    vi.useFakeTimers();
    const src = nextSrc();
    const { result } = renderHook(() => useScript(src, { isReady: () => false }));
    // Slow to load: the ten seconds begin when it is there.
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    fire(src, "load");
    act(() => {
      vi.advanceTimersByTime(9_900);
    });
    expect(result.current).toBe("loading");
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe("error");
  });

  it("leaves the tag and its state when the component goes", () => {
    const src = nextSrc();
    const first = renderHook(() => useScript(src));
    first.unmount();
    expect(tags(src)).toHaveLength(1);
    fire(src, "load");
    // A later answer changes nothing of the gone component, and the next one is ready at once.
    const second = renderHook(() => useScript(src));
    expect(second.result.current).toBe("ready");
  });

  it("works in StrictMode, where effects run twice", () => {
    const src = nextSrc();
    const { result } = renderHook(() => useScript(src), { wrapper: StrictMode });
    expect(tags(src)).toHaveLength(1);
    fire(src, "load");
    expect(result.current).toBe("ready");
  });

  it("takes a new isReady in the middle of waiting", () => {
    vi.useFakeTimers();
    const src = nextSrc();
    const { result, rerender } = renderHook(
      ({ options }: { options: UseScriptOptions }) => useScript(src, options),
      { initialProps: { options: { isReady: () => false } as UseScriptOptions } },
    );
    fire(src, "load");
    rerender({ options: { isReady: () => true } });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current).toBe("ready");
  });

  it("keeps the first tag when the options change in the middle of loading", () => {
    const src = nextSrc();
    const { rerender } = renderHook(
      ({ options }: { options: UseScriptOptions }) => useScript(src, options),
      { initialProps: { options: { id: "first" } as UseScriptOptions } },
    );
    expect(tags(src)).toHaveLength(1);
    rerender({ options: { id: "second", attributes: { "data-site": "x" } } });
    expect(tags(src)).toHaveLength(1);
    expect(tags(src)[0]?.getAttribute("id")).toBe("first");
  });
});
