import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../test/pass-time.js";
import { attempt, sendWithProgress } from "../lib/send-with-progress.js";
import { type UseUploadOptions, useUpload } from "./use-upload.js";

/** A server whose pieces the test answers by hand. */
function server(have?: () => number[]) {
  const pieces: {
    index: number;
    size: number;
    signal: AbortSignal;
    onProgress: (percent: number) => void;
    give: (tag?: string) => Promise<void>;
    fail: () => Promise<void>;
  }[] = [];
  const begin = vi.fn(async (_: File, { id }: { id?: string | undefined }) => ({
    id: id ?? "u1",
    have: have?.(),
  }));
  const send = vi.fn(
    ({ index, piece, signal, onProgress }: Parameters<UseUploadOptions["send"]>[0]) =>
      new Promise<{ tag?: string | undefined } | undefined>((resolve, reject) => {
        pieces.push({
          index,
          size: piece.size,
          signal,
          onProgress,
          give: (tag) => act(async () => resolve(tag ? { tag } : undefined)),
          fail: () => act(async () => reject(new Error("cut"))),
        });
      }),
  );
  const finish = vi.fn<UseUploadOptions["finish"]>(async () => {});
  const piece = (at: number) => pieces[at] as (typeof pieces)[number];
  return { begin, send, finish, pieces, piece };
}

const file = (size = 10, name = "film.mp4") =>
  new File([new Uint8Array(size)], name, { lastModified: 5 });

function uploads(options: UseUploadOptions) {
  return renderHook(() => useUpload(options), { wrapper: StrictMode });
}

let online = true;

