"use client";

import {
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { cookieText } from "../../lib/remembered.js";
import {
  type AllowedValues,
  allowedValues,
  countingSettings,
  parseMode,
  parseSettings,
  settingsKey,
  type ThemeMode,
  type ThemeScriptOptions,
} from "../../lib/theme-script.js";
import { type ThemeSettings, themeClasses } from "../../lib/theme-settings.js";

export interface ThemeState {
  /**
   * What the person chose, or the default. `undefined` on a server and until hydration is over, unless
   * your app gives the provider its `mode`.
   */
  mode: ThemeMode | undefined;
  /** The mode one sees: `mode`, with the device's answer for `"system"`. `undefined` until it is known. */
  resolvedMode: "light" | "dark" | undefined;
  /** What the device asks for. `undefined` on a server and until hydration is over. */
  systemMode: "light" | "dark" | undefined;
  /** The mode that this page has, whatever the person chose: `setMode` then does nothing. */
  forcedMode: "light" | "dark" | undefined;
  /** The settings chosen, over the defaults. Until hydration is over, the defaults. */
  settings: ThemeSettings;
  setMode: (mode: ThemeMode) => void;
  /** Changes the settings it is given and leaves the rest. `undefined` takes one back to its default. */
  setSettings: (settings: ThemeSettings) => void;
  /** Forgets every choice: the defaults count again. */
  reset: () => void;
}

export interface ThemeProviderProps extends ThemeScriptOptions {
  /** The mode, when your app keeps it: then nothing is read or stored for it here. */
  mode?: ThemeMode | undefined;
  /** Called when `setMode` or `reset` asks for another mode. */
  onModeChange?: ((mode: ThemeMode) => void) | undefined;
  /** The settings, when your app keeps them: then nothing is read or stored for them here. */
  settings?: ThemeSettings | undefined;
  /** Called with all the settings when `setSettings` or `reset` asks for others. */
  onSettingsChange?: ((settings: ThemeSettings) => void) | undefined;
  /**
   * Lets the page's own transitions run while the look changes. Without it everything changes in one
   * frame, or each part would fade at a pace of its own. Default `false`.
   */
  transition?: boolean | undefined;
  /** Keeps a `<meta name="theme-color">` at the page's `--background`, for a phone's bar. Default `false`. */
  themeColor?: boolean | undefined;
  /**
   * `"none"` leaves `<html>` alone, for an app that is only a part of somebody's page: give what
   * `useTheme` says to a ThemeScope. Default `"page"`.
   */
  applyTo?: "page" | "none" | undefined;
  children?: ReactNode | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfDropped(key: string, value: unknown) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: ${key}: ${JSON.stringify(value)} is not in ThemeProvider's \`allowed\`, so it does nothing. Name it there, and in the options of the script in the head.`,
  );
}

/** One text in the browser's storage, for all the providers that read it. */
interface Cell {
  read: () => string | null;
  write: (text: string | null) => void;
  subscribe: (listener: () => void) => () => void;
}

/** Browsers keep a cookie for no longer than this: 400 days. */
const COOKIE_AGE = 34_560_000;

