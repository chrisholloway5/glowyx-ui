"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { type ChatAdapter, createDemoChat, type DemoChatOptions } from "../lib/demo-chat.js";

export type {
  ChatAdapter,
  ChatPart,
  ChatSummary,
  ChatTurn,
  DemoAnswer,
  DemoHistoryChat,
  DemoScript,
  DemoStep,
  DemoTurn,
} from "../lib/demo-chat.js";

export type UseDemoChatOptions = DemoChatOptions;

/**
 * A chat that answers from a script, so that a template can be tried without a server. Everything
 * happens in the page: no request leaves it, and what is typed isn't kept. The same script gives
 * the same answers in the same pieces each time.
 *
 * Your own model goes in as another `ChatAdapter`. The hooks of chat SDKs know the same under other
 * names, so most of the way is this:
 *
 * ```tsx
 * const { messages, status, sendMessage, regenerate, stop } = useChat();
 * const isAnswering = status === "submitted" || status === "streaming";
 * const chat = {
 *   messages: messages.map(({ id, role, parts }, i) => ({
 *     id,
 *     from: role,
 *     // A text as it is, a tool call as { type: "tool", name, status, input, output }, and
 *     // nothing for a part that you don't show.
 *     parts: parts.flatMap(toPart),
 *     status: isAnswering && role === "assistant" && i === messages.length - 1 ? "running" : "done",
 *     …
 *   })),
 *   status: status === "ready" ? "idle" : status,
 *   send: (text) => void sendMessage({ text }),
 *   retry: (id) => void regenerate({ messageId: id }),
 *   stop,
 *   …
 * };
 * ```
 */
export function useDemoChat(options: UseDemoChatOptions): ChatAdapter {
  const [chat] = useState(() => createDemoChat(options));
  const { script, speed } = options;
  useEffect(() => chat.update({ script, speed }), [chat, script, speed]);
  useEffect(() => chat.mount(), [chat]);
  const state = useSyncExternalStore(chat.subscribe, chat.read, chat.read);
  return useMemo(() => ({ ...state, ...chat.actions }), [state, chat]);
}