beforeEach(() => {
  online = true;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useUpload", () => {
  it("sends five pieces though one fails twice, and puts them together", async () => {
    vi.useFakeTimers();
    const { begin, send, finish, piece } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 2, atOnce: 2 });
    act(() => hook.result.current.upload(file()));
    act(() => hook.result.current.upload(file()));
    await passTime(0);
    expect(begin).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(2);
    await piece(0).fail();
    await passTime(1000);
    expect(piece(2).index).toBe(0);
    await piece(2).fail();
    await passTime(2000);
    expect(piece(3).index).toBe(0);
    await piece(3).give("t0");
    for (const at of [1, 4, 5, 6]) {
      await piece(at).give(`t${piece(at).index}`);
      await passTime(100);
    }
    await passTime(0);
    expect(finish).toHaveBeenCalledWith(
      expect.objectContaining({ id: "u1", tags: ["t0", "t1", "t2", "t3", "t4"] }),
    );
    expect(hook.result.current.files).toMatchObject([
      {
        id: "film.mp4/10/5",
        file: { name: "film.mp4", size: 10 },
        status: "success",
        progress: 100,
      },
    ]);
  });

  it("gives up a file after so many tries, stops the other pieces, and goes on when told", async () => {
    vi.useFakeTimers();
    const { begin, send, finish, piece } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 5, tries: 0 });
    act(() => hook.result.current.upload(file()));
    await passTime(0);
    await piece(1).give();
    await piece(0).fail();
    await passTime(200);
    expect(hook.result.current.files[0]).toMatchObject({ status: "error", paused: false });
    expect(hook.result.current.files[0]?.error).toMatchObject({ message: "cut" });
    expect(finish).not.toHaveBeenCalled();
    act(() => hook.result.current.resume());
    await passTime(0);
    // The piece that arrived isn't sent again.
    expect(send).toHaveBeenCalledTimes(3);
    expect(piece(2).index).toBe(0);
  });

  it("aborts the other pieces when one is lost", async () => {
    const { begin, send, finish, piece } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 5, tries: 0 });
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    await piece(0).fail();
    expect(piece(1).signal.aborted).toBe(true);
  });

  it("pauses, and goes on with what the server has", async () => {
    let have: number[] = [];
    const { begin, send, finish, piece, pieces } = server(() => have);
    const hook = uploads({ begin, send, finish, pieceSize: 2, atOnce: 1 });
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(pieces).toHaveLength(1));
    await piece(0).give("t0");
    act(() => hook.result.current.pause("film.mp4/10/5"));
    expect(piece(1).signal.aborted).toBe(true);
    await waitFor(() =>
      expect(hook.result.current.files[0]).toMatchObject({ status: "idle", paused: true }),
    );
    have = [0, 1, 2, 99];
    act(() => hook.result.current.resume("film.mp4/10/5"));
    await waitFor(() => expect(pieces).toHaveLength(3));
    expect(begin).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ id: "u1" }),
    );
    expect(piece(2).index).toBe(3);
    await piece(2).give("t3");
    await waitFor(() => expect(pieces).toHaveLength(4));
    await piece(3).give("t4");
    await waitFor(() => expect(finish).toHaveBeenCalled());
    expect(finish.mock.calls[0]?.[0].tags).toEqual(["t0", undefined, undefined, "t3", "t4"]);
  });

  it("begins from the start when the server has forgotten the upload", async () => {
    let next = 0;
    const { send, finish, piece, pieces } = server();
    const begin = vi.fn(async () => ({ id: `u${++next}` }));
    const hook = uploads({ begin, send, finish, pieceSize: 5, atOnce: 1 });
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(pieces).toHaveLength(1));
    await piece(0).give();
    act(() => hook.result.current.pause());
    act(() => hook.result.current.resume());
    await waitFor(() => expect(pieces).toHaveLength(3));
    expect(piece(2).index).toBe(0);
  });

  it("remembers what it sent for after a new load, and forgets it when done", async () => {
    const first = server();
    const options = { pieceSize: 5, atOnce: 1, rememberKey: "up" };
    const one = uploads({ ...first, ...options });
    act(() => one.result.current.upload(file()));
    await waitFor(() => expect(first.pieces).toHaveLength(1));
    await first.piece(0).give("t0");
    await waitFor(() => expect(localStorage.getItem("up")).toContain("t0"));
    one.unmount();
    expect(first.piece(1).signal.aborted).toBe(true);

    const second = server();
    const two = uploads({ ...second, ...options, pieceSize: 2 });
    act(() => two.result.current.upload(file()));
    await waitFor(() => expect(second.pieces).toHaveLength(1));
    expect(second.begin).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: "u1" }),
    );
    // The size of the pieces is that of the upload, not of today.
    expect(second.piece(0)).toMatchObject({ index: 1, size: 5 });
    await second.piece(0).give("t1");
    await waitFor(() => expect(second.finish).toHaveBeenCalled());
    expect(second.finish.mock.calls[0]?.[0].tags).toEqual(["t0", "t1"]);
    await waitFor(() => expect(localStorage.getItem("up")).toContain("{}"));
  });

  it("waits while the browser is offline, and uses up no try", async () => {
    const { begin, send, finish, piece, pieces } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 10, tries: 0 });
    online = false;
    act(() => hook.result.current.upload(file()));
    await act(async () => {});
    expect(begin).not.toHaveBeenCalled();
    online = true;
    act(() => void window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(pieces).toHaveLength(1));
    online = false;
    await piece(0).fail();
    expect(hook.result.current.files[0]?.status).toBe("loading");
    online = true;
    act(() => void window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(pieces).toHaveLength(2));
  });

  it("can be paused while it waits for the network", async () => {
    const { begin, send, finish } = server();
    const hook = uploads({ begin, send, finish });
    online = false;
    act(() => hook.result.current.upload(file()));
    await act(async () => {});
    act(() => hook.result.current.pause());
    online = true;
    await act(async () => void window.dispatchEvent(new Event("online")));
    expect(begin).not.toHaveBeenCalled();
  });

  it("frees everything on cancel", async () => {
    const { begin, send, finish, piece, pieces } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 5, atOnce: 1, rememberKey: "up" });
    act(() => hook.result.current.upload(file()));
    act(() => hook.result.current.upload(file(3, "note.txt")));
    await waitFor(() => expect(pieces).toHaveLength(1));
    await piece(0).give("t0");
    act(() => hook.result.current.cancel("film.mp4/10/5"));
    expect(piece(1).signal.aborted).toBe(true);
    await piece(1).give("late");
    expect(hook.result.current.files.map((one) => one.file.name)).toEqual(["note.txt"]);
    await waitFor(() => expect(localStorage.getItem("up")).not.toContain("film"));
    act(() => hook.result.current.cancel());
    expect(hook.result.current.files).toEqual([]);
    expect(finish).not.toHaveBeenCalled();
  });

  it("never shows less than before, and tells the speed and what is left", async () => {
    vi.useFakeTimers();
    const { begin, send, finish, piece } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 100, atOnce: 1 });
    act(() => hook.result.current.upload(file(200)));
    await passTime(0);
    await passTime(1000);
    act(() => piece(0).onProgress(50));
    await passTime(200);
    expect(hook.result.current.files[0]).toMatchObject({ progress: 25 });
    expect(hook.result.current.files[0]?.speed).toBeCloseTo(50, -1);
    expect(hook.result.current.files[0]?.left).toBeCloseTo(3, 0);
    await piece(0).fail();
    await passTime(1000);
    act(() => piece(1).onProgress(10));
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(25);
    act(() => piece(1).onProgress(1000));
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(50);
    await piece(1).give();
    await passTime(200);
    // Not full before the server has said so.
    act(() => piece(2).onProgress(100));
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(99);
    await piece(2).give();
    await passTime(200);
    expect(hook.result.current.files[0]).toMatchObject({ progress: 100, status: "success" });
    expect(hook.result.current.files[0]?.speed).toBeUndefined();
  });

  it("sends nothing for a file of no bytes, and finishes it", async () => {
    const { begin, send, finish } = server();
    const hook = uploads({ begin, send, finish });
    act(() => hook.result.current.upload(file(0)));
    await waitFor(() => expect(hook.result.current.files[0]?.status).toBe("success"));
    expect(send).not.toHaveBeenCalled();
    expect(finish).toHaveBeenCalledWith(expect.objectContaining({ tags: [] }));
  });

  it("reads the same file anew when it is handed in, and no other", async () => {
    const { begin, send, finish, pieces } = server();
    const hook = uploads({ begin, send, finish });
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(pieces).toHaveLength(1));
    act(() => hook.result.current.pause());
    const same = file();
    act(() => hook.result.current.resume("film.mp4/10/5", same));
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(2));
    expect(begin.mock.lastCall?.[0]).toBe(same);
    act(() => hook.result.current.pause());
    act(() => hook.result.current.resume("film.mp4/10/5", file(11)));
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(3));
    expect(begin.mock.lastCall?.[0]).toBe(same);
  });
});

