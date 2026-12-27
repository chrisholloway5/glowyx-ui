import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useInstallPrompt } from "./use-install-prompt.js";

type Choice = { outcome: "accepted" | "dismissed" };

/**
 * The browser's own offer, put on the page as it does. The store belongs to the whole page and not
 * to one component, so the tests run in order and each one sends what it needs.
 */
const standalone = vi.hoisted(() => {
  const changes = new EventTarget();
  const list = {
    matches: false,
    media: "(display-mode: standalone)",
    addEventListener: (name: string, listen: (event: Event) => void) =>
      changes.addEventListener(name, listen),
    removeEventListener: (name: string, listen: (event: Event) => void) =>
      changes.removeEventListener(name, listen),
  };
  const stub = () => list;
  vi.stubGlobal("matchMedia", stub);
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: stub,
  });
  return { list, changes };
});

function offer(choice: Promise<Choice>) {
  const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
    platforms: readonly string[];
    userChoice: Promise<Choice>;
    prompt: () => Promise<void>;
  };
  event.platforms = ["windows", "chrome"];
  event.userChoice = choice;
  event.prompt = vi.fn(() => Promise.resolve());
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

/** An answer that comes when the test says so. */
function deferred() {
  const box: { settle?: (outcome: Choice["outcome"]) => void } = {};
  const choice = new Promise<Choice>((resolve) => {
    box.settle = (outcome) => resolve({ outcome });
  });
  return { choice, settle: (outcome: Choice["outcome"]) => box.settle?.(outcome) };
}

function Probe() {
  const { status } = useInstallPrompt();
  return <output>{status}</output>;
}

const accepted = () => Promise.resolve({ outcome: "accepted" } as Choice);
const refused = () => Promise.resolve({ outcome: "dismissed" } as Choice);

afterEach(() => {
  standalone.list.matches = false;
});

describe("useInstallPrompt", () => {
  it("is unavailable on a server and before an event", async () => {
    expect(renderToString(<Probe />)).toContain(">unavailable<");
    const { result } = renderHook(() => useInstallPrompt());
    expect(result.current.status).toBe("unavailable");
    await expect(result.current.install()).resolves.toBe(false);
  });

  it("is ready when the offer came before the component", () => {
    offer(accepted());
    const { result } = renderHook(() => useInstallPrompt(), { wrapper: StrictMode });
    expect(result.current.status).toBe("ready");
  });

  it("holds the browser's own bar back only while a component uses it", () => {
    expect(offer(accepted()).defaultPrevented).toBe(false);
    const { unmount } = renderHook(() => useInstallPrompt(), { wrapper: StrictMode });
    expect(offer(accepted()).defaultPrevented).toBe(true);
    unmount();
    expect(offer(accepted()).defaultPrevented).toBe(false);
  });

  it("asks, and says whether the person accepted", async () => {
    const wait = deferred();
    const event = offer(wait.choice);
    const { result } = renderHook(() => useInstallPrompt());

    let asking: Promise<boolean> | undefined;
    act(() => {
      asking = result.current.install();
    });
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("asking");

    await act(async () => {
      wait.settle("accepted");
      expect(await asking).toBe(true);
    });
    expect(result.current.status).toBe("installed");
  });

  it("keeps the offer when it was asked outside of a press", async () => {
    const event = offer(accepted());
    const refuse = () => Promise.reject(new DOMException("Not from a press", "NotAllowedError"));
    event.prompt = vi.fn(refuse);
    const { result } = renderHook(() => useInstallPrompt());
    await act(async () => {
      expect(await result.current.install()).toBe(false);
    });
    expect(result.current.status).toBe("ready");

    event.prompt = vi.fn(() => Promise.resolve());
    await act(async () => {
      expect(await result.current.install()).toBe(true);
    });
    expect(result.current.status).toBe("installed");
  });

  it("gives an offer up that the browser has taken back", async () => {
    const event = offer(accepted());
    event.prompt = vi.fn(() => {
      throw new DOMException("Only once", "InvalidStateError");
    });
    const { result } = renderHook(() => useInstallPrompt());
    await act(async () => {
      expect(await result.current.install()).toBe(false);
    });
    expect(result.current.status).toBe("unavailable");
  });

  it("is unavailable after a no, until the browser sends another offer", async () => {
    const event = offer(refused());
    const { result } = renderHook(() => useInstallPrompt());

    await act(async () => {
      expect(await result.current.install()).toBe(false);
    });
    expect(result.current.status).toBe("unavailable");

    // The offer is spent: asking again does nothing at all.
    await expect(result.current.install()).resolves.toBe(false);
    expect(event.prompt).toHaveBeenCalledTimes(1);

    const next = offer(accepted());
    expect(result.current.status).toBe("ready");
    await act(async () => {
      expect(await result.current.install()).toBe(true);
    });
    expect(next.prompt).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("installed");
  });

  it("asks once when two calls come at once, and gives them the same answer", async () => {
    const wait = deferred();
    const event = offer(wait.choice);
    const { result } = renderHook(() => useInstallPrompt());

    const calls: Array<Promise<boolean>> = [];
    act(() => {
      calls.push(result.current.install(), result.current.install());
    });
    const [first, second] = calls;
    expect(first).toBe(second);
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("asking");

    await act(async () => {
      wait.settle("dismissed");
      expect(await first).toBe(false);
      expect(await second).toBe(false);
    });
    expect(result.current.status).toBe("unavailable");
  });

  it("keeps a newer offer when an older answer comes late", async () => {
    const wait = deferred();
    offer(wait.choice);
    const { result } = renderHook(() => useInstallPrompt());

    let asking: Promise<boolean> | undefined;
    act(() => {
      asking = result.current.install();
    });
    offer(accepted());
    expect(result.current.status).toBe("ready");

    await act(async () => {
      wait.settle("accepted");
      expect(await asking).toBe(true);
    });
    // The late answer is about the offer that is gone, not about the new one.
    expect(result.current.status).toBe("ready");
  });

  it("says installed after appinstalled", () => {
    offer(accepted());
    const { result } = renderHook(() => useInstallPrompt());
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(result.current.status).toBe("installed");
  });

  it("says installed when the page runs in its own window", () => {
    const { result } = renderHook(() => useInstallPrompt());
    standalone.list.matches = true;
    act(() => {
      standalone.changes.dispatchEvent(new Event("change"));
    });
    expect(result.current.status).toBe("installed");

    // Moved back to a tab, the app is still there.
    standalone.list.matches = false;
    act(() => {
      standalone.changes.dispatchEvent(new Event("change"));
    });
    expect(result.current.status).toBe("installed");
  });

  it("is one store for every component on the page", () => {
    offer(accepted());
    const first = renderHook(() => useInstallPrompt());
    const second = renderHook(() => useInstallPrompt());
    expect(first.result.current.status).toBe("ready");
    expect(second.result.current.status).toBe("ready");

    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(first.result.current.status).toBe("installed");
    expect(second.result.current.status).toBe("installed");
  });

  it("leaves nothing of its own behind when the component goes", async () => {
    const wait = deferred();
    offer(wait.choice);
    const { result, unmount } = renderHook(() => useInstallPrompt());

    let asking: Promise<boolean> | undefined;
    act(() => {
      asking = result.current.install();
    });
    unmount();

    // The answer still settles, and the store still moves on for whoever comes next.
    await act(async () => {
      wait.settle("dismissed");
      expect(await asking).toBe(false);
    });
    const next = renderHook(() => useInstallPrompt());
    expect(next.result.current.status).toBe("unavailable");
  });
});