function createCell(storage: "local" | "cookie" | "none", key: string): Cell {
  /** What couldn't be stored, or shouldn't be: it lasts for this visit. */
  let unstored: string | null | undefined;
  const listeners = new Set<() => void>();
  const stored = () => {
    if (storage === "none") return null;
    try {
      return storage === "cookie" ? cookieText(document.cookie, key) : localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const store = (text: string | null) => {
    if (storage === "cookie") {
      // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in some browsers, and answers late.
      document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(text ?? "")}; path=/; max-age=${text === null ? 0 : COOKIE_AGE}; samesite=lax`;
    } else if (storage === "local") {
      if (text === null) localStorage.removeItem(key);
      else localStorage.setItem(key, text);
    }
  };
  const tell = () => {
    for (const listener of [...listeners]) listener();
  };
  const onStorage = (event: StorageEvent) => {
    // Without a key, all was cleared.
    if (event.key !== null && event.key !== key) return;
    unstored = undefined;
    tell();
  };
  return {
    read: () => (unstored === undefined ? stored() : unstored),
    write(text) {
      try {
        store(text);
      } catch {
        // Full, or forbidden.
      }
      // A cookie that isn't wanted is dropped without a word, so look.
      unstored = stored() === text ? undefined : text;
      tell();
    },
    subscribe(listener) {
      if (listeners.size === 0) {
        window.addEventListener("storage", onStorage);
        // No event tells of a cookie that another tab has set, nor a page kept for Back of anything.
        window.addEventListener("pageshow", tell);
        document.addEventListener("visibilitychange", tell);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("pageshow", tell);
        document.removeEventListener("visibilitychange", tell);
      };
    },
  };
}

const cells = new Map<string, Cell>();

/** What isn't stored belongs to one provider alone, on a server above all. */
function cellOf(storage: "local" | "cookie" | "none", key: string): Cell {
  if (storage === "none") return createCell(storage, key);
  const name = `${storage} ${key}`;
  const cell = cells.get(name) ?? createCell(storage, key);
  cells.set(name, cell);
  return cell;
}

const unknownYet = () => undefined;
const useText = (cell: Cell) =>
  useSyncExternalStore<string | null | undefined>(cell.subscribe, cell.read, unknownYet);

const same = (one: ThemeSettings, other: ThemeSettings) =>
  themeClasses(one).split(" ").sort().join() === themeClasses(other).split(" ").sort().join();

let stillFrame = 0;
let stillSheet: CSSStyleSheet | undefined;

/** Turns all transitions off until the page has been painted once. */
function holdTransitions() {
  // Not a style element: a strict content policy would refuse it.
  if (!document.adoptedStyleSheets || typeof CSSStyleSheet?.prototype.replaceSync !== "function") {
    return;
  }
  if (!stillSheet) {
    stillSheet = new CSSStyleSheet();
    stillSheet.replaceSync("*,::before,::after,::backdrop{transition:none!important}");
  }
  const sheet = stillSheet;
  const others = () => document.adoptedStyleSheets.filter((each) => each !== sheet);
  document.adoptedStyleSheets = [...others(), sheet];
  cancelAnimationFrame(stillFrame);
  stillFrame = requestAnimationFrame(() => {
    stillFrame = requestAnimationFrame(() => {
      document.adoptedStyleSheets = others();
    });
  });
}

interface Look {
  mode: "light" | "dark";
  settings: ThemeSettings;
  allowed: AllowedValues;
}

/**
 * Puts the classes on `<html>`. What it takes off is ours: the classes it put there before, and for a
 * setting that has a value now, the others of the same setting, which the script or the server wrote.
 */
function dressPage({ mode, settings, allowed }: Look, before: readonly string[], still: boolean) {
  const { classList, style } = document.documentElement;
  const wanted = themeClasses({ mode, ...settings }).split(" ");
  const rivals = Object.keys(settings).flatMap((key) =>
    settings[key as keyof ThemeSettings] === undefined
      ? []
      : (allowed[key] ?? []).map((value) => themeClasses({ [key]: value })),
  );
  const off = [...before, "light", "dark", ...rivals].filter(
    (name) => name && classList.contains(name) && !wanted.includes(name),
  );
  const on = wanted.filter((name) => !classList.contains(name));
  if (off.length + on.length > 0) {
    if (still) holdTransitions();
    classList.remove(...off);
    classList.add(...on);
  }
  style.colorScheme = mode;
  return wanted;
}

/** Before all others in the head, since a browser takes the first that fits. */
function writeThemeColor(on: boolean) {
  let meta = document.head.querySelector<HTMLMetaElement>("meta[data-glowyx-theme-color]");
  if (!on) {
    meta?.remove();
    return;
  }
  const page = getComputedStyle(document.documentElement);
  // The variable, not the body's colour: that one may be on its way in a transition.
  const color = page.getPropertyValue("--background").trim();
  if (!color) return;
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.dataset.glowyxThemeColor = "";
    document.head.prepend(meta);
  }
  meta.content = color;
}

interface Inside {
  state: ThemeState;
  /** Holds a mode until the function it gives is called. The innermost provider wins. */
  force: (mode: "light" | "dark", depth: number) => () => void;
  depth: number;
}

const ThemeContext = createContext<Inside | null>(null);

function Store({
  children,
  mode: givenMode,
  onModeChange,
  settings: givenSettings,
  onSettingsChange,
  storageKey = "theme",
  storage = "local",
  defaultMode = "system",
  forcedMode,
  defaultSettings,
  allowed: allowedNames,
  transition = false,
  themeColor = false,
  applyTo = "page",
}: ThemeProviderProps): ReactElement {
  // As text, because an object written in the render is another one each time.
  const rules = JSON.stringify({ defaultSettings, allowed: allowedNames });
  const { defaults, allowed } = useMemo(() => {
    const options: ThemeScriptOptions = JSON.parse(rules);
    return { defaults: options.defaultSettings ?? {}, allowed: allowedValues(options) };
  }, [rules]);
  const modeCell = useMemo(() => cellOf(storage, storageKey), [storage, storageKey]);
  const settingsCell = useMemo(
    () => cellOf(storage, settingsKey(storageKey)),
    [storage, storageKey],
  );

  const hydrated = useHydrated();
  const deviceIsDark = useMediaQuery("(prefers-color-scheme: dark)");
  const modeText = useText(modeCell);
  const settingsText = useText(settingsCell);
  const [forces, setForces] = useState<readonly { mode: "light" | "dark"; depth: number }[]>([]);

  const systemMode = hydrated ? (deviceIsDark ? "dark" : "light") : undefined;
  const mode = givenMode ?? (hydrated ? (parseMode(modeText) ?? defaultMode) : undefined);
  const held = forces.reduce<(typeof forces)[number] | undefined>(
    (best, each) => (best && best.depth > each.depth ? best : each),
    undefined,
  );
  const forced = held?.mode ?? forcedMode;
  const resolvedMode = forced ?? (mode === "system" ? systemMode : mode);
  const remembered = useMemo(
    () => ({ ...defaults, ...parseSettings(settingsText, allowed) }),
    [defaults, settingsText, allowed],
  );
  const settings = givenSettings ?? remembered;

  const applied = useRef<readonly string[]>([]);
  // Before the layout effects of everything inside, which may measure or read a colour.
  useInsertionEffect(() => {
    if (applyTo === "none" || !hydrated || !resolvedMode) return;
    const look = { mode: resolvedMode, settings, allowed };
    applied.current = dressPage(look, applied.current, !transition);
    writeThemeColor(themeColor);
  }, [applyTo, hydrated, resolvedMode, settings, allowed, transition, themeColor]);
  // An app that draws `<html>` itself writes the whole class anew when its own part of it changes, and
  // later in the commit than an effect above runs. So look once more after each render.
  useIsomorphicLayoutEffect(() => {
    if (applyTo === "none" || !hydrated || !resolvedMode) return;
    applied.current = dressPage(
      { mode: resolvedMode, settings, allowed },
      applied.current,
      !transition,
    );
  });

  /** What a controlled provider was asked for last: a second change in one event builds on it. */
  const asked = useRef<ThemeSettings | undefined>(undefined);
  const [, askOwner] = useState({});
  useInsertionEffect(() => {
    asked.current = undefined;
  });

  const changeMode = (next: ThemeMode, text: string | null) => {
    if (forced) return;
    const last = givenMode ?? parseMode(modeCell.read()) ?? defaultMode;
    if (givenMode === undefined) modeCell.write(text);
    if (next !== last) onModeChange?.(next);
  };
  const changeSettings = (change: (last: ThemeSettings) => ThemeSettings) => {
    if (givenSettings) {
      const last = asked.current ?? givenSettings;
      const next = change(last);
      asked.current = next;
      askOwner({});
      if (!same(last, next)) onSettingsChange?.(next);
      return;
    }
    const last = parseSettings(settingsCell.read(), allowed);
    const wanted = change(last);
    const next = countingSettings(wanted, allowed);
    for (const [key, value] of Object.entries(wanted)) {
      if (value !== undefined && !Object.hasOwn(next, key)) warnOfDropped(key, value);
    }
    settingsCell.write(Object.keys(next).length > 0 ? JSON.stringify(next) : null);
    const all = { ...defaults, ...next };
    if (!same({ ...defaults, ...last }, all)) onSettingsChange?.(all);
  };

  const setMode = useStableCallback((next: ThemeMode) => changeMode(next, next));
  const setSettings = useStableCallback((part: ThemeSettings) =>
    changeSettings((last) => ({ ...last, ...part })),
  );
  const reset = useStableCallback(() => {
    changeMode(defaultMode, null);
    changeSettings(() => (givenSettings ? defaults : {}));
  });
  const force = useStableCallback((wanted: "light" | "dark", depth: number) => {
    const entry = { mode: wanted, depth };
    setForces((all) => [...all, entry]);
    return () => setForces((all) => all.filter((each) => each !== entry));
  });

  const inside = useMemo(
    () => ({
      state: {
        mode,
        resolvedMode,
        systemMode,
        forcedMode: forced,
        settings,
        setMode,
        setSettings,
        reset,
      } as const,
      force,
      depth: 0,
    }),
    [mode, resolvedMode, systemMode, forced, settings, setMode, setSettings, reset, force],
  );
  return <ThemeContext.Provider value={inside}>{children}</ThemeContext.Provider>;
}

/** Inside another provider: only `forcedMode` counts, for as long as this part of the app is there. */
function Forced({
  outer,
  forcedMode,
  children,
}: Pick<ThemeProviderProps, "forcedMode" | "children"> & { outer: Inside }) {
  const { state, force } = outer;
  const depth = outer.depth + 1;
  useIsomorphicLayoutEffect(
    () => (forcedMode ? force(forcedMode, depth) : undefined),
    [force, forcedMode, depth],
  );
  const inside = useMemo(
    () => ({
      state: forcedMode ? { ...state, forcedMode, resolvedMode: forcedMode } : state,
      force,
      depth,
    }),
    [state, forcedMode, force, depth],
  );
  return <ThemeContext.Provider value={inside}>{children}</ThemeContext.Provider>;
}

/**
 * Remembers which mode, theme and other settings a person chose, and keeps their classes on `<html>`. Put
 * it round the app, and the script of the same options into the head, or the page flashes. It draws
 * nothing itself.
 *
 * One inside another only holds its `forcedMode`, for a page that is always dark. For a part of a page
 * there is Theme Scope.
 */
export function ThemeProvider(props: ThemeProviderProps): ReactElement {
  const outer = useContext(ThemeContext);
  if (outer && props.applyTo !== "none") {
    return (
      <Forced outer={outer} forcedMode={props.forcedMode}>
        {props.children}
      </Forced>
    );
  }
  return <Store {...props} />;
}

/** The mode and the settings of the ThemeProvider around, and what changes them. */
export function useTheme(): ThemeState {
  const inside = useContext(ThemeContext);
  if (!inside) {
    throw new Error(
      "Glowyx UI: useTheme needs a <ThemeProvider> round your app, in its root layout.",
    );
  }
  return inside.state;
}
