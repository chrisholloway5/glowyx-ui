import { act, renderHook, waitFor } from "@testing-library/react";
import * as React from "react";
import {
  type ComponentType,
  createElement,
  type ReactNode,
  StrictMode,
  useLayoutEffect,
} from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileNameOf } from "../lib/file-name-of.js";
import { useDownload } from "./use-download.js";

// Since React 19.2.
const Activity = (
  React as { Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }> }
).Activity;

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
    // Sent as UTF-8, which a header is read as something else.
    ['attachment; filename="\u00c3\u009cbersicht.pdf"', "Übersicht.pdf"],
    ['attachment; filename="caf\u00e9.pdf"', "café.pdf"],
    ["attachment; filename*=iso-8859-1'en'%A3.txt", "£.txt"],
    ["attachment; filename=plain.txt; filename*=UTF-8''%E2%82", "plain.txt"],
    ['attachment; filename="../../etc/passwd"', "passwd"],
    ['attachment; filename="C:\\\\temp\\\\x.exe"', "x.exe"],
    ["attachment; filename*=UTF-8''a%0d%0a%E2%80%AEgpj.exe", "agpj.exe"],
    ['attachment; filename=".."', null],
    ['attachment; filename="."', null],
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

  it.each([
    [
      "application/xml",
      "<Error><Code>SignatureDoesNotMatch</Code><AWSAccessKeyId>AK1</AWSAccessKeyId></Error>",
      "403 Forbidden",
    ],
    ["", "secret=1", "403 Forbidden"],
    ["application/json", '{"error":"Ask your admin.","token":"t1"}', "Ask your admin."],
    ["application/problem+json", '{"title":"No","detail":"Only for owners"}', "Only for owners"],
    ["application/json", '{"message":{"token":"t1"}}', "403 Forbidden"],
    ["application/json", '"t1"', "403 Forbidden"],
    ["application/json", "null", "403 Forbidden"],
    ["application/json", "{broken", "403 Forbidden"],
    ["text/plain", "It broke\n   at /srv/app.js\n\nauthorization: Bearer t1", "It broke"],
  ])("shows of a refusal in %s no more than its words: %s", async (type, body, message) => {
    const hook = hooked();
    const headers = { "content-type": type };
    await act(() =>
      hook.result.current.download(
        async () => new Response(body, { status: 403, statusText: "Forbidden", headers }),
      ),
    );
    expect(hook.result.current.error).toMatchObject({ message, status: 403 });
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
    await act(async () => {});
    await waitFor(() => expect(cancel).toHaveBeenCalled());
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await download("/x");
    expect(fetch).not.toHaveBeenCalled();
    expect(saved).toEqual([]);
  });

  it("shows the length before the first piece, and counts ten times a second at most", async () => {
    let now = 1000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const hook = hooked();
    const { response, give, end } = answer({
      "content-length": "30",
      "content-encoding": "identity",
    });
    act(() => void hook.result.current.download(async () => response));
    await waitFor(() => expect(hook.result.current.total).toBe(30));
    await give(5);
    expect(hook.result.current).toMatchObject({ loaded: 5, speed: undefined });
    now += 50;
    await give(5);
    expect(hook.result.current.loaded).toBe(5);
    now += 950;
    await give(5);
    expect(hook.result.current).toMatchObject({ loaded: 15, speed: 15, progress: 50 });
    now += 50;
    await give(1);
    expect(hook.result.current.loaded).toBe(15);
    await end();
    // What came is kept with the fault.
    await waitFor(() => expect(hook.result.current.status).toBe("error"));
    expect(hook.result.current).toMatchObject({ loaded: 15, speed: undefined });
  });

  it("takes no length from a packed answer, or from none", async () => {
    const hook = hooked();
    for (const headers of [
      { "content-length": "30", "content-encoding": "br" },
      { "content-length": "0" },
    ]) {
      const { response, end } = answer(headers);
      act(() => void hook.result.current.download(async () => response));
      await act(async () => {});
      expect(hook.result.current).toMatchObject({ status: "loading", total: undefined });
      await end();
    }
  });

  it("names a kind and a name where the answer has none", async () => {
    const hook = hooked();
    const { response, give, end } = answer();
    Object.defineProperty(response, "url", { value: "http://localhost/r/data.bin" });
    act(() => void hook.result.current.download(async () => response));
    await give(1);
    await end();
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
    expect(saved).toEqual([{ name: "data.bin", size: 1, type: "application/octet-stream" }]);
    await act(() => hook.result.current.download(async () => new Response(null, { status: 404 })));
    expect(hook.result.current.error).toMatchObject({ message: "404" });
    const picker = vi.fn(async () => {
      throw new DOMException("closed", "AbortError");
    });
    vi.stubGlobal("showSaveFilePicker", picker);
    await act(() => hook.result.current.download(async () => new Response("x"), { as: "ask" }));
    expect(picker).toHaveBeenCalledWith({ suggestedName: "download" });
  });

  it("saves nothing that arrives after stop", async () => {
    const hook = hooked();
    let give!: (response: Response) => void;
    act(
      () =>
        void hook.result.current.download(
          () =>
            new Promise<Response>((resolve) => {
              give = resolve;
            }),
        ),
    );
    act(() => hook.result.current.stop());
    await act(async () => give(new Response("late")));
    await act(async () => {});
    expect(saved).toEqual([]);
  });

  it("stops while the person chooses, while it writes and while it closes", async () => {
    const hook = hooked();
    const fetch = vi.fn(async () => new Response("hello"));
    vi.stubGlobal("fetch", fetch);
    let pick!: (handle: unknown) => void;
    vi.stubGlobal(
      "showSaveFilePicker",
      () =>
        new Promise((resolve) => {
          pick = resolve;
        }),
    );
    act(() => void hook.result.current.download("/a", { as: "ask" }));
    act(() => hook.result.current.stop());
    await act(async () => pick(undefined));
    expect(fetch).not.toHaveBeenCalled();

    let written!: () => void;
    let closed!: () => void;
    const file = {
      write: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            written = resolve;
          }),
      ),
      close: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            closed = resolve;
          }),
      ),
      abort: vi.fn(async () => {}),
    };
    vi.stubGlobal("showSaveFilePicker", async () => ({ createWritable: async () => file }));
    act(() => void hook.result.current.download("/a", { as: "ask" }));
    await waitFor(() => expect(file.write).toHaveBeenCalled());
    act(() => hook.result.current.stop());
    await act(async () => written());
    expect(file.close).not.toHaveBeenCalled();
    expect(file.abort).toHaveBeenCalled();

    file.write.mockImplementation(async () => {});
    act(() => void hook.result.current.download("/a", { as: "ask" }));
    await waitFor(() => expect(file.close).toHaveBeenCalled());
    act(() => hook.result.current.stop());
    // The next one has begun when the old one ends.
    const next = answer();
    vi.stubGlobal("showSaveFilePicker", undefined);
    act(() => void hook.result.current.download(async () => next.response));
    await act(async () => closed());
    expect(hook.result.current.status).toBe("loading");
    await next.end();
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
  });

  it("leaves no empty file where one was chosen and nothing came", async () => {
    const remove = vi.fn(async () => {});
    const abort = vi.fn(async () => {});
    const file = { write: async () => {}, close: vi.fn(async () => {}), abort };
    const handle = { createWritable: async () => file, remove };
    vi.stubGlobal("showSaveFilePicker", async () => handle);
    const hook = hooked();
    const ask = (request: () => Promise<Response>) =>
      void hook.result.current.download(request, { as: "ask" });
    // The browser makes the file as it is chosen, before anything is asked for.
    await act(async () => ask(async () => new Response(null, { status: 403 })));
    await waitFor(() => expect(hook.result.current.status).toBe("error"));
    expect(remove).toHaveBeenCalledTimes(1);

    const { response, give } = answer();
    await act(async () => ask(async () => response));
    await give(1);
    act(() => hook.result.current.stop());
    await waitFor(() => expect(remove).toHaveBeenCalledTimes(2));
    expect(abort.mock.invocationCallOrder[0]).toBeLessThan(
      remove.mock.invocationCallOrder[1] as number,
    );

    let late!: (response: Response) => void;
    await act(async () =>
      ask(
        () =>
          new Promise<Response>((resolve) => {
            late = resolve;
          }),
      ),
    );
    act(() => hook.result.current.stop());
    await waitFor(() => expect(remove).toHaveBeenCalledTimes(3));
    await act(async () => ask(async () => new Response("x")));
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
    // The old answer comes at last, and the same place may hold the new file by now.
    await act(async () => late(new Response("old")));
    expect(remove).toHaveBeenCalledTimes(3);
  });

  it("lets go of the answer when the disk is full", async () => {
    const file = {
      write: async () => {
        throw new DOMException("full", "QuotaExceededError");
      },
      close: async () => {},
      abort: async () => {},
    };
    vi.stubGlobal("showSaveFilePicker", async () => ({ createWritable: async () => file }));
    const hook = hooked();
    const { response, give, cancel } = answer();
    act(() => void hook.result.current.download(async () => response, { as: "ask" }));
    await give(1);
    await waitFor(() => expect(hook.result.current.status).toBe("error"));
    expect(cancel).toHaveBeenCalled();
  });

  it("says that it failed when the browser refuses the file at its end", async () => {
    const file = {
      write: async () => {},
      close: async () => {
        throw new DOMException("not safe", "AbortError");
      },
      abort: async () => {},
    };
    vi.stubGlobal("showSaveFilePicker", async () => ({ createWritable: async () => file }));
    const hook = hooked();
    await act(() => hook.result.current.download(async () => new Response("x"), { as: "ask" }));
    expect(hook.result.current.status).toBe("error");
  });

  it("takes a packed answer of another site, whose packing it can't see", async () => {
    // A zip that a server packs once more is longer on its way than on the disk.
    const hook = hooked();
    const { response, give, end } = answer({ "content-length": "9" });
    Object.defineProperty(response, "type", { value: "cors" });
    act(() => void hook.result.current.download(async () => response));
    await give(5);
    await end();
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
    expect(hook.result.current).toMatchObject({ loaded: 5, total: 5, progress: 100 });
    expect(saved).toHaveLength(1);
  });

  it("gives a function the signal, so that stop ends its request", async () => {
    const hook = hooked();
    let signal!: AbortSignal;
    act(
      () =>
        void hook.result.current.download((given) => {
          signal = given.signal;
          return new Promise<Response>(() => {});
        }),
    );
    expect(signal.aborted).toBe(false);
    act(() => hook.result.current.stop());
    expect(signal.aborted).toBe(true);
  });

  it("keeps the whole of a name that was given with a slash", async () => {
    const hook = hooked();
    await act(() =>
      hook.result.current.download(async () => new Response("x"), { name: "Q1/Q2 orders.csv" }),
    );
    expect(saved[0]?.name).toBe("Q1-Q2 orders.csv");
  });

  it.skipIf(!Activity)("doesn't load for ever when React has hidden it for a while", async () => {
    if (!Activity) return;
    let isHidden = false;
    const hook = renderHook(() => useDownload(), {
      wrapper: ({ children }) => (
        <Activity mode={isHidden ? "hidden" : "visible"}>{children}</Activity>
      ),
    });
    act(() => void hook.result.current.download(async () => answer().response));
    isHidden = true;
    hook.rerender();
    await act(async () => {});
    isHidden = false;
    hook.rerender();
    expect(hook.result.current.status).toBe("idle");
    await act(() => hook.result.current.download(async () => new Response("x")));
    expect(hook.result.current.status).toBe("success");
  });

  it("can be started as the page comes, under StrictMode", async () => {
    const run = vi.fn(async () => new Response("x"));
    const hook = renderHook(
      () => {
        const state = useDownload();
        const { download } = state;
        useLayoutEffect(() => void download(run), [download]);
        return state;
      },
      { wrapper: StrictMode },
    );
    await waitFor(() => expect(hook.result.current.status).toBe("success"));
  });

  it("does nothing on a server", () => {
    expect(renderToString(createElement(Status))).toBe("<p>idle</p>");
  });
});
