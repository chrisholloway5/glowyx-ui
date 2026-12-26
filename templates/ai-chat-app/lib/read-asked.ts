import { isWay } from "../content/ways";
import type { Asked } from "./types";

/** What a question may weigh on its way, in letters. A longer one isn't answered. */
export const limits = { body: 2_000_000, question: 20_000, messages: 60, files: 10, manner: 2_000 };

const isText = (value: unknown, most = Number.POSITIVE_INFINITY): value is string =>
  typeof value === "string" && value.length <= most;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Looks at what has come from a browser, before anything is asked with it. Whoever writes to the server by hand can
 * send anything. Gives `null` for what no page of this app would send.
 */
export function readAsked(value: unknown): Asked | null {
  if (!isObject(value)) return null;
  const { messages, files, manner, way, before, soFar, leave, pretend } = value;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > limits.messages)
    return null;
  const talk: Asked["messages"] = [];
  for (const each of messages as unknown[]) {
    if (!isObject(each) || !isText(each.text)) return null;
    if (each.from !== "you" && each.from !== "assistant") return null;
    if (each.from === "you" && each.text.length > limits.question) return null;
    talk.push({ from: each.from, text: each.text });
  }
  if (talk.at(-1)?.from !== "you") return null;
  if (!Array.isArray(files) || files.length > limits.files) return null;
  const read: Asked["files"] = [];
  for (const each of files as unknown[]) {
    if (!isObject(each) || !isText(each.id, 100) || !isText(each.name, 300) || !isText(each.text))
      return null;
    read.push({ id: each.id, name: each.name, text: each.text });
  }
  if (!isText(manner, limits.manner) || !isWay(way)) return null;
  if (typeof before !== "number" || !Number.isInteger(before) || before < 0) return null;
  const asked: Asked = { messages: talk, files: read, manner, way, before };
  if (isText(soFar)) asked.soFar = soFar;
  if (isObject(leave) && isText(leave.id, 100) && typeof leave.given === "boolean")
    asked.leave = { id: leave.id, given: leave.given };
  if (isText(pretend, 20)) asked.pretend = pretend;
  return asked;
}
