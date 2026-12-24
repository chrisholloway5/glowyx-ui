import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ThemeProvider,
  type ThemeProviderProps,
  type ThemeState,
  useTheme,
} from "./theme-provider.js";

const root = document.documentElement;
let deviceIsDark = false;
let tellDevice: (() => void)[] = [];
let theme: ThemeState;

function Reader() {
  theme = useTheme();
  return <p>{String(theme.mode)}</p>;
}
const app = (props: Omit<ThemeProviderProps, "children"> = {}) => (
  <StrictMode>
    <ThemeProvider {...props}>
      <Reader />
    </ThemeProvider>
  </StrictMode>
);
const classes = () => root.className.split(" ").filter(Boolean).sort().join(" ");
const settingsStored = () => JSON.parse(localStorage.getItem("theme-settings") ?? "null");

/** What another tab does. */
function elsewhere(key: string, value: string) {
  localStorage.setItem(key, value);
  act(() => void window.dispatchEvent(new StorageEvent("storage", { key, newValue: value })));
}

beforeEach(() => {
  deviceIsDark = false;
  tellDevice = [];
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    get matches() {
      return deviceIsDark;
    },
    addEventListener: (_: string, tell: () => void) => tellDevice.push(tell),
    removeEventListener: (_: string, tell: () => void) => {
      tellDevice = tellDevice.filter((each) => each !== tell);
    },
  }));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  root.removeAttribute("class");
  root.removeAttribute("style");
});