describe("useUpload, the fine print", () => {
  it("uses the functions and numbers of the last drawing", async () => {
    const first = server();
    const second = server();
    const hook = renderHook((options: UseUploadOptions) => useUpload(options), {
      initialProps: first as UseUploadOptions,
    });
    hook.rerender(second);
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(second.pieces).toHaveLength(1));
    expect(first.begin).not.toHaveBeenCalled();
  });

  it("sends each piece with the functions of today, such as with a new token", async () => {
    const first = server();
    const second = server();
    const options = { pieceSize: 5, atOnce: 1 };
    const hook = renderHook((given: UseUploadOptions) => useUpload(given), {
      initialProps: { ...first, ...options } as UseUploadOptions,
    });
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(first.pieces).toHaveLength(1));
    hook.rerender({ ...second, ...options });
    await first.piece(0).give();
    await waitFor(() => expect(second.pieces).toHaveLength(1));
    expect(first.pieces).toHaveLength(1);
    await second.piece(0).give();
    await waitFor(() => expect(second.finish).toHaveBeenCalledTimes(1));
    expect(first.finish).not.toHaveBeenCalled();
  });

  it("doesn't ask again a server that has refused for good", async () => {
    vi.useFakeTimers();
    const refusal = new Error("too large");
    const { begin, send, finish, piece } = server();
    const shouldRetry = vi.fn((error: unknown) => error !== refusal);
    const hook = uploads({ begin, send, finish, shouldRetry });
    begin.mockRejectedValueOnce(refusal);
    act(() => hook.result.current.upload(file()));
    await passTime(200);
    expect(hook.result.current.files[0]).toMatchObject({ status: "error", error: refusal });
    expect(begin).toHaveBeenCalledTimes(1);

    act(() => hook.result.current.resume());
    await passTime(0);
    await piece(0).fail();
    await passTime(1000);
    expect(shouldRetry).toHaveBeenLastCalledWith(expect.objectContaining({ message: "cut" }), 1);
    finish.mockRejectedValueOnce(refusal);
    await piece(1).give();
    await passTime(200);
    expect(hook.result.current.files[0]).toMatchObject({ status: "error", error: refusal });
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it("forgets only what was cancelled, also while it was being opened", async () => {
    let open!: (answer: { id: string }) => void;
    const { send, finish, piece, pieces } = server();
    const begin = vi.fn<UseUploadOptions["begin"]>(async (given) => ({ id: given.name }));
    const hook = uploads({ begin, send, finish, pieceSize: 5, atOnce: 1, rememberKey: "two" });
    act(() => hook.result.current.upload(file(10, "a")));
    await waitFor(() => expect(pieces).toHaveLength(1));
    await piece(0).give("t0");
    act(() => hook.result.current.pause());
    act(() => hook.result.current.upload(file(10, "b")));
    await waitFor(() => expect(pieces).toHaveLength(3));
    act(() => hook.result.current.cancel("b/10/5"));
    await waitFor(() => expect(localStorage.getItem("two")).not.toContain('"b/10/5"'));
    expect(localStorage.getItem("two")).toContain('"a/10/5"');

    begin.mockReturnValueOnce(
      new Promise((resolve) => {
        open = resolve;
      }),
    );
    act(() => hook.result.current.upload(file(10, "c")));
    act(() => hook.result.current.cancel("c/10/5"));
    await act(async () => open({ id: "never" }));
    act(() => hook.result.current.upload(file(10, "c")));
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(4));
    expect(begin.mock.lastCall?.[1].id).toBeUndefined();
  });

  it("stores the id before the first piece has arrived", async () => {
    const { begin, send, finish } = server();
    const hook = uploads({ begin, send, finish, rememberKey: "early" });
    act(() => hook.result.current.upload(file()));
    await waitFor(() => expect(localStorage.getItem("early")).toContain("u1"));
  });

  it("knows a piece without a tag after a new load", async () => {
    const first = server();
    const options = { pieceSize: 5, atOnce: 1, rememberKey: "bare" };
    const one = uploads({ ...first, ...options });
    act(() => one.result.current.upload(file()));
    await waitFor(() => expect(first.pieces).toHaveLength(1));
    await first.piece(0).give();
    await waitFor(() => expect(localStorage.getItem("bare")).toContain('"0"'));
    one.unmount();
    const second = server();
    const two = uploads({ ...second, ...options });
    act(() => two.result.current.upload(file()));
    await waitFor(() => expect(second.pieces).toHaveLength(1));
    expect(second.piece(0).index).toBe(1);
    expect(two.result.current.files[0]?.progress).toBe(50);
    await second.piece(0).give();
    await waitFor(() => expect(second.finish).toHaveBeenCalled());
    expect(second.finish.mock.calls[0]?.[0].tags).toStrictEqual([undefined, undefined]);
  });

  it("counts each piece once, and hears nothing of one that has ended", async () => {
    vi.useFakeTimers();
    const { begin, send, finish, piece } = server();
    const hook = uploads({ begin, send, finish, pieceSize: 100, atOnce: 1 });
    act(() => hook.result.current.upload(file(400)));
    await passTime(1000);
    expect(hook.result.current.files[0]?.speed).toBeUndefined();
    await piece(0).give();
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(25);
    act(() => piece(0).onProgress(100));
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(25);
    act(() => piece(1).onProgress(50));
    act(() => hook.result.current.pause());
    act(() => piece(1).onProgress(100));
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(37.5);
    act(() => hook.result.current.resume());
    await passTime(200);
    expect(hook.result.current.files[0]?.speed).toBeUndefined();
  });

  it("shows no time left for a file that has arrived, and no odd number for one of no bytes", async () => {
    vi.useFakeTimers();
    const { begin, send, finish, piece } = server();
    let end!: () => void;
    finish.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        end = resolve;
      }),
    );
    const hook = uploads({ begin, send, finish });
    act(() => hook.result.current.upload(file(0)));
    await passTime(200);
    expect(hook.result.current.files[0]?.progress).toBe(0);
    await act(async () => end());
    await passTime(200);
    act(() => hook.result.current.upload(file(100, "x")));
    await passTime(1000);
    act(() => piece(0).onProgress(50));
    await passTime(200);
    expect(hook.result.current.files[1]?.left).toBeGreaterThan(0);
    await piece(0).give();
    await passTime(200);
    expect(hook.result.current.files[1]).toMatchObject({ status: "success", left: undefined });
  });
});

