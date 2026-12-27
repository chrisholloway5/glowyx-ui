import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FilePreview, type FilePreviewProps } from "./file-preview.js";

const made = new Map<string, Blob>();
const revoked: string[] = [];
const show = (props: FilePreviewProps) =>
  render(<FilePreview locale="en-US" data-testid="preview" {...props} />);
const preview = () => screen.getByTestId("preview");
const slot = (name: string) => preview().querySelector(`[data-slot="file-preview-${name}"]`);

/** An answer that comes when it is told to. */
function later() {
  let answer: (response: Response) => void = () => {};
  const promise = new Promise<Response>((resolve) => {
    answer = resolve;
  });
  return { promise, answer };
}

beforeEach(() => {
  made.clear();
  revoked.length = 0;
  let count = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    count += 1;
    made.set(`blob:${count}`, blob);
    return `blob:${count}`;
  });
  URL.revokeObjectURL = vi.fn((url: string) => {
    revoked.push(url);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "pdfViewerEnabled");
});

describe("FilePreview", () => {
  it("gives each kind its own viewer", async () => {
    const { rerender } = show({ file: { name: "bay.jpg", url: "/bay.jpg" } });
    expect(screen.getByRole("img", { name: "bay.jpg" })).toHaveAttribute("src", "/bay.jpg");
    rerender(<FilePreview data-testid="preview" file={{ name: "bay.mp4", url: "/bay.mp4" }} />);
    expect(preview().querySelector("video")).toHaveAttribute("src", "/bay.mp4");
    rerender(<FilePreview data-testid="preview" file={{ name: "bay.mp3", url: "/bay.mp3" }} />);
    expect(preview().querySelector("audio")).toHaveAttribute("src", "/bay.mp3");
    rerender(
      <FilePreview data-testid="preview" file={{ name: "bay.pdf", url: "blob:x.test/1" }} />,
    );
    await waitFor(() =>
      expect(preview().querySelector("object")).toHaveAttribute("data", "blob:x.test/1"),
    );
    rerender(<FilePreview data-testid="preview" file={new File(["Low tide"], "bay.txt")} />);
    expect(await screen.findByText("Low tide")).toHaveAttribute("data-slot", "file-preview-text");
    rerender(<FilePreview data-testid="preview" file={{ name: "bay.zip", url: "/bay.zip" }} />);
    expect(preview()).toHaveTextContent("There is no preview for this kind of file.");
    expect(within(preview()).getAllByRole("link", { name: "Download bay.zip" })).toHaveLength(2);
  });

  it("is a group named by the file, and says the kind and the size in that order", () => {
    show({ file: { name: "Lease.pdf", url: "/lease.pdf", size: 248_000 } });
    expect(screen.getByRole("group", { name: "Lease.pdf" })).toBe(preview());
    expect(slot("facts")).toHaveTextContent("PDF · 248 kB");
    expect(slot("spoken")).toHaveTextContent("PDF, 248 kilobytes");
    expect(slot("head")).toHaveTextContent("Lease.pdf");
  });

  it("runs neither HTML nor SVG", async () => {
    const page = "<script>window.ran = true</script><b>Hi</b>";
    const { rerender } = show({ file: new File([page], "page.html", { type: "text/html" }) });
    expect(await screen.findByText(page)).toBeInTheDocument();
    expect(preview().querySelector("script, iframe, object, b")).toBeNull();

    const drawing = new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
    rerender(<FilePreview data-testid="preview" file={drawing} />);
    expect(screen.getByRole("img", { name: "logo.svg" }).tagName).toBe("IMG");
    expect(preview().querySelector("iframe, object")).toBeNull();
  });

  it("lets a File that only calls itself a PDF be nothing else", () => {
    show({ file: new File(["<script>1</script>"], "report.pdf") });
    const url = preview().querySelector("object")?.getAttribute("data") ?? "";
    expect(made.get(url)?.type).toBe("application/pdf");
  });

  it("fetches a PDF of its own site, so that a page sent in its place is one to nobody", async () => {
    const answer = later();
    const fetch = vi.fn((_url: string, _init?: RequestInit) => answer.promise);
    vi.stubGlobal("fetch", fetch);
    const { rerender } = show({ file: { name: "report.pdf", url: "/files/1" } });
    expect(preview()).toHaveAttribute("data-state", "loading");
    expect(preview().querySelector("object")).toBeNull();
    const page = { headers: { "Content-Type": "text/html" } };
    await act(async () => answer.answer(new Response("<script>1</script>", page)));
    await waitFor(() => expect(preview().querySelector("object")).not.toBeNull());
    const url = preview().querySelector("object")?.getAttribute("data") ?? "";
    expect(made.get(url)?.type).toBe("application/pdf");
    expect(preview()).toHaveAttribute("data-state", "ready");

    // A page of another site can't reach this one, and that site may not let anybody read the file.
    rerender(
      <FilePreview data-testid="preview" file={{ name: "b.pdf", url: "https://x.test/b" }} />,
    );
    await waitFor(() =>
      expect(preview().querySelector("object")).toHaveAttribute("data", "https://x.test/b"),
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("offers the download when a PDF of its own site doesn't come", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 404 })),
    );
    show({ file: { name: "Lease.pdf", url: "/lease.pdf" } });
    await waitFor(() => expect(preview()).toHaveAttribute("data-state", "error"));
    expect(preview()).toHaveTextContent("This file can't be shown here.");
    expect(preview().querySelector("object")).toBeNull();
  });

  it("offers the download where there is no viewer for a PDF", async () => {
    show({ file: { name: "Lease.pdf", url: "https://x.test/lease.pdf" }, head: "none" });
    await waitFor(() => expect(preview().querySelector("object")).not.toBeNull());
    const inside = preview().querySelector("object") as HTMLElement;
    expect(within(inside).getByRole("link", { name: "Download Lease.pdf" })).toHaveAttribute(
      "href",
      "https://x.test/lease.pdf",
    );
  });

  it("asks a browser that has no viewer for no PDF", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    Object.defineProperty(navigator, "pdfViewerEnabled", { value: false, configurable: true });
    show({ file: { name: "Lease.pdf", url: "/lease.pdf" } });
    expect(preview().querySelector("object")).toBeNull();
    expect(preview()).toHaveTextContent("This file can't be shown here.");
    expect(preview()).toHaveAttribute("data-state", "error");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("cuts a text at the limit, says so, and breaks no character", async () => {
    // "é" is two bytes, and the limit falls between them.
    show({ file: new File(["abcdé and more"], "notes.txt"), textLimit: 5 });
    const text = await screen.findByText("abcd");
    expect(text).toHaveAttribute("data-slot", "file-preview-text");
    expect(slot("note")).toHaveTextContent("Only the first 5 bytes are shown.");
  });

  it("shows a text that is as long as the limit without a word", async () => {
    show({ file: new File(["abcde"], "notes.txt"), textLimit: 5 });
    await screen.findByText("abcde");
    expect(slot("note")).toBeNull();
  });

  it("reads no more of an address than it shows", async () => {
    const cancel = vi.fn();
    let sent = 0;
    const body = new ReadableStream({
      pull(controller) {
        sent += 1;
        controller.enqueue(new TextEncoder().encode("tide\n"));
      },
      cancel,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(body)),
    );
    show({ file: { name: "tides.csv", url: "/tides.csv" }, textLimit: 12 });
    await waitFor(() => expect(slot("text")).toHaveTextContent("tide tide ti"));
    expect(cancel).toHaveBeenCalled();
    expect(sent).toBeLessThan(6);
  });

  it("drops a late answer about an earlier file", async () => {
    const first = later();
    const second = later();
    const signals: (AbortSignal | null | undefined)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        signals.push(init?.signal);
        return url === "/a.txt" ? first.promise : second.promise;
      }),
    );
    const { rerender } = show({ file: { name: "a.txt", url: "/a.txt" } });
    expect(preview()).toHaveAttribute("aria-busy", "true");
    rerender(<FilePreview data-testid="preview" file={{ name: "b.txt", url: "/b.txt" }} />);
    expect(signals[0]?.aborted).toBe(true);
    await act(async () => second.answer(new Response("the second")));
    await act(async () => first.answer(new Response("the first")));
    expect(slot("text")).toHaveTextContent("the second");
    expect(preview()).not.toHaveAttribute("aria-busy");
  });

  it("asks once for an address, however often the page renders", async () => {
    const fetch = vi.fn(async () => new Response("tide"));
    vi.stubGlobal("fetch", fetch);
    const { rerender } = show({ file: { name: "a.txt", url: "/a.txt" } });
    await screen.findByText("tide");
    rerender(<FilePreview data-testid="preview" file={{ name: "a.txt", url: "/a.txt" }} />);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(slot("text")).toHaveTextContent("tide");
  });

  it("offers the download when a text is refused, and says so", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 403 })),
    );
    show({ file: { name: "notes.md", url: "/notes.md" }, head: "none" });
    expect(await screen.findByText("This file can't be shown here.")).toBeInTheDocument();
    expect(preview()).toHaveAttribute("data-state", "error");
    expect(screen.getByRole("link", { name: "Download notes.md" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("This file can't be shown here."),
    );
  });

  it("offers the download for a picture that no browser draws", () => {
    show({ file: { name: "bay.heic", url: "/bay.heic" } });
    fireEvent.error(screen.getByRole("img", { name: "bay.heic" }));
    expect(preview()).toHaveTextContent("This file can't be shown here.");
  });

  it("takes a file of data that is no text for what it is", async () => {
    show({ file: new File(["SQLite\0\0"], "tides.sqlite") });
    expect(
      await screen.findByText("There is no preview for this kind of file."),
    ).toBeInTheDocument();
  });

  it("says that a file is empty, and asks for nothing", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { rerender } = show({ file: { name: "a.txt", url: "/a.txt", size: 0 } });
    expect(preview()).toHaveTextContent("This file is empty.");
    expect(slot("facts")).toHaveTextContent("Text · 0 bytes");
    rerender(<FilePreview data-testid="preview" file={new File([], "a.png")} />);
    expect(preview()).toHaveTextContent("This file is empty.");
    expect(fetch).not.toHaveBeenCalled();
    expect(made.size).toBe(0);
  });

  it("keeps its place while the address is on its way", () => {
    const { rerender } = show({ file: { name: "bay.jpg" }, height: 200 });
    expect(preview()).toHaveAttribute("data-state", "loading");
    expect(slot("waiting")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    expect(preview().style.getPropertyValue("--glowyx-file-preview-height")).toBe("200px");
    rerender(<FilePreview data-testid="preview" file={{ name: "bay.jpg", url: "/bay.jpg" }} />);
    expect(screen.getByRole("img", { name: "bay.jpg" })).toBeInTheDocument();
  });

  it("frees the address of a File when it changes and when the preview goes", async () => {
    const { rerender, unmount } = show({ file: new File(["1"], "a.png") });
    expect(made.size).toBe(1);
    rerender(<FilePreview data-testid="preview" file={new File(["2"], "b.png")} />);
    await waitFor(() => expect(revoked).toEqual(["blob:1"]));
    unmount();
    await waitFor(() => expect(revoked).toEqual(["blob:1", "blob:2"]));
  });

  it("saves a File under its name by a button, and an address by a link", async () => {
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    const { rerender } = show({ file: new File(["1"], "a.png") });
    await userEvent.click(screen.getByRole("button", { name: "Download a.png" }));
    expect(names).toEqual(["a.png"]);
    rerender(
      <FilePreview data-testid="preview" file={{ name: "b.png", url: "https://x.test/1" }} />,
    );
    const link = screen.getByRole("link", { name: "Download b.png" });
    expect(link).toHaveAttribute("download", "b.png");
    // Another site's file opens, and this page stays.
    expect(link).toHaveAttribute("target", "_blank");
    rerender(<FilePreview download={false} file={{ name: "b.png", url: "/b.png" }} />);
    expect(screen.queryByRole("link")).toBeNull();
    vi.restoreAllMocks();
  });

  it("hands a kind to your own renderer, with an address for a File too", () => {
    const sheet = vi.fn(({ url }: { url: string }) => <p>My table of {url}</p>);
    const { rerender } = show({ file: new File(["a,b"], "a.csv"), renderers: { sheet } });
    expect(preview()).toHaveTextContent("My table of blob:1");
    expect(sheet.mock.lastCall?.[0]).toMatchObject({ name: "a.csv", size: 3, kind: "sheet" });
    rerender(
      <FilePreview
        data-testid="preview"
        file={{ name: "a.xlsx", url: "/a.xlsx" }}
        renderers={{ sheet }}
      />,
    );
    expect(preview()).toHaveTextContent("My table of /a.xlsx");
  });

  it("puts your fallback and your actions in their places", () => {
    show({
      file: { name: "a.zip", url: "/a.zip" },
      fallback: <p>Ask Ines for it.</p>,
      actions: <button type="button">Share</button>,
    });
    expect(slot("instead")).toHaveTextContent("Ask Ines for it.");
    expect(slot("instead")).not.toHaveTextContent("no preview");
    expect(slot("actions")).toContainElement(screen.getByRole("button", { name: "Share" }));
  });

  it("writes the name in the preview when there is no head", () => {
    show({ file: { name: "a.zip", url: "/a.zip" }, head: "none" });
    expect(slot("head")).toBeNull();
    expect(slot("name")).toHaveTextContent("a.zip");
  });

  it("draws the picture on a server", () => {
    const html = renderToString(<FilePreview file={{ name: "bay.jpg", url: "/bay.jpg" }} />);
    expect(html).toContain('src="/bay.jpg"');
  });
});
