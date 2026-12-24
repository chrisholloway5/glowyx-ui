import type { Theme } from "./make-theme.ts";

const glowWords = {
  "glow-1": "keep the one you chose",
  "glow-3": "keep the one you chose",
  close: "stay close to the one you chose",
  apart: "are a quieter version of it",
} as const;

/** One plain sentence on what became of the chosen colour, or two when there is a second thing to know. */
export function explain({ use, grey, nearDestructive }: Theme): string {
  const { light, dark } = use;
  const glows = glowWords[light.glow];
  const buttons =
    // No colour can carry text on both white and near-black, so one mode always has to move it.
    light.button === "exact"
      ? "Buttons are the colour you chose in light mode, and a lighter shade of it in dark mode so their text can be read."
      : dark.button === "exact"
        ? `Your colour is too light to read as text on white, so light mode's buttons and links use a deeper shade of it, and its glows ${glows}. Dark mode's buttons are exactly your colour.`
        : `Text needs more contrast than your colour gives, so buttons and links use a deeper shade in light mode and a lighter one in dark, and light mode's glows ${glows}.`;
  const extra = grey
    ? " A grey has no hue to build on, so the glows are greys too, and the charts keep the Glowyx hues."
    : nearDestructive
      ? " It is close to the red of a destructive button, so let the words say which button deletes."
      : "";
  return buttons + extra;
}
