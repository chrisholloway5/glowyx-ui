"use client";

import { cn } from "cn";
import { Button, buttonVariants, toast } from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ThemeValues } from "../content/theme-css.ts";
import { makerFonts } from "../generated/maker-fonts";
import { PageHeader } from "../site/prose";
import {
  keepVisit,
  keptIn,
  loadFonts,
  previewFonts,
  previewTheme,
  useVisitFonts,
  useVisitTheme,
  type VisitTheme,
} from "../site/theme/apply";
import { Controls } from "./controls";
import { CssOutput } from "./css-output";
import { type LoadedStart, makeTheme, themeOf } from "./make-theme.ts";
import {
  defaultSettings,
  fromQuery,
  sameSettings,
  settingsOf,
  startOf,
  type ThemeSettings,
  toQuery,
} from "./settings.ts";
import { arrive, change, keep, leadsBack, reset, type Shown } from "./shown.ts";
import { loadStart } from "./theme-from.ts";
import { useRootHeight } from "./use-root-height.ts";
import { useSettled } from "./use-settled.ts";

const fontIds: ReadonlySet<string> = new Set(makerFonts.map(({ id }) => id));
const CUSTOM = "custom:";

/** What the settings name and this site has in files. */
interface Parts {
  start: LoadedStart | undefined;
  fonts: VisitTheme | undefined;
}
interface Maker extends Parts {
  shown: Shown;
}

async function partsOf({ from, font }: ThemeSettings): Promise<Parts> {
  const [start, fonts] = await Promise.all([
    loadStart(from),
    font === defaultSettings.font ? undefined : loadFonts(font),
  ]);
  return { start, fonts };
}

/** The settings of what the visitor has kept for the whole site, from here or from the gallery. */
function keptSettings(): ThemeSettings | undefined {
  const theme = keptIn("theme");
  const fonts = keptIn("fonts");
  const start = startOf(theme?.id ?? "");
  // A font for code or for headlines isn't one of the maker's: it stays, whatever is chosen here.
  const font = fonts && fontIds.has(fonts.id) ? fonts.id : defaultSettings.font;
  const made = theme?.id.startsWith(CUSTOM)
    ? fromQuery(theme.id.slice(CUSTOM.length))
    : start
      ? settingsOf(start)
      : defaultSettings;
  const settings = { ...made, font };
  return sameSettings(settings, defaultSettings) ? undefined : settings;
}

/** The visitor's font that the maker doesn't know. */
const otherFont = (): VisitTheme | null => {
  const kept = keptIn("fonts");
  return kept && !fontIds.has(kept.id) ? kept : null;
};

/** Reads the address. By itself, because the page would be left out of the static HTML with it. */
function Address({ onArrive }: { onArrive: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => onArrive(search), [search, onArrive]);
  return null;
}