describe("attempt", () => {
  it("tries so many times more, with a pause before each", async () => {
    vi.useFakeTimers();
    const task = vi.fn(async () => {
      throw new Error("no");
    });
    const done = expect(attempt(task, 2, new AbortController().signal)).rejects.toThrow("no");
    await passTime(0);
    expect(task).toHaveBeenCalledTimes(1);
    await passTime(5000);
    await done;
    expect(task).toHaveBeenCalledTimes(3);
  });

  it("waits as long as the server asks, and doesn't repeat what was aborted elsewhere", async () => {
    vi.useFakeTimers();
    const task = vi.fn(async () => {
      if (task.mock.calls.length === 1) throw new Error("busy");
      throw new DOMException("elsewhere", "AbortError");
    });
    const { signal } = new AbortController();
    const done = expect(
      attempt(task, 5, signal, (error) => ((error as Error).message === "busy" ? 9000 : true)),
    ).rejects.toThrow("elsewhere");
    await passTime(8900);
    expect(task).toHaveBeenCalledTimes(1);
    await passTime(200);
    expect(task).toHaveBeenCalledTimes(2);
    const plain = vi.fn(async () => {
      throw new DOMException("elsewhere", "AbortError");
    });
    await expect(attempt(plain, 5, signal)).rejects.toThrow("elsewhere");
    expect(plain).toHaveBeenCalledTimes(1);
    await passTime(60_000);
    await done;
  });

  it("neither starts nor repeats once it is stopped, also while there is no network", async () => {
    const controller = new AbortController();
    const task = vi.fn(async () => {
      controller.abort(new Error("enough"));
      throw new Error("no");
    });
    await expect(attempt(task, 5, controller.signal)).rejects.toThrow("enough");
    await expect(attempt(task, 5, controller.signal)).rejects.toThrow("enough");
    expect(task).toHaveBeenCalledTimes(1);

    online = false;
    const waiting = new AbortController();
    const removed = vi.spyOn(window, "removeEventListener");
    const stopped = attempt(task, 5, waiting.signal);
    waiting.abort(new Error("gone"));
    await expect(stopped).rejects.toThrow("gone");
    expect(removed).toHaveBeenCalledWith("online", expect.any(Function));
  });
});

