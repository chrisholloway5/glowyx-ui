import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ReadTextStreamOptions,
  readTextStream,
  type TextStreamBody,
  TextStreamError,
  useTextStream,
} from "./use-text-stream.js";

const bytes = (text: string) => new TextEncoder().encode(text);

/** A stream that gives these pieces and ends. */
const streamOf = (pieces: readonly (Uint8Array | string)[]) =>
  new ReadableStream<Uint8Array | string>({
    start(controller) {
      for (const piece of pieces) controller.enqueue(piece);
      controller.close();
    },
  });

/** A stream that the test writes to. */
function openStream() {
  const cancel = vi.fn();
  let write!: ReadableStreamDefaultController<Uint8Array | string>;
  const body = new ReadableStream<Uint8Array | string>({
    start(controller) {
      write = controller;
    },
    cancel,
  });
  return { body, cancel, write };
}

const answerOf = (text: string, type: string, init?: ResponseInit) =>
  new Response(text, { headers: { "content-type": type }, ...init });

async function read(body: TextStreamBody, options?: ReadTextStreamOptions) {
  const pieces: string[] = [];
  for await (const piece of readTextStream(body, options)) pieces.push(piece);
  return pieces;
}

const frames: FrameRequestCallback[] = [];
const paint = () =>
  act(() => {
    for (const frame of frames.splice(0)) frame(0);
  });
/** Long enough for everything that waits for no more than a promise. */
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done))));

beforeEach(() => {
  frames.length = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.splice(id - 1, 1));
});
afterEach(() => vi.unstubAllGlobals());

function Status() {
  return <p>{useTextStream().status}</p>;
}

describe("readTextStream", () => {
  it("gives a letter whole that was cut in two", async () => {
    const all = bytes("Grüße 🍋");
    for (let at = 1; at < all.length; at++) {
      const pieces = await read(streamOf([all.slice(0, at), all.slice(at)]));
      expect(pieces.join("")).toBe("Grüße 🍋");
    }
  });

  it.each(["\n", "\r\n", "\r"])("reads events wherever they are cut, with %j", async (end) => {
    const text = [
      ": a remark",
      "event: word",
      "data: One",
      "data:two",
      "",
      "id: 7",
      "",
      "data: three: four\u2028",
      "",
      "",
    ].join(end);
    const select = (data: string, type: string) => `[${type} ${data}]`;
    for (let at = 1; at < text.length; at++) {
      const body = streamOf([text.slice(0, at), text.slice(at)]);
      expect(await read(body, { format: "events", select })).toEqual([
        "[word One\ntwo]",
        "[message three: four\u2028]",
      ]);
    }
  });

  it("drops an event that was cut off, and takes a last line without its end", async () => {
    expect(await read(streamOf(["data: a\n\ndata: b"]), { format: "events" })).toEqual(["a"]);
    const select = (line: string) => JSON.parse(line).text;
    const options = { format: "lines", select } as const;
    expect(await read(streamOf(['{"text":"a"}\n\n{"te', 'xt":"b"}']), options)).toEqual(["a", "b"]);
  });

  it("goes by the type of the answer", async () => {
    const text = "data: a\n\n";
    expect(await read(answerOf(text, "text/event-stream; charset=utf-8"))).toEqual(["a"]);
    expect(await read(answerOf("a\nb", "application/x-ndjson"))).toEqual(["a", "b"]);
    expect((await read(answerOf(text, "text/plain"))).join("")).toBe(text);
    expect(await read(answerOf(text, "text/event-stream"), { format: "text" })).toEqual([text]);
    expect(await read(new Response(null, { status: 204 }))).toEqual([]);
  });

  it("throws the answer of a server that said no", async () => {
    const error = await read(answerOf("Too many", "text/plain", { status: 429 })).catch((e) => e);
    expect(error).toBeInstanceOf(TextStreamError);
    expect(error.message).toBe("The server answered with 429.");
    expect(await error.response.text()).toBe("Too many");
  });

  it("lets go of the stream when nobody reads on, and when the signal says so", async () => {
    const left = openStream();
    left.write.enqueue("a");
    for await (const _ of readTextStream(left.body)) break;
    expect(left.cancel).toHaveBeenCalledTimes(1);

    const ended = openStream();
    const controller = new AbortController();
    const answer = read(ended.body, { signal: controller.signal });
    controller.abort(new Error("Enough"));
    await expect(answer).rejects.toThrow("Enough");
    expect(ended.cancel).toHaveBeenCalledTimes(1);
  });

  it("gives nothing more of a piece in whose middle the signal came", async () => {
    const controller = new AbortController();
    const pieces: string[] = [];
    const answer = (async () => {
      const options = { format: "lines", signal: controller.signal } as const;
      for await (const piece of readTextStream(streamOf(["1\n2\n3\n"]), options)) {
        pieces.push(piece);
        controller.abort(new Error("Enough"));
      }
    })();
    await expect(answer).rejects.toThrow("Enough");
    expect(pieces).toEqual(["1"]);
  });

  it("takes the sign off that begins each record of a JSON sequence", async () => {
    const text = '\u001e{"a":1}\n\u001e{"a":2}\n';
    const select = (data: string) => String(JSON.parse(data).a);
    expect(await read(answerOf(text, "application/json-seq"), { select })).toEqual(["1", "2"]);
  });
});

