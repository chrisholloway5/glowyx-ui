import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileNameOf } from "../lib/file-name-of.js";
import { useDownload } from "./use-download.js";

/** An answer whose pieces the test hands out. */
function answer(headers: Record<string, string> = {}, status = 200) {
  let push!: ReadableStreamDefaultController<Uint8Array>;
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      push = controller;
    },
    cancel,
  });
  const response = new Response(body, { status, headers });
  return {
    response,
    cancel,
    give: (size: number) => act(async () => push.enqueue(new Uint8Array(size))),
    end: () => act(async () => push.close()),
    fail: () => act(async () => push.error(new Error("cut"))),
  };
}

const saved: { name: string; size: number; type: string }[] = [];
let blob: Blob;

beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((given: Blob) => {
    blob = given;
    return "blob:x";
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, size: blob.size, type: blob.type });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const hooked = () => renderHook(() => useDownload(), { wrapper: StrictMode });

function Status() {
  return createElement("p", null, useDownload().status);
}

describe("fileNameOf", () => {
  it.each([
    ['attachment; filename="report 1.pdf"', "report 1.pdf"],
    ["attachment; filename=report.csv", "report.csv"],
    ['attachment; filename="a \\"b\\"; c.txt"', 'a "b"; c.txt'],
    ["attachment; filename=\"e.txt\"; filename*=UTF-8''%e2%82%ac%20rates.txt", "€ rates.txt"],
    ["attachment; filename*=iso-8859-1'en'%A3.txt", "£.txt"],
    ["attachment; filename=plain.txt; filename*=UTF-8''%E2%82", "plain.txt"],
    ['attachment; filename="../../etc/passwd"', "passwd"],
    ['attachment; filename="C:\\\\temp\\\\x.exe"', "x.exe"],
    ["attachment; filename*=UTF-8''a%0d%0a%E2%80%AEgpj.exe", "agpj.exe"],
    ['attachment; filename=".."', null],
    ["attachment", null],
    ["", null],
  ])("reads %s", (header, name) => {
    expect(fileNameOf(new Response(null, { headers: { "content-disposition": header } }))).toBe(
      name,
    );
  });
});

