import { act, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePlatform } from "./use-platform.js";

const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const MACOS =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const LINUX =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const CHROMEBOOK =
  "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const ROBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function stubNavigator({
  userAgent,
  platform,
  maxTouchPoints = 0,
}: {
  userAgent: string;
  platform?: string | undefined;
  maxTouchPoints?: number | undefined;
}) {
  Object.defineProperty(navigator, "userAgent", { value: userAgent, configurable: true });
  Object.defineProperty(navigator, "maxTouchPoints", { value: maxTouchPoints, configurable: true });
  Object.defineProperty(navigator, "userAgentData", {
    value: platform === undefined ? undefined : { platform },
    configurable: true,
  });
}

afterEach(() => {
  stubNavigator({ userAgent: ROBOT });
});

function Answer({ server }: { server?: string | undefined }) {
  const platform = usePlatform(server === undefined ? undefined : { server });
  return (
    <output>
      {String(platform.system)}:{String(platform.isApple)}:{String(platform.isMobile)}
    </output>
  );
}

/** The page as text, without React's separators between text nodes. */
function html(element: React.ReactElement): string {
  return renderToString(element).replace(/<!-- -->/g, "");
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

describe("usePlatform", () => {
  it("names each system the browser says it is", () => {
    const rows = [
      [WINDOWS, "windows", false, false],
      [MACOS, "macos", true, false],
      [LINUX, "linux", false, false],
      [CHROMEBOOK, "chromeos", false, false],
      [ANDROID, "android", false, true],
      [IPHONE, "ios", true, true],
    ] as const;
    for (const [userAgent, system, isApple, isMobile] of rows) {
      stubNavigator({ userAgent });
      const { result, unmount } = renderHook(() => usePlatform());
      expect(result.current).toEqual({ system, isApple, isMobile });
      unmount();
    }
  });

  it("takes an iPad that says it is a Mac for iOS, and a Mac with a touch bar for macOS", () => {
    stubNavigator({ userAgent: MACOS, maxTouchPoints: 5 });
    const pad = renderHook(() => usePlatform());
    expect(pad.result.current).toEqual({
      system: "ios",
      isApple: true,
      isMobile: true,
    });
    pad.unmount();

    stubNavigator({ userAgent: MACOS, maxTouchPoints: 0 });
    const mac = renderHook(() => usePlatform());
    expect(mac.result.current).toEqual({
      system: "macos",
      isApple: true,
      isMobile: false,
    });
    mac.unmount();
  });

  it("takes userAgentData before the user agent", () => {
    stubNavigator({ userAgent: MACOS, platform: "Windows" });
    const windows = renderHook(() => usePlatform());
    expect(windows.result.current.system).toBe("windows");
    windows.unmount();

    stubNavigator({ userAgent: WINDOWS, platform: "Chrome OS" });
    const chromebook = renderHook(() => usePlatform());
    expect(chromebook.result.current.system).toBe("chromeos");
    chromebook.unmount();
  });

  it("says nothing on a server, then the answer of the browser", async () => {
    stubNavigator({ userAgent: WINDOWS });
    expect(html(<Answer />)).toContain("null:false:false");
    const leave = await hydrate(<Answer />);
    expect(screen.getByRole("status")).toHaveTextContent("windows:false:false");
    leave();
  });

  it("starts with what `server` says, and takes the browser's answer after waking up", async () => {
    stubNavigator({ userAgent: WINDOWS });
    expect(html(<Answer server="windows" />)).toContain("windows:false:false");
    expect(html(<Answer server={ANDROID} />)).toContain("android:false:true");
    const leave = await hydrate(<Answer server="windows" />);
    expect(screen.getByRole("status")).toHaveTextContent("windows:false:false");
    leave();
  });

  it("goes by the user agent when the browser names no system it knows", () => {
    for (const platform of ["", "Unknown", "constructor"]) {
      stubNavigator({ userAgent: LINUX, platform });
      const { result, unmount } = renderHook(() => usePlatform());
      expect(result.current.system).toBe("linux");
      unmount();
    }
  });

  it("gives the same object at each render", () => {
    stubNavigator({ userAgent: WINDOWS });
    const { result, rerender, unmount } = renderHook(() => usePlatform());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    unmount();

    const second = renderHook(() => usePlatform());
    expect(second.result.current).toBe(first);
    second.unmount();
  });

  it("holds under StrictMode", async () => {
    stubNavigator({ userAgent: MACOS });
    const leave = await hydrate(
      <StrictMode>
        <Answer />
      </StrictMode>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("macos:true:false");
    leave();
  });
});
