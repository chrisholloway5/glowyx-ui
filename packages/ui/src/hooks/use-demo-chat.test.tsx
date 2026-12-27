import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  type ChatAdapter,
  type DemoScript,
  type UseDemoChatOptions,
  useDemoChat,
} from "./use-demo-chat.js";

const script: DemoScript = {
  intro: "",
  otherwise: { steps: [{ type: "text", text: "The boat leaves at noon, from the old pier." }] },
};
const initial: UseDemoChatOptions["initial"] = [
  { id: "1", from: "assistant", createdAt: 0, parts: [{ type: "text", text: "Hello." }] },
];

let chat: ChatAdapter;
function Chat(props: Partial<UseDemoChatOptions>) {
  chat = useDemoChat({ script, ...props });
  return (
    <ul>
      {chat.messages.map(({ id, parts }) => (
        <li key={id}>{parts.map((part) => (part.type === "text" ? part.text : ""))}</li>
      ))}
    </ul>
  );
}
const said = () => screen.queryAllByRole("listitem").map(({ textContent }) => textContent);
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("shows an answer as it is written, and keeps its functions the same", () => {
  render(<Chat />);
  const { send, stop } = chat;
  act(() => void send("When does the boat leave?"));
  expect(said()).toEqual(["When does the boat leave?", ""]);
  pass(700);
  const begun = said()[1] as string;
  expect(begun).not.toBe("");
  pass(5000);
  expect(said()[1]).toBe("The boat leaves at noon, from the old pier.");
  expect(chat.send).toBe(send);
  expect(chat.stop).toBe(stop);
});

it("writes each answer once in StrictMode, and leaves no timer behind", () => {
  const { unmount } = render(<Chat />, { wrapper: StrictMode });
  act(() => void chat.send("When?"));
  expect(vi.getTimerCount()).toBe(1);
  pass(700);
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("takes a script that changes, and stays the same while nothing does", () => {
  const { result, rerender } = renderHook(useDemoChat, { initialProps: { script, speed: 0 } });
  const before = result.current;
  rerender({ script, speed: 0 });
  expect(result.current).toBe(before);
  const other: DemoScript = {
    intro: "",
    otherwise: { steps: [{ type: "text", text: "At two." }] },
  };
  rerender({ script: other, speed: 0 });
  act(() => void result.current.send("When?"));
  expect(result.current.messages[1]?.parts).toEqual([{ type: "text", text: "At two." }]);
});

it("is the same on a server, and types nothing by itself", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(<Chat initial={initial} />);
  expect(said()).toEqual(["Hello."]);
  const root = await act(() => hydrateRoot(container, <Chat initial={initial} />));
  pass(10_000);
  expect(said()).toEqual(["Hello."]);
  expect(error).not.toHaveBeenCalled();
  act(() => root.unmount());
  container.remove();
});
