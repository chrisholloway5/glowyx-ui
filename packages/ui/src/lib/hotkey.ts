/** A shortcut, taken apart. */
export interface Hotkey {
  /** As `event.key` has it, in small letters: "p", "arrowup", " ". Or a place: "code:KeyS". */
  key: string;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  /** Command on Apple's systems, Ctrl everywhere else. */
  mod: boolean;
}

/** What is read of a KeyboardEvent. React's own events have it too. */
interface KeyPress {
  key: string;
  code: string;
  keyCode: number;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing?: boolean | undefined;
  nativeEvent?: { isComposing?: boolean | undefined } | undefined;
  getModifierState(key: string): boolean;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

const modifiers: Readonly<Record<string, Exclude<keyof Hotkey, "key">>> = {
  mod: "mod",
  ctrl: "ctrl",
  control: "ctrl",
  meta: "meta",
  cmd: "meta",
  command: "meta",
  alt: "alt",
  option: "alt",
  shift: "shift",
};

const shortNames: Readonly<Record<string, string>> = {
  esc: "escape",
  space: " ",
  plus: "+",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  return: "enter",
};

/** Keys without a sign: [the name in `event.key`, the mark, the mark on Apple's keyboards]. */
const namedKeys = new Map<string, readonly [name: string, mark: string, apple?: string]>(
  (
    [
      ["Enter", "Enter", "↩"],
      ["Escape", "Esc"],
      ["Tab", "Tab", "⇥"],
      ["Backspace", "Backspace", "⌫"],
      ["Delete", "Del", "⌦"],
      ["Insert", "Ins"],
      ["Home", "Home"],
      ["End", "End"],
      ["PageUp", "PgUp"],
      ["PageDown", "PgDn"],
      ["ArrowUp", "↑"],
      ["ArrowDown", "↓"],
      ["ArrowLeft", "←"],
      ["ArrowRight", "→"],
      ["ContextMenu", "Menu"],
      ["CapsLock", "Caps Lock"],
      ["PrintScreen", "PrtSc"],
      ["ScrollLock", "Scroll Lock"],
      ["Pause", "Pause"],
      ["Help", "Help"],
    ] as const
  ).map((row) => [row[0].toLowerCase(), row]),
);

/** The sign at a place of the keyboard, as on an American one, for places that aren't a letter or digit. */
const signs: Readonly<Record<string, string>> = {
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Space: " ",
};

const PLACE = "code:";
const isLetter = (key: string) => /^[a-z]$/.test(key);
const isDigit = (key: string) => /^\d$/.test(key);
/** One character, which may take two units of a string. */
const isCharacter = (key: string) => [...key].length === 1;

function atPlace(code: string): string | undefined {
  return /^(?:Key|Digit)(.)$/.exec(code)?.[1]?.toLowerCase() ?? signs[code];
}

function isKnown(key: string): boolean {
  return (
    isCharacter(key) ||
    namedKeys.has(key) ||
    /^f([1-9]|1\d|2[0-4])$/.test(key) ||
    /^(audio|media|browser|launch)[a-z]+$/.test(key) ||
    /^code:[a-z]+\d*$/i.test(key)
  );
}

/**
 * Takes a shortcut such as `"mod+shift+p"` apart. In development it throws when it doesn't know a
 * word, since such a shortcut would never be heard.
 */
export function parseHotkey(keys: string): Hotkey {
  const hotkey: Hotkey = {
    key: "",
    ctrl: false,
    meta: false,
    alt: false,
    shift: false,
    mod: false,
  };
  // "mod++" means the plus sign itself.
  const words = keys
    .trim()
    .replace(/(^|\+)\s*\+$/, "$1plus")
    .split("+")
    .map((word) => word.trim());
  const last = words.pop() ?? "";
  const unknown = words.filter((word) => {
    const modifier = Object.hasOwn(modifiers, word.toLowerCase())
      ? modifiers[word.toLowerCase()]
      : undefined;
    if (modifier) hotkey[modifier] = true;
    return !modifier;
  });
  const name = last.toLowerCase();
  if (name.startsWith(PLACE)) hotkey.key = PLACE + last.slice(PLACE.length);
  else hotkey.key = Object.hasOwn(shortNames, name) ? (shortNames[name] ?? name) : name;
  // Kept in the key, or "super+k" would match a plain K in production.
  if (unknown.length > 0) hotkey.key = [...unknown, last].join("+").toLowerCase();
  if (!isKnown(hotkey.key)) unknown.push(last);
  if (unknown.length > 0 && inDevelopment()) {
    const what = Object.hasOwn(modifiers, name)
      ? "ends in a modifier and needs a key after it"
      : `has a part that is no key: "${unknown[0]}"`;
    throw new Error(
      `Glowyx UI: the shortcut "${keys}" ${what}. Write it as "mod+k", "shift+enter" or "code:KeyS".`,
    );
  }
  return hotkey;
}

const read = (keys: string | Hotkey) => (typeof keys === "string" ? parseHotkey(keys) : keys);

/** Whether this is a Mac, an iPhone or an iPad. `false` on a server, which can't know. */
export function isApple(): boolean {
  if (typeof navigator === "undefined") return false;
  // `platform` is marked as old, but nothing else says it in every browser.
  return /mac|iphone|ipad|ipod/i.test(navigator.platform ?? "");
}

/** Whether the key pressed is the one meant. */
function isSameKey(event: KeyPress, { key, shift, alt }: Hotkey, apple: boolean): boolean {
  if (key.startsWith(PLACE)) {
    return event.code.toLowerCase() === key.slice(PLACE.length).toLowerCase();
  }
  const typed = event.key.toLowerCase();
  // Option with N, E, U and others begins an accent on a Mac, and is still alt+n.
  if (typed === "dead") return apple && alt && atPlace(event.code) === key;
  if (typed === key) return true;
  if (!isCharacter(typed) || !isCharacter(key)) return false;
  const placeCounts =
    // Another alphabet, or a letter with an accent.
    !/^[ -~]$/.test(typed) ||
    // Option writes another sign.
    (apple && event.altKey) ||
    // "mod+1" on a French keyboard, where the key of the 1 writes "&".
    (isDigit(key) && !isLetter(typed) && !isDigit(typed)) ||
    // "shift+1" and "shift+,", which write "!" and "<" on an American one.
    (shift && event.shiftKey && !isLetter(key) && !isLetter(typed));
  return placeCounts && atPlace(event.code) === key;
}

/**
 * Whether a keydown event is this shortcut. The letter typed counts, wherever it is on the keyboard;
 * the place counts where the letter can't, as on a Russian keyboard. Nothing matches while a word is
 * composed.
 */
export function matchesHotkey(event: KeyPress, keys: string | Hotkey): boolean {
  const hotkey = read(keys);
  // A browser that fills in a form sends a keydown without a key.
  if (!event.key || typeof event.code !== "string") return false;
  // Safari ends the composing before it sends the last key, which only 229 tells.
  if (event.isComposing || event.nativeEvent?.isComposing || event.keyCode === 229) return false;

  const apple = isApple();
  const typed = event.key.toLowerCase();
  // AltGr wrote a sign, such as @ on a German keyboard. Firefox says AltGraph for Ctrl and Alt as well,
  // which then leave the letter as it is.
  if (
    !apple &&
    isCharacter(typed) &&
    typed !== atPlace(event.code) &&
    event.getModifierState("AltGraph")
  ) {
    return false;
  }

  if (event.ctrlKey !== (hotkey.ctrl || (hotkey.mod && !apple))) return false;
  if (event.metaKey !== (hotkey.meta || (hotkey.mod && apple))) return false;
  if (event.altKey !== hotkey.alt) return false;
  if (!isSameKey(event, hotkey, apple)) return false;
  if (event.shiftKey === hotkey.shift) return true;
  // Which signs need Shift differs from keyboard to keyboard, so one too many is no fault. One that
  // was asked for must be there: "mod+," and "mod+shift+," may be two shortcuts.
  const isSign = isCharacter(typed) && typed === hotkey.key && !/[\p{L}\p{N} ]/u.test(typed);
  return isSign && event.shiftKey;
}

function upper(key: string): string {
  const large = key.toUpperCase();
  return large.length === key.length ? large : key;
}

/** The key's sign or name, out of its place too. */
function keyName({ key }: Hotkey): string {
  if (!key.startsWith(PLACE)) return key;
  const code = key.slice(PLACE.length);
  return atPlace(code) ?? code.toLowerCase();
}

/**
 * The marks to draw, one for each key: `["⌘", "⇧", "P"]` for `"apple"`, `["Ctrl", "Shift", "P"]` for
 * `"other"`. Without a platform it asks the browser. A server doesn't know, and writes the second.
 */
export function hotkeyParts(
  keys: string | Hotkey,
  platform: "apple" | "other" = isApple() ? "apple" : "other",
): string[] {
  const hotkey = read(keys);
  const apple = platform === "apple";
  const parts: string[] = [];
  if (hotkey.meta || (apple && hotkey.mod)) parts.push(apple ? "⌘" : "Meta");
  if (hotkey.ctrl || (!apple && hotkey.mod)) parts.push(apple ? "⌃" : "Ctrl");
  if (hotkey.alt) parts.push(apple ? "⌥" : "Alt");
  if (hotkey.shift) parts.push(apple ? "⇧" : "Shift");
  const name = keyName(hotkey);
  const named = namedKeys.get(name);
  if (named) parts.push((apple && named[2]) || named[1]);
  else parts.push(name === " " ? "Space" : upper(name));
  return parts;
}

/** The value for `aria-keyshortcuts`. With `mod` it names both systems' keys. */
export function hotkeyAria(keys: string | Hotkey): string {
  const hotkey = read(keys);
  const name = keyName(hotkey);
  const key =
    name === " " ? "Space" : name === "+" ? "Plus" : (namedKeys.get(name)?.[0] ?? upper(name));
  const write = (meta: boolean, control: boolean) =>
    [meta && "Meta", control && "Control", hotkey.alt && "Alt", hotkey.shift && "Shift", key]
      .filter(Boolean)
      .join("+");
  if (!hotkey.mod) return write(hotkey.meta, hotkey.ctrl);
  return [...new Set([write(true, hotkey.ctrl), write(hotkey.meta, true)])].join(" ");
}

/** The kinds of input that take no text. */
const withoutText = /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/;

/**
 * Whether somebody writes in `target`, or picks from it by typing: a text field, a select or
 * editable text. A web component counts when the focus is in such a field inside it.
 */
export function isEditable(target: EventTarget | null): boolean {
  let element = target as HTMLElement | null;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement as HTMLElement;
  }
  // By name and not with instanceof, which says no to an element of another frame.
  switch (element?.localName) {
    case "input":
      return !withoutText.test((element as HTMLInputElement).type);
    case "textarea":
    case "select":
      return true;
    default:
      return element?.isContentEditable === true;
  }
}
