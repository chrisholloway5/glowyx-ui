/**
 * Writes what a tool was given, or gave back, so that people can read it. It comes from a network and
 * may be anything: too long, going round in a circle, or nothing that JSON knows.
 */
import { parsePartialJson } from "./partial-json.js";

/** A list or an object that needs no more than this stands on one line. */
const LINE = 64;
/** What lies deeper is left out. */
const DEPTH = 60;

export interface ToolCallText {
  text: string;
  /** Whether there is more of it than `limit`. */
  isCut: boolean;
}

export interface ToolCallTextOptions {
  /** After how many characters it stops. Default: never. */
  limit?: number | undefined;
  /** Whether a JSON text may lack its end, since it is still arriving. Default `false`. */
  isPartial?: boolean | undefined;
}

/** The first characters of a text, without half a sign at its end. */
function begin(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const isHalf = /[\uD800-\uDBFF]/.test(text.charAt(limit - 1));
  return text.slice(0, isHalf ? limit - 1 : limit);
}

/** The value that a JSON text of an object or a list stands for, in a box, or `null` for other texts. */
function valueIn(text: string, isPartial: boolean): { value: unknown } | null {
  // A number with more digits than JavaScript keeps would come out as another one.
  if (!/^\s*[[{]/.test(text) || /[\d.]{16}/.test(text)) return null;
  try {
    return { value: JSON.parse(text) };
  } catch {
    if (!isPartial) return null;
    const { state, value } = parsePartialJson(text);
    return state === "partial" ? { value } : null;
  }
}

/** What `read` gives, or what it throws. */
function tried(read: () => unknown): unknown {
  try {
    return read();
  } catch (error) {
    return error;
  }
}

/** Marks that turn the direction of a line, or can't be seen, and make a text look like another one. */
const tricky = /[\u061C\u2028-\u202E\u2066-\u2069\uFEFF]/g;
const quote = (text: string) =>
  JSON.stringify(text).replace(
    tricky,
    (sign) => `\\u${sign.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );

/** The name of what has nothing inside that could be written, such as a File. */
function nameOf(value: object): string | null {
  if (value instanceof Error) return `[${value.name}: ${value.message}]`;
  const type: unknown = Object.getPrototypeOf(value)?.constructor?.name;
  if (ArrayBuffer.isView(value)) return `[${type}, ${value.byteLength} bytes]`;
  const isPlain = !type || type === "Object" || Array.isArray(value);
  return isPlain || Object.keys(value).length > 0 ? null : `[${type}]`;
}

/**
 * A value as text. Texts stay as they are, and all else is written as JSON, where what is short stands
 * on one line. What JSON doesn't know, such as a circle, a BigInt or a function, is named. It never
 * throws. With a `limit` it takes no longer for a huge value than for a small one.
 */
export function toolCallText(
  value: unknown,
  { limit = Number.POSITIVE_INFINITY, isPartial = false }: ToolCallTextOptions = {},
): ToolCallText {
  let text = "";
  /** Where the present attempt ends, which is one line or the whole. */
  let end = limit;
  /** The objects around the present one. */
  const around: unknown[] = [];

  /** `indent` is `null` for what has to stay on one line. */
  function list(value: object, indent: string | null): void {
    const isList = Array.isArray(value);
    const keys = isList ? value : Object.keys(value);
    const inside = indent === null ? null : `${indent}  `;
    text += isList ? "[" : "{";
    // Beyond the end it goes back up without another word.
    for (let i = 0; i < keys.length && text.length <= end; i++) {
      if (i > 0) text += ",";
      text += inside !== null ? `\n${inside}` : isList && i === 0 ? "" : " ";
      const key = isList ? i : keys[i];
      if (!isList) text += `${quote(key)}: `;
      write(
        tried(() => (value as Record<string, unknown>)[key]),
        inside,
      );
    }
    if (keys.length > 0) text += indent !== null ? `\n${indent}` : isList ? "" : " ";
    text += isList ? "]" : "}";
  }

  function write(value: unknown, indent: string | null): void {
    if (typeof value === "string") {
      text += quote(value.length > end ? value.slice(0, end + 1) : value);
    } else if (typeof value === "bigint") {
      text += `${value}n`;
    } else if (typeof value === "function") {
      text += value.name ? `[Function ${value.name}]` : "[Function]";
    } else if (typeof value !== "object" || value === null) {
      text += String(value);
    } else if (around.includes(value)) {
      text += "[Circular]";
    } else if (around.length > DEPTH) {
      text += "…";
    } else {
      around.push(value);
      const { toJSON } = value as { toJSON?: unknown };
      const name = nameOf(value);
      if (typeof toJSON === "function") {
        write(
          tried(() => toJSON.call(value)),
          indent,
        );
      } else if (name) {
        text += name;
      } else {
        const start = text.length;
        const last = end;
        end = Math.min(end, start + LINE);
        list(value, null);
        const fits = text.length <= end;
        end = last;
        if (!fits && indent !== null) {
          text = text.slice(0, start);
          list(value, indent);
        }
      }
      around.pop();
    }
  }

  const found = typeof value === "string" ? valueIn(value, isPartial) : { value };
  if (found) {
    try {
      write(found.value, "");
    } catch {
      // Such as a Proxy that lets nobody look at it.
      text += "[Error]";
    }
  } else text = value as string;
  return { text: begin(text, limit), isCut: text.length > limit };
}