describe("useDownload", () => {
  it("counts what comes and saves it under the name of the answer", async () => {
    const { response, give, end } = answer({
      "content-length": "10",
      "content-type": "text/csv",
      "content-disposition": "attachment; filename=list.csv",
    });
    const fetch = vi.fn(async () => response);
    vi.stubGlobal("fetch", fetch);
    const hook = hooked();
    let done!: Promise<void>;
    act(() => {
      done = hook.result.current.download("/export");
    });
    expect(hook.result.current.status).toBe("loading");
    act(() => expect(hook.result.current.download("/other")).toBe(done));
    await give(4);
    await waitFor(() => expect(hook.result.current).toMatchObject({ total: 10 }));
    await new Promise((next) => setTimeout(next, 120));
    await give(6);
    expect(hook.result.current).toMatchObject({ loaded: 10, progress: 100 });
    await end();
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
    expect(saved).toEqual([{ name: "list.csv", size: 10, type: "text/csv" }]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("takes the name that was given, or the end of the address", async () => {
    const hook = hooked();
    vi.stubGlobal("fetch", async () => new Response("abc"));
    await act(() => hook.result.current.download("/files/a%20b.txt?x=1"));
    await act(() => hook.result.current.download("/files/a.txt", { name: "mine.txt" }));
    await act(() => hook.result.current.download("/"));
    await act(() => hook.result.current.download(async () => new Response(null)));
    await act(() => hook.result.current.download(new Request("http://localhost/in/r.bin")));
    expect(saved.map((one) => one.name)).toEqual([
      "a b.txt",
      "mine.txt",
      "download",
      "download",
      "r.bin",
    ]);
  });

  it("shows the amount when no length is given, or the answer is packed, or more comes", async () => {
    const hook = hooked();
    for (const headers of [
      {} as Record<string, string>,
      { "content-length": "3", "content-encoding": "gzip" },
      { "content-length": "3" },
    ]) {
      const { response, give, end } = answer(headers);
      act(() => void hook.result.current.download(async () => response));
      await give(5);
      await end();
      await waitFor(() => expect(hook.result.current.status).toBe("success"));
      expect(hook.result.current).toMatchObject({ loaded: 5, total: undefined });
      expect(hook.result.current.progress).toBeUndefined();
    }
  });

  it("fails when less came than was said", async () => {
    const hook = hooked();
    const { response, give, end } = answer({ "content-length": "9" });
    act(() => void hook.result.current.download(async () => response));
    await give(5);
    await end();
    await waitFor(() => expect(hook.result.current.status).toBe("error"));
    expect(saved).toEqual([]);
  });

  it("stops in the middle, and a late piece saves nothing", async () => {
    const hook = hooked();
    const { response, give, cancel } = answer();
    let signal!: AbortSignal;
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      signal = init.signal as AbortSignal;
      return response;
    });
    act(() => void hook.result.current.download("/big"));
    await give(5);
    act(() => hook.result.current.stop());
    act(() => hook.result.current.stop());
    expect(signal.aborted).toBe(true);
    await waitFor(() => expect(cancel).toHaveBeenCalled());
    expect(hook.result.current).toMatchObject({ status: "idle", loaded: 0 });
    expect(saved).toEqual([]);
  });

  it("doesn't let what was stopped report on the next one", async () => {
    const hook = hooked();
    const gives: ((response: Response) => void)[] = [];
    const slow = () => new Promise<Response>((resolve) => gives.push(resolve));
    act(() => void hook.result.current.download(slow));
    act(() => hook.result.current.stop());
    act(() => void hook.result.current.download(slow));
    const old = answer({}, 500);
    await act(async () => gives[0]?.(old.response));
    expect(old.cancel).toHaveBeenCalled();
    expect(hook.result.current.status).toBe("loading");
    await act(async () => gives[1]?.(new Response("new")));
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
    expect(saved).toHaveLength(1);
  });

  it("gives the words of a server that refuses", async () => {
    const hook = hooked();
    const refuse = (body: string, type: string) =>
      act(() =>
        hook.result.current.download(
          async () =>
            new Response(body, {
              status: 403,
              statusText: "Forbidden",
              headers: { "content-type": type },
            }),
        ),
      );
    await refuse(" Ask your admin. ", "text/plain");
    expect(hook.result.current.status).toBe("error");
    expect(hook.result.current.error).toMatchObject({ message: "Ask your admin.", status: 403 });
    await refuse("<h1>no</h1>", "text/html");
    expect(hook.result.current.error).toMatchObject({ message: "403 Forbidden" });
    await refuse("x".repeat(900), "text/plain");
    expect((hook.result.current.error as Error).message).toHaveLength(500);
  });

  it("writes to the chosen file where the browser can", async () => {
    const file = {
      write: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      abort: vi.fn(async () => {}),
    };
    const picker = vi.fn(async () => ({ createWritable: async () => file }));
    vi.stubGlobal("showSaveFilePicker", picker);
    vi.stubGlobal("fetch", async () => new Response("hello"));
    const hook = hooked();
    await act(() => hook.result.current.download("/a.txt", { as: "ask" }));
    expect(picker).toHaveBeenCalledWith({ suggestedName: "a.txt" });
    expect(file.write).toHaveBeenCalledTimes(1);
    expect(file.close).toHaveBeenCalled();
    expect(hook.result.current.status).toBe("success");
    expect(saved).toEqual([]);

    const { response, give, fail } = answer();
    act(() => void hook.result.current.download(async () => response, { as: "ask" }));
    await give(1);
    await fail();
    await waitFor(() => expect(hook.result.current.status).toBe("error"));
    expect(file.abort).toHaveBeenCalled();
  });

  it("does nothing when the window that asks is closed, and saves to the downloads where it can't ask", async () => {
    const fetch = vi.fn(async () => new Response("x"));
    vi.stubGlobal("fetch", fetch);
    const hook = hooked();
    vi.stubGlobal("showSaveFilePicker", async () => {
      throw new DOMException("closed", "AbortError");
    });
    await act(() => hook.result.current.download("/a", { as: "ask" }));
    expect(hook.result.current.status).toBe("idle");
    expect(fetch).not.toHaveBeenCalled();
    vi.stubGlobal("showSaveFilePicker", async () => {
      throw new DOMException("no press", "SecurityError");
    });
    await act(() => hook.result.current.download("/a", { as: "ask" }));
    vi.stubGlobal("showSaveFilePicker", undefined);
    await act(() => hook.result.current.download("/b", { as: "ask" }));
    expect(saved.map((one) => one.name)).toEqual(["a", "b"]);
  });

  it("ends on unmount, and does nothing after", async () => {
    const hook = hooked();
    const { response, cancel, give } = answer();
    act(() => void hook.result.current.download(async () => response));
    await give(1);
    const { download } = hook.result.current;
    hook.unmount();
    await waitFor(() => expect(cancel).toHaveBeenCalled());
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await download("/x");
    expect(fetch).not.toHaveBeenCalled();
    expect(saved).toEqual([]);
  });

  it("does nothing on a server", () => {
    expect(renderToString(createElement(Status))).toBe("<p>idle</p>");
  });
});