/** The theme maker: the controls, the preview it is given beside them, and the CSS below. */
export function Customiser({ children }: { children: ReactNode }) {
  const [{ shown, start, fonts }, setMaker] = useState<Maker>({
    shown: arrive(defaultSettings, undefined),
    start: undefined,
    fonts: undefined,
  });
  /** Not until the address has been read: a kept theme is on the page already, and must not go for a moment. */
  const [ready, setReady] = useState(false);
  const [fieldKey, setFieldKey] = useState(0);
  /** What the latest press wants, for a second one that comes while the first is being fetched. */
  const wanted = useRef(shown);
  const parts = useRef<Parts>({ start, fonts });
  /** The settings that the address has. */
  const written = useRef<ThemeSettings>(undefined);
  const { settings } = shown;

  /** Shows what a step leads to. What it needs in files comes first, so that nothing half made is seen. */
  const go = useCallback(async (next: Shown): Promise<boolean> => {
    const before = wanted.current;
    wanted.current = next;
    const { from, font } = next.settings;
    if (from !== before.settings.from || font !== before.settings.font) {
      try {
        const found = await partsOf(next.settings);
        if (wanted.current !== next) return false;
        parts.current = found;
      } catch {
        if (wanted.current === next) wanted.current = before;
        toast.error("That couldn't be loaded. Check your connection and try again.");
        return false;
      }
    }
    setMaker({ shown: next, ...parts.current });
    return true;
  }, []);

  const onArrive = useCallback(
    (search: string) => {
      const linked = fromQuery(search, fontIds);
      if (written.current && sameSettings(linked, written.current)) return;
      const again = written.current !== undefined;
      written.current = linked;
      void go(arrive(linked, keptSettings())).then(() => setReady(true));
      // Somebody may be in the field already when the page arrives, and would lose their place.
      if (again) setFieldKey((key) => key + 1);
    },
    [go],
  );

  /** Keeps it for every page, or takes it off. `false`: this browser stores nothing. */
  const store = useCallback((now: ThemeSettings | undefined) => {
    const { start: from, fonts: worn } = parts.current;
    return keepVisit(now ? themeOf(now, from) : null, (now && worn) ?? (now ? otherFont() : null));
  }, []);

  const theme = useMemo(
    () => makeTheme(settings.brand, start?.values),
    [settings.brand, start?.values],
  );

  useEffect(() => {
    if (!ready) return;
    previewTheme(themeOf(settings, start));
    previewFonts(fonts ?? otherFont() ?? "page");
  }, [settings, start, fonts, ready]);
  useEffect(
    () => () => {
      previewTheme(null);
      previewFonts(null);
    },
    [],
  );

  const write = useCallback((now: ThemeSettings) => {
    written.current = now;
    history.replaceState(null, "", `${location.pathname}${toQuery(now)}${location.hash}`);
  }, []);

  // A moment after the last change: browsers limit how often a page may rewrite its address. The kept
  // theme is written with it, so that a reload in between never finds your own theme as somebody's link.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      write(settings);
      if (shown.on && !store(settings)) {
        toast.error("This browser blocks storage, so the theme can't follow you.");
        void go({ ...wanted.current, kept: undefined, on: false });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [settings, shown.on, ready, write, store, go]);

  // "Back to the Glowyx theme" in the header takes the kept one off.
  const visitTheme = useVisitTheme();
  const visitFonts = useVisitFonts();
  const worn = Boolean(visitTheme || visitFonts);
  const wore = useRef(false);
  useEffect(() => {
    const now = wanted.current;
    if (wore.current && !worn && now.on && !sameSettings(now.settings, defaultSettings)) {
      void go({ settings: defaultSettings, kept: undefined, on: false });
      setFieldKey((key) => key + 1);
    }
    wore.current = worn;
  }, [worn, go]);

  function onKeep(on: boolean) {
    const now = wanted.current;
    if (!store(on ? now.settings : undefined) && on) {
      store(undefined);
      toast.error("This browser blocks storage, so the theme can't follow you.");
      return;
    }
    write(now.settings);
    void go(keep(now, on));
  }

  async function onReset() {
    const next = reset(wanted.current);
    setFieldKey((key) => key + 1); // Clears a mistake, too.
    if (!(await go(next))) return;
    write(next.settings);
    store(next.on ? next.settings : undefined);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${location.origin}${location.pathname}${toQuery(settings)}`,
      );
      toast.success("Link copied", { description: "It opens this page with this theme." });
    } catch {
      write(settings);
      toast.error("Couldn't copy. The link is in the address bar.");
    }
  }

  const take = (
    <>
      <a href="#css" className={buttonVariants()}>
        Get the CSS
      </a>
      <Button variant="outline" onClick={copyLink} data-needs-script="">
        Copy link
      </Button>
    </>
  );
  const resetButton = (className?: string) => (
    <Button
      variant="ghost"
      onClick={onReset}
      data-needs-script=""
      className={cn("px-3", className)}
    >
      {leadsBack(shown) ? "Back to your theme" : "Reset"}
    </Button>
  );

  // The CSS is long and stands below, so while a colour is dragged the page alone follows.
  const copied = useSettled(
    useMemo(
      () => ({
        settings,
        start: start?.values as ThemeValues | undefined,
        font: makerFonts.find(({ id }) => id === settings.font),
      }),
      [settings, start?.values],
    ),
  );
  const controls = useRootHeight("--controls");
  const foot = useRootHeight("--foot");

  return (
    <>
      <Suspense fallback={null}>
        <Address onArrive={onArrive} />
      </Suspense>
      <div className="flex min-w-0 flex-col gap-8">
        <div className="flex items-start justify-between gap-8">
          <PageHeader title="Theme maker">
            Choose a brand colour and the rest follows, in light and dark. This page changes as you
            do. When it looks like yours, copy the CSS.
          </PageHeader>
          <div className="flex shrink-0 gap-2 max-lg:hidden print:hidden">
            {take}
            {resetButton()}
          </div>
        </div>
        <noscript>
          <p className="max-w-3xl">
            Choosing a theme needs JavaScript. Without it you can still read the default
            theme&apos;s CSS below and change its values by hand.
          </p>
        </noscript>
        <div className="flex min-w-0 flex-col gap-8 lg:flex-row">
          <Controls
            ref={controls}
            shown={shown}
            theme={theme}
            fieldKey={fieldKey}
            ready={ready}
            onChange={(part) => void go(change(wanted.current, part))}
            onKeep={onKeep}
            className="lg:sticky lg:top-[min(calc(var(--head)+2rem),calc(100dvh-var(--controls,0px)-2rem))] lg:w-80 lg:shrink-0 lg:self-start print:hidden"
          >
            {resetButton("-ms-3 self-start lg:hidden")}
          </Controls>
          {children}
        </div>
        {/* It stays at the window's foot for as long as the controls and the preview are on screen. */}
        <div
          ref={foot}
          data-foot-bar=""
          className="sticky bottom-0 z-10 -mx-(--gutter) flex flex-wrap gap-2 border-border border-t bg-background/95 px-(--gutter) pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden print:hidden [@media(max-height:26rem)]:static [@media(max-width:17rem)]:static"
        >
          {take}
        </div>
      </div>
      <CssOutput {...copied} />
    </>
  );
}
