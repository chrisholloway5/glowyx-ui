import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answerCalls, type WorkerReply } from "./answer-calls.js";

let sent: WorkerReply[] = [];
let post: ReturnType<typeof vi.fn>;
let hear: (data: unknown) => void = () => {};
let time = 0;

beforeEach(() => {
  sent = [];
  time = 0;
  post = vi.fn((message: WorkerReply) => {
    // As a browser copies it: a function throws a DataCloneError.
    sent.push(structuredClone(message));
  });
  vi.stubGlobal("DedicatedWorkerGlobalScope", class {});
  vi.stubGlobal("postMessage", post);
  vi.stubGlobal("addEventListener", (_: string, listener: (event: unknown) => void) => {
    hear = (data) => listener({ data });
  });
  vi.spyOn(performance, "now").mockImplementation(() => time);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const call = (id: number, input?: unknown) => hear({ glowyx: "call", id, input });
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe("answerCalls", () => {
  it("answers each call under its number, one at a time and in their order", async () => {
    const log: string[] = [];
    answerCalls(async (input: number) => {
      log.push(`start ${input}`);
      await settle();
      log.push(`end ${input}`);
      return input * 2;
    });
    call(7, 1);
    call(9, 2);
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    expect(sent).toEqual([
      { glowyx: "answer", id: 7, output: 2 },
      { glowyx: "answer", id: 9, output: 4 },
    ]);
    expect(log).toEqual(["start 1", "end 1", "start 2", "end 2"]);
  });

  it("sends an error with its name, message and stack, and goes on with the next call", async () => {
    answerCalls((input: string) => {
      if (input === "word") throw "only a word";
      if (input === "nothing") throw undefined;
      if (input === "bad") throw Object.assign(new RangeError("too far"), { name: "FarError" });
      return input;
    });
    for (const [id, input] of ["bad", "word", "nothing", "good"].entries()) call(id, input);
    await settle();
    expect(sent).toMatchObject([
      { glowyx: "error", id: 0, error: { name: "FarError", message: "too far" } },
      { glowyx: "error", id: 1, error: { name: "Error", message: "only a word" } },
      { glowyx: "error", id: 2, error: { name: "Error", message: "undefined" } },
      { glowyx: "answer", id: 3, output: "good" },
    ]);
    expect(sent[0]).toHaveProperty("error.stack", expect.stringContaining("too far"));
  });

  it("gives an error that says so when the result can't be copied", async () => {
    answerCalls(() => ({ run: () => 1 }));
    call(1);
    await settle();
    expect(sent).toMatchObject([{ glowyx: "error", id: 1, error: { name: "DataCloneError" } }]);
    expect(sent[0]).toHaveProperty("error.message", expect.stringContaining("no functions"));
  });

  it("hands over the buffers that transfer names", async () => {
    answerCalls((size: number) => new Uint8Array(size), { transfer: ({ buffer }) => [buffer] });
    call(1, 4);
    await settle();
    const [{ output }, buffers] = post.mock.calls[0] as [{ output: Uint8Array }, unknown[]];
    expect(buffers).toEqual([output.buffer]);
  });

  it("sends an error when transfer itself fails", async () => {
    answerCalls(() => null as unknown as Uint8Array, { transfer: ({ buffer }) => [buffer] });
    call(1);
    await settle();
    expect(sent).toMatchObject([{ glowyx: "error", id: 1, error: { name: "TypeError" } }]);
  });

  it("leaves messages of others alone", async () => {
    const work = vi.fn();
    answerCalls(work);
    for (const data of [null, undefined, "call", 1, {}, { id: 1 }, { glowyx: "call" }]) hear(data);
    await settle();
    expect(work).not.toHaveBeenCalled();
    expect(sent).toEqual([]);
  });

  it("thins progress out, and always sends 1", async () => {
    let late = (_: number) => {};
    answerCalls((_: undefined, { progress }) => {
      late = progress;
      for (let step = 0; step <= 100; step++) {
        progress(step / 100);
        time += 1;
      }
      progress(1);
    });
    call(1);
    await settle();
    late(0.5);
    const values = sent.flatMap((message) => (message.glowyx === "progress" ? message.value : []));
    expect(values).toEqual([0, 0.5, 1]);
    expect(sent.at(-1)).toMatchObject({ glowyx: "answer" });
  });

  it("keeps progress between 0 and 1, and sends no NaN", async () => {
    answerCalls((_: undefined, { progress }) => {
      for (const value of [Number.NaN, -3, 7]) progress(value);
    });
    call(1);
    await settle();
    expect(sent.slice(0, -1)).toMatchObject([{ value: 0 }, { value: 1 }]);
  });

  it("says what is wrong when it isn't in a worker", () => {
    vi.stubGlobal("DedicatedWorkerGlobalScope", undefined);
    expect(() => answerCalls(() => 1)).toThrow(/only in a worker.*was probably imported/);
  });
});