describe("useTextStream", () => {
  it("is submitted until the first piece, and draws once a frame", async () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useTextStream();
    });
    const { body, write } = openStream();
    let ended: unknown;
    act(() => void result.current.start(() => body).then((how) => (ended = how)));
    expect(result.current).toMatchObject({ text: "", status: "submitted" });
    const before = renders;
    for (let i = 0; i < 1000; i++) write.enqueue("a");
    await settle();
    expect(result.current.status).toBe("submitted");
    paint();
    expect(renders).toBe(before + 1);
    expect(result.current).toMatchObject({ text: "a".repeat(1000), status: "streaming" });

    // The rest comes without a frame, as in a hidden tab.
    write.enqueue("b");
    write.close();
    await settle();
    expect(result.current).toMatchObject({ text: `${"a".repeat(1000)}b`, status: "idle" });
    expect(ended).toEqual({ reason: "finished", text: `${"a".repeat(1000)}b` });
    expect(frames).toHaveLength(0);
  });

  it("keeps the text when it is stopped, and tells the source", async () => {
    const { result } = renderHook(() => useTextStream());
    const { body, cancel, write } = openStream();
    let signal: AbortSignal | undefined;
    let ended: unknown;
    act(() => {
      result.current
        .start((given) => {
          signal = given;
          return body;
        })
        .then((how) => (ended = how));
    });
    write.enqueue("Half an");
    await settle();
    act(() => result.current.stop());
    expect(result.current).toMatchObject({ text: "Half an", status: "idle", error: null });
    await settle();
    expect(ended).toEqual({ reason: "stopped", text: "Half an" });
    expect(signal?.aborted).toBe(true);
    expect(cancel).toHaveBeenCalled();
    act(() => result.current.reset());
    expect(result.current.text).toBe("");
  });

  it("drops what still comes for the question before", async () => {
    const { result } = renderHook(() => useTextStream());
    let answerLate!: (body: TextStreamBody) => void;
    const first = vi.fn();
    act(() => {
      const source = () => new Promise<TextStreamBody>((done) => (answerLate = done));
      result.current.start(source).then(first);
    });
    act(() => void result.current.start(() => streamOf(["new"])));
    const late = openStream();
    answerLate(late.body);
    late.write.enqueue("old");
    await settle();
    expect(first).toHaveBeenCalledWith({ reason: "stopped", text: "" });
    expect(result.current).toMatchObject({ text: "new", status: "idle" });
    expect(late.cancel).toHaveBeenCalled();
  });

  it("keeps what came before a fault, and tries the same again", async () => {
    const { result } = renderHook(() => useTextStream());
    expect(result.current.retry()).toBeNull();
    const broken = openStream();
    const source = vi
      .fn()
      .mockReturnValueOnce(broken.body)
      .mockReturnValueOnce(streamOf(["Half an answer"]));
    act(() => void result.current.start(source));
    broken.write.enqueue("Half");
    await settle();
    broken.write.error(new Error("The line was cut"));
    await settle();
    expect(result.current).toMatchObject({
      text: "Half",
      status: "error",
      error: new Error("The line was cut"),
    });
    act(() => void result.current.retry());
    expect(result.current).toMatchObject({ text: "", status: "submitted", error: null });
    await settle();
    expect(result.current).toMatchObject({ text: "Half an answer", status: "idle" });
  });

  it("leaves the answer of a server that said no to the app", async () => {
    const { result } = renderHook(() => useTextStream());
    const source = vi.fn(async (_signal: AbortSignal) =>
      answerOf('{"why":"Too long"}', "application/json", { status: 413 }),
    );
    const how = await act(() => result.current.start(source));
    expect(how).toMatchObject({ reason: "failed", text: "" });
    expect(result.current.status).toBe("error");
    expect(source.mock.calls[0]?.[0].aborted).toBe(false);
    const { error } = result.current;
    expect(error instanceof TextStreamError && (await error.response.json())).toEqual({
      why: "Too long",
    });
  });

  it("asks the newest select, whose error ends it", async () => {
    const { result, rerender } = renderHook(
      ({ word }) =>
        useTextStream({
          format: "events",
          select(data, type) {
            if (type === "error") throw new Error(data);
            return data === "[DONE]" ? null : word + data;
          },
        }),
      { initialProps: { word: "a" } },
    );
    rerender({ word: "b" });
    const { body, cancel, write } = openStream();
    act(() => void result.current.start(() => body));
    write.enqueue("data: 1\n\ndata: [DONE]\n\n");
    write.enqueue("event: error\ndata: Overloaded\n\n");
    await settle();
    expect(result.current).toMatchObject({
      text: "b1",
      status: "error",
      error: new Error("Overloaded"),
    });
    expect(cancel).toHaveBeenCalled();
  });

  it("stays stopped when select stops it in the middle of a piece", async () => {
    const { result } = renderHook(() =>
      useTextStream({
        format: "lines",
        select(data) {
          if (data !== "[DONE]") return data;
          result.current.stop();
          return null;
        },
      }),
    );
    const { body, write } = openStream();
    act(() => void result.current.start(() => body));
    write.enqueue("a\n");
    await settle();
    paint();
    write.enqueue("[DONE]\nb\nc\n");
    await settle();
    paint();
    expect(result.current).toMatchObject({ text: "a", status: "idle" });
  });

  it("ends when the component goes, and works in StrictMode", async () => {
    const { result, unmount } = renderHook(() => useTextStream(), { wrapper: StrictMode });
    const functions = [result.current.start, result.current.stop];
    let signal: AbortSignal | undefined;
    const source = vi.fn((given: AbortSignal) => {
      signal = given;
      return openStream().body;
    });
    const ended = vi.fn();
    act(() => void result.current.start(source).then(ended));
    expect(result.current.status).toBe("submitted");
    expect([result.current.start, result.current.stop]).toEqual(functions);
    unmount();
    expect(signal?.aborted).toBe(true);
    await settle();
    expect(ended).toHaveBeenCalledWith({ reason: "stopped", text: "" });
    expect(await result.current.start(source)).toEqual({ reason: "stopped", text: "" });
    expect(source).toHaveBeenCalledTimes(1);
  });

  it("is idle on a server", () => {
    expect(renderToString(<Status />)).toBe("<p>idle</p>");
  });
});
