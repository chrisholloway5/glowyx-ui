/** What a colour is, asked of the browser, so that no parser has to be sent along. */

/** Words that CSS takes for a colour and that are none of their own. */
const BORROWED = /^(?:currentcolor|transparent|inherit|initial|unset|revert|revert-layer)$/i;

/** Whether CSS can use the text as a colour. `var(--…)` counts. */
export function isColor(text: string): boolean {
  const value = text.trim();
  // CSS closes brackets by itself, so half of "oklch(0.6 0.2 30)" would pass.
  const closed = value.split("(").length === value.split(")").length;
  return closed && !BORROWED.test(value) && CSS.supports("color", value);
}

/** The red, green, blue and opacity of one painted pixel. */
function pixelOf(color: string): readonly number[] | undefined {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return undefined;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data];
}

let tells: boolean | undefined;

/**
 * Whether this browser's canvas gives back what was painted. Some change it on purpose, so that no
 * page can know the machine again: Tor Browser, and Firefox when it resists fingerprinting.
 */
export function canvasTells(): boolean {
  const [r = 0, g = 0, b = 0] = pixelOf("#2351de") ?? [];
  tells ??= Math.max(Math.abs(r - 0x23), Math.abs(g - 0x51), Math.abs(b - 0xde)) <= 1;
  return tells;
}

/** What the browser paints for a colour, as a six-digit hex. `undefined`: nothing, or it doesn't say. */
export function paintedHex(color: string): string | undefined {
  if (!canvasTells()) return undefined;
  // An element says what var(--…) is here. A canvas doesn't know the page's variables.
  const probe = document.createElement("span");
  probe.style.color = color;
  document.body.append(probe);
  const pixel = pixelOf(getComputedStyle(probe).color);
  probe.remove();
  if (!pixel || pixel[3] === 0) return undefined;
  const hexes = pixel.slice(0, 3).map((channel) => channel.toString(16).padStart(2, "0"));
  return `#${hexes.join("")}`;
}

/**
 * A colour that somebody typed, as a six-digit hex: a name, rgb(), oklch() and so on, or a hex, also
 * without its # and with three digits. `undefined` for anything else. A colour outside sRGB becomes
 * the one that is painted, and transparency is dropped.
 */
export function readHex(text: string): string | undefined {
  const value = text.trim();
  // Worked out from its digits, never painted: the picker sends many a second.
  const hex = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(value)?.[1]?.toLowerCase();
  if (hex) return `#${hex.length === 3 ? hex.replace(/./g, "$&$&") : hex}`;
  return isColor(value) && !/var\(/i.test(value) ? paintedHex(value) : undefined;
}