describe("mode", () => {
  it("follows the device while the page is open, until somebody chooses", () => {
    render(app());
    expect(theme).toMatchObject({ mode: "system", resolvedMode: "light", systemMode: "light" });
    expect(classes()).toBe("light");

    deviceIsDark = true;
    act(() => {
      for (const tell of tellDevice) tell();
    });
    expect(theme).toMatchObject({ mode: "system", resolvedMode: "dark", systemMode: "dark" });
    expect(classes()).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");

    act(() => theme.setMode("light"));
    expect(theme).toMatchObject({ mode: "light", resolvedMode: "light", systemMode: "dark" });
    expect(classes()).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("reads the plain word that a common theme package has left", () => {
    localStorage.setItem("theme", "dark");
    render(app());
    expect(theme.mode).toBe("dark");
    expect(classes()).toBe("dark");
  });

  it("says once what was asked for", () => {
    const onModeChange = vi.fn();
    render(app({ onModeChange, defaultMode: "light" }));
    act(() => theme.setMode("light"));
    expect(onModeChange).not.toHaveBeenCalled();
    act(() => theme.setMode("dark"));
    act(() => theme.reset());
    expect(onModeChange.mock.calls).toEqual([["dark"], ["light"]]);
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("changes only through the prop when it has one, and stores nothing", () => {
    const onModeChange = vi.fn();
    localStorage.setItem("theme", "light");
    const { rerender } = render(app({ mode: "dark", onModeChange }));
    act(() => theme.setMode("light"));
    expect(onModeChange).toHaveBeenCalledWith("light");
    expect(classes()).toBe("dark");
    rerender(app({ mode: "system", onModeChange }));
    expect(classes()).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(theme.mode).toBe("system");
  });
});

describe("settings", () => {
  const props = {
    allowed: { theme: ["ink", "forest"] },
    defaultSettings: { theme: "ink", density: "compact" },
  } as const;

  it("stores only what was chosen, so that a new default reaches the others", () => {
    const { unmount } = render(app(props));
    expect(theme.settings).toEqual({ theme: "ink", density: "compact" });
    act(() => {
      theme.setSettings({ theme: "theme-forest" });
      theme.setSettings({ corners: "pill" });
    });
    expect(theme.settings).toEqual({ theme: "forest", density: "compact", corners: "pill" });
    expect(classes()).toBe("corners-pill density-compact light theme-forest");
    expect(settingsStored()).toEqual({ theme: "forest", corners: "pill" });

    unmount();
    render(app({ ...props, defaultSettings: { density: "touch" } }));
    expect(classes()).toBe("corners-pill density-touch light theme-forest");

    act(() => theme.setSettings({ theme: undefined }));
    expect(theme.settings).toEqual({ density: "touch", corners: "pill" });
    act(() => theme.reset());
    expect(classes()).toBe("density-touch light");
    expect(settingsStored()).toBeNull();
  });

  it("ignores a stored name that isn't in the lists, and says so to a developer who sets one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem("theme", "x onload=alert");
    localStorage.setItem("theme-settings", '{"theme":"evil","brand":"beige","corners":"square"}');
    render(app(props));
    expect(theme.mode).toBe("system");
    expect(classes()).toBe("corners-square density-compact light theme-ink");
    expect(warn).not.toHaveBeenCalled();
    act(() => theme.setSettings({ theme: "dusk" }));
    expect(classes()).toBe("corners-square density-compact light theme-ink");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('theme: "dusk"');
  });

  it("changes only through the prop when it has one, two changes in one event together", () => {
    const onSettingsChange = vi.fn();
    render(app({ settings: { theme: "ink" }, onSettingsChange }));
    act(() => {
      theme.setSettings({ corners: "pill" });
      theme.setSettings({ density: "touch" });
    });
    expect(onSettingsChange).toHaveBeenLastCalledWith({
      theme: "ink",
      corners: "pill",
      density: "touch",
    });
    expect(classes()).toBe("light theme-ink");
    expect(settingsStored()).toBeNull();
  });
});

describe("the page", () => {
  it("brings this tab along when another one changes, mode and settings", () => {
    render(app());
    elsewhere("theme", "dark");
    elsewhere("theme-settings", '{"corners":"square"}');
    expect(classes()).toBe("corners-square dark");
    expect(theme.settings).toEqual({ corners: "square" });
  });

  it("leaves the classes of others, and takes over those of the script", () => {
    root.className = "font-inter density-touch light theme-ink";
    localStorage.setItem("theme-settings", '{"theme":"forest"}');
    render(app({ allowed: { theme: ["ink", "forest"] } }));
    act(() => theme.setMode("dark"));
    expect(classes()).toBe("dark density-touch font-inter theme-forest");
    act(() => theme.reset());
    expect(classes()).toBe("density-touch font-inter light");
  });

  it("works for the visit when the storage throws", () => {
    for (const method of ["getItem", "setItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error("SecurityError");
      });
    }
    render(app({ storageKey: "blocked" }));
    act(() => {
      theme.setMode("dark");
      theme.setSettings({ corners: "pill" });
    });
    expect(classes()).toBe("corners-pill dark");
    act(() => theme.reset());
    expect(classes()).toBe("light");
  });

  it("keeps a cookie when it is asked to, and nothing with none", () => {
    render(app({ storage: "cookie", storageKey: "look" }));
    act(() => {
      theme.setMode("dark");
      theme.setSettings({ corners: "pill" });
    });
    expect(document.cookie).toContain("look=dark");
    expect(document.cookie).toContain(`look-settings=${encodeURIComponent('{"corners":"pill"}')}`);
    act(() => theme.reset());
    expect(document.cookie).not.toContain("look");
  });

  it("keeps nothing with no storage", () => {
    render(app({ storage: "none" }));
    act(() => theme.setMode("dark"));
    expect(classes()).toBe("dark");
    expect(localStorage).toHaveLength(0);
  });

  it("is left alone with applyTo none, inside another provider too", () => {
    render(
      <ThemeProvider defaultMode="light">
        <ThemeProvider applyTo="none" storage="none" defaultMode="dark">
          <Reader />
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(theme.resolvedMode).toBe("dark");
    expect(classes()).toBe("light");
  });

  it("gives a phone's bar the page's background", () => {
    root.style.setProperty("--background", " white ");
    const { rerender } = render(app({ themeColor: true }));
    const meta = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    expect(meta()?.content).toBe("white");
    root.style.setProperty("--background", "black");
    act(() => theme.setMode("dark"));
    expect(meta()?.content).toBe("black");
    rerender(app());
    expect(meta()).toBeNull();
  });
});

describe("a forced mode", () => {
  it("wins, stores nothing and leaves setMode without effect", () => {
    const onModeChange = vi.fn();
    localStorage.setItem("theme", "light");
    render(app({ forcedMode: "dark", onModeChange }));
    expect(theme).toMatchObject({ mode: "light", resolvedMode: "dark", forcedMode: "dark" });
    act(() => theme.setMode("system"));
    expect(classes()).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(onModeChange).not.toHaveBeenCalled();
  });

  it("holds as long as a provider inside is there, the innermost first", () => {
    const page = (outer: "dark" | null, inner: "light" | null) => (
      <ThemeProvider defaultMode="light">
        {outer && (
          <ThemeProvider forcedMode={outer}>
            <Reader />
            {inner && <ThemeProvider forcedMode={inner} />}
          </ThemeProvider>
        )}
      </ThemeProvider>
    );
    const { rerender } = render(page(null, null));
    rerender(page("dark", null));
    expect(classes()).toBe("dark");
    expect(theme).toMatchObject({ mode: "light", resolvedMode: "dark", forcedMode: "dark" });
    rerender(page("dark", "light"));
    expect(classes()).toBe("light");
    rerender(page("dark", null));
    expect(classes()).toBe("dark");
    rerender(page(null, null));
    expect(classes()).toBe("light");
  });
});

it("knows nothing on a server, and hydrates without a difference", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.setItem("theme", "dark");
  const box = document.createElement("div");
  box.innerHTML = renderToString(app());
  expect(box.textContent).toBe("undefined");
  expect(theme).toMatchObject({ mode: undefined, resolvedMode: undefined, systemMode: undefined });
  document.body.append(box);
  let page: Root | undefined;
  act(() => {
    page = hydrateRoot(box, app());
  });
  expect(box.textContent).toBe("dark");
  expect(error).not.toHaveBeenCalled();
  act(() => page?.unmount());
  box.remove();
});

it("stays on html when the app writes a class of its own there anew", () => {
  // As a layout does that takes the classes from the cookie, or a font for the language.
  const layout = (className: string) => (
    <html lang="en" className={className} suppressHydrationWarning>
      <head />
      <body>
        <ThemeProvider storage="none">
          <Reader />
        </ThemeProvider>
      </body>
    </html>
  );
  deviceIsDark = true;
  root.className = "light";
  root.innerHTML = renderToString(layout("light")).replace(/^<html[^>]*>|<\/html>$/g, "");
  let page: Root | undefined;
  act(() => {
    page = hydrateRoot(document, layout("light"));
  });
  expect(classes()).toBe("dark");
  act(() => page?.render(layout("font-greek")));
  expect(classes()).toBe("dark font-greek");
  expect(root.style.colorScheme).toBe("dark");
  act(() => page?.unmount());
  // React 18 takes these away as well.
  if (!document.documentElement) document.append(root);
  if (!document.body) root.append(document.createElement("head"), document.createElement("body"));
});

it("says what to add when there is no provider", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<Reader />)).toThrow("useTheme needs a <ThemeProvider>");
  expect(screen.queryByText("system")).toBeNull();
});