describe("sendWithProgress", () => {
  class Request {
    static last: Request;
    upload: { onprogress?: (event: object) => void } = {};
    onload?: () => void;
    onerror?: () => void;
    onabort?: () => void;
    status = 201;
    responseText = "ok";
    headers: string[] = [];
    method = "";
    body: unknown;
    constructor() {
      Request.last = this;
    }
    open(method: string) {
      this.method = method;
    }
    setRequestHeader(name: string, value: string) {
      this.headers.push(`${name}: ${value}`);
    }
    send(body: unknown) {
      this.body = body;
    }
    abort() {
      this.onabort?.();
    }
  }

  beforeEach(() => vi.stubGlobal("XMLHttpRequest", Request));
  afterEach(() => vi.unstubAllGlobals());

  it("tells how much has gone and what came back", async () => {
    const onProgress = vi.fn();
    const sent = sendWithProgress("/a", "body", {
      onProgress,
      method: "PUT",
      headers: { "x-a": "1" },
    });
    Request.last.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 4 });
    Request.last.upload.onprogress?.({ lengthComputable: false, loaded: 2, total: 0 });
    Request.last.onload?.();
    await expect(sent).resolves.toEqual({ status: 201, text: "ok" });
    expect(onProgress.mock.calls).toEqual([[25]]);
    expect(Request.last).toMatchObject({ method: "PUT", headers: ["x-a: 1"], body: "body" });
  });

  it("lets go of the signal however it ends, and ignores a total that says nothing", async () => {
    const controller = new AbortController();
    const removed = vi.spyOn(controller.signal, "removeEventListener");
    const onProgress = vi.fn();
    const one = sendWithProgress("/a", "x", { signal: controller.signal, onProgress });
    Request.last.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 0 });
    Request.last.upload.onprogress?.({ lengthComputable: false, loaded: 1, total: 4 });
    Request.last.onload?.();
    await one;
    const two = sendWithProgress("/a", "x", { signal: controller.signal });
    expect(Request.last.upload.onprogress).toBeUndefined();
    Request.last.onerror?.();
    await two.catch(() => {});
    const three = sendWithProgress("/a", "x", { signal: controller.signal });
    Request.last.abort();
    await three.catch(() => {});
    expect(removed).toHaveBeenCalledTimes(3);
    expect(onProgress).not.toHaveBeenCalled();
  });

  it("rejects without an answer, and when stopped", async () => {
    const lost = sendWithProgress("/a", "body");
    expect(Request.last.method).toBe("POST");
    Request.last.onerror?.();
    await expect(lost).rejects.toThrow("Failed to send");

    // As when the browser leaves the page.
    const left = sendWithProgress("/a", "body");
    Request.last.abort();
    await expect(left).rejects.toBeInstanceOf(TypeError);

    const controller = new AbortController();
    const stopped = sendWithProgress("/a", "body", { signal: controller.signal });
    controller.abort(new Error("enough"));
    await expect(stopped).rejects.toThrow("enough");
    await expect(sendWithProgress("/a", "x", { signal: controller.signal })).rejects.toThrow(
      "enough",
    );
  });
});
