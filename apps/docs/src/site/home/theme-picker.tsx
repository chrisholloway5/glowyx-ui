"use client";

import { type CSSProperties, useState } from "react";
import { defaultSettings } from "../../theme/settings";
import { BackToStart, Corners } from "./corners";
import { resetHomeSettings, setHomeSettings, useHomeSettings } from "./home-theme";
import type { ThemeTile } from "./theme-tiles";

const bars = [38, 62, 50, 84, 100];

/** What a theme does to a page, small: words, a button and a chart. */
function Scene({ colors, mode }: { colors: ThemeTile["colors"]; mode: "light" | "dark" }) {
  return (
    <span className="home-scene" data-mode={mode} style={colors[mode] as CSSProperties}>
      <b>Aa</b>
      <i />
      <span className="home-bars">
        {bars.map((height, at) => (
          <i
            key={height}
            style={{ height: `${height}%`, background: `var(--chart-${at + 1}, var(--primary))` }}
          />
        ))}
      </span>
    </span>
  );
}

const BACK = "The page is back in the theme it had.";

/** Eight themes, each a button that dresses this page, and the corners. */
export function ThemePicker({ tiles }: { tiles: readonly ThemeTile[] }) {
  const settings = useHomeSettings();
  const [said, setSaid] = useState("");

  function choose({ title, from, brand, radius }: ThemeTile, worn: boolean) {
    if (worn) {
      resetHomeSettings();
      setSaid(BACK);
      return;
    }
    // A colour of ours keeps the corners that are chosen. A finished theme brings its own.
    const corner = from === defaultSettings.from ? settings.radius : radius;
    setHomeSettings({ from, brand, radius: corner, font: defaultSettings.font }).then(
      () => setSaid(`This page now wears ${title}.`),
      () => setSaid(`${title} couldn't be loaded. Try again.`),
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops a list's role with its bullets */}
      <ul role="list" className="home-themes" aria-label="Themes">
        {tiles.map((tile) => {
          const worn = settings.from === tile.from && settings.brand === tile.brand;
          return (
            <li key={`${tile.from} ${tile.brand}`}>
              <button
                type="button"
                className="home-theme"
                aria-pressed={worn}
                onClick={() => choose(tile, worn)}
              >
                <span aria-hidden="true" dir="ltr" className="home-tile">
                  <Scene colors={tile.colors} mode="light" />
                  <Scene colors={tile.colors} mode="dark" />
                </span>
                {tile.title}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="home-grey home-small">
        Wireframe is on, so this page stays grey until you turn it off.
      </p>
      <div data-needs-script="" className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Corners />
        <BackToStart onBack={() => setSaid(BACK)} />
        <p role="status" className="text-muted-foreground text-sm">
          {said}
        </p>
      </div>
    </div>
  );
}
