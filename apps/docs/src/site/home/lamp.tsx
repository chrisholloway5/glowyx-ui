"use client";

import { Slider } from "glowyx-ui";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { oklchCss } from "../../theme/color";
import { makeTheme } from "../../theme/make-theme";
import { defaultSettings } from "../../theme/settings";
import { useVisitTheme } from "../theme/apply";
import { useDark } from "../theme-toggle";
import {
  enterHome,
  followSite,
  hueOfBrand,
  setHomeSettings,
  startNow,
  useHomeSettings,
} from "./home-theme";
import { brandAt, hueName, LAST_HUE } from "./lamp-color";

/** How long the thumb rests before the page takes the colour, and how long the label stays after it. */
const REST = 120;
const LINGER = 4000;
/** Scrolled further than this, the thumb makes itself small. */
const TUCK = 80;

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * The strip under the header, which is a slider of hues. Each frame of a slide moves and tints the
 * light only. The page's own colours restyle everything, so they wait for a rest or a release.
 */
export function Lamp({ strip }: { strip: readonly string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const settings = useHomeSettings();
  const mode = useDark() ? "dark" : "light";
  // Set while the thumb is ahead of the page.
  const [sliding, setSliding] = useState<number>();
  const hue = sliding ?? hueOfBrand(settings.brand);
  const brand = sliding === undefined ? settings.brand : brandAt(sliding);
  const [label, setLabel] = useState<"hint" | "colour" | "none">("hint");
  // By ear the choice counts, and not every rest on the way to it.
  const [released, setReleased] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [arrived, setArrived] = useState(false);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const linger = useRef<ReturnType<typeof setTimeout>>(undefined);

  useLayoutEffect(() => {
    const leave = enterHome();
    setArrived(true);
    return () => {
      clearTimeout(rest.current);
      clearTimeout(linger.current);
      leave();
    };
  }, []);

  const site = useVisitTheme();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `site` says when to look
  useEffect(followSite, [site]);

  const { [mode]: colors, use } = makeTheme(brand, startNow(settings.from)?.values);
  useLayoutEffect(() => {
    // Until the kept colour has been read, what the inline script has written stands.
    if (!arrived) return;
    document.documentElement.style.setProperty("--t", (hue / LAST_HUE).toFixed(4));
    for (const part of document.querySelectorAll<HTMLElement>("[data-light]"))
      for (const glow of ["glow-1", "glow-2", "glow-3"] as const)
        part.style.setProperty(`--${glow}`, oklchCss(colors[glow]));
    root.current?.style.setProperty("--thumb", oklchCss(colors.primary));
    root.current?.style.setProperty("--raw", brand);
  }, [arrived, brand, hue, colors]);

  // The Slider takes no words for its value, and a number of degrees says little by ear.
  useLayoutEffect(() => {
    input.current?.setAttribute("aria-valuetext", `${hue} degrees, ${hueName(hue)}`);
  });

  useEffect(() => {
    const onScroll = () => {
      setTucked(scrollY > TUCK);
      if (scrollY > TUCK) setLabel((now) => (now === "hint" ? "none" : now));
      // The end of the first view pushes it from its place under the header.
      const lamp = root.current;
      if (!lamp) return;
      const place = Number.parseFloat(getComputedStyle(lamp).top);
      setLeaving(lamp.getBoundingClientRect().top < place - 1);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  function take(next: number) {
    clearTimeout(rest.current);
    // A theme to start from that can't be had leaves the page as it is, and the thumb goes back.
    setHomeSettings({ ...settings, brand: brandAt(next) })
      .catch(() => {})
      .then(() => setSliding(undefined));
  }

  function slide(next: number) {
    setReleased(false);
    setSliding(next);
    setLabel("colour");
    clearTimeout(linger.current);
    linger.current = setTimeout(() => setLabel("none"), LINGER);
    clearTimeout(rest.current);
    rest.current = setTimeout(() => take(next), REST);
  }

  const { button } = use[mode];
  const shade =
    button === "exact"
      ? ""
      : `${button === "deeper" ? "Darker" : "Lighter"} on buttons, for contrast.`;
  const words =
    label === "hint"
      ? "Slide to change the colour"
      : brand === defaultSettings.brand
        ? "Cobalt, the default"
        : `${capital(hueName(hue))}, hue ${hue}.`;

  return (
    <div
      ref={root}
      dir="ltr"
      className="home-lamp"
      data-tucked={tucked ? "" : undefined}
      data-leaving={leaving ? "" : undefined}
      style={{ "--strip": strip.join() } as CSSProperties}
    >
      <div className="home-strip" />
      <Slider
        data-needs-script=""
        min={0}
        max={LAST_HUE}
        largeStep={15}
        thumbAlignment="center"
        thumbLabels={["Brand hue"]}
        inputRef={input}
        value={hue}
        onValueChange={slide}
        onValueCommitted={(next) => {
          setReleased(true);
          take(next);
        }}
      />
      <span
        data-needs-script=""
        aria-hidden="true"
        className="home-say"
        data-on={label === "none" ? undefined : ""}
        data-side={hue < LAST_HUE / 2 ? "right" : "left"}
      >
        {words}
        {label !== "hint" && shade ? <i> {shade}</i> : null}
      </span>
      {/* What the label says beyond the slider's own value, once the colour is chosen. */}
      <span role="status" className="sr-only">
        {released && label === "colour" ? shade : ""}
      </span>
    </div>
  );
}
