/** A page, as large as it is at 100%: 96 pixels to the inch, as CSS counts. */
export interface DocumentPageInfo {
  width: number;
  height: number;
}

/** An entry of the table of contents. */
export interface DocumentOutlineEntry {
  title: string;
  /** Counted from 1. `null` for a heading that leads nowhere, or out of the document. */
  page: number | null;
  children: DocumentOutlineEntry[];
}

/** A few words of a page and their box, in the pixels of its DocumentPageInfo. */
export interface DocumentText {
  /** Ends in a line break where the line does. */
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Why a document can't be shown. `"password"`: it needs one, or another one than it was given.
 * `"broken"`: it can't be read. `"not-found"`: nothing is there, one isn't allowed to have it, or the
 * server doesn't answer. `"cross-origin"`: it is on another site, which doesn't let this page read it.
 */
export type DocumentFailure = "password" | "broken" | "not-found" | "cross-origin";

/** What DocumentViewer shows: a PDF from `createPdfSource`, or anything of yours that can draw a page. */
export interface DocumentSource {
  /**
   * Opens the document. Rejects with a DocumentSourceError, or with the signal's reason once that is
   * aborted. It may be called again: with a password, and after `destroy`.
   */
  load(
    signal: AbortSignal,
    password?: string,
  ): Promise<{
    pages: DocumentPageInfo[];
    title?: string | undefined;
    outline?: DocumentOutlineEntry[] | undefined;
  }>;
  /**
   * Draws a page, counted from 0. `scale` 1 is 100%. It sets the canvas's own width and height, for a
   * sharp picture on this screen, and leaves its CSS alone. What the canvas showed stays until the new
   * picture is ready. An aborted drawing just ends: that is no error.
   */
  draw(index: number, canvas: HTMLCanvasElement, scale: number, signal: AbortSignal): Promise<void>;
  /** The words of a page, counted from 0, in the file's own order. Leave it out if there are none. */
  text?(index: number): Promise<DocumentText[]>;
  /** Frees all it holds. Drawings that go on end. */
  destroy(): void;
}

const messages: Record<DocumentFailure, string> = {
  password: "The document needs a password, or another one.",
  broken: "The document can't be read.",
  "not-found": "There is no document at this address, or its server doesn't answer.",
  "cross-origin": "The document is on another site, which doesn't let this page read it.",
};

/** What `load` and `draw` of a DocumentSource reject with. Its `reason` is what to tell people about. */
export class DocumentSourceError extends Error {
  readonly reason: DocumentFailure;

  constructor(reason: DocumentFailure, options?: { cause?: unknown }) {
    super(messages[reason], options);
    this.name = "DocumentSourceError";
    this.reason = reason;
  }
}

/*
 * As much of pdf.js as is used here, versions 3 to 5. So the package neither needs pdf.js nor brings
 * it. Methods, not properties with functions: only those take the library's own, narrower types.
 */

type Matrix = readonly number[];

interface PdfViewport {
  width: number;
  height: number;
  transform: Matrix;
}

interface PdfPage {
  getViewport(options: { scale: number }): PdfViewport;
  /** Version 5 wants the canvas, those before it the context. */
  render(options: { canvas?: unknown; canvasContext?: unknown; viewport: PdfViewport }): {
    promise: Promise<unknown>;
    cancel(): void;
  };
  getTextContent(): Promise<{ items: readonly object[] }>;
  cleanup(): unknown;
}

interface PdfOutlineEntry {
  title: string;
  dest: string | readonly unknown[] | null;
  items: readonly PdfOutlineEntry[];
}

interface PdfDocument {
  numPages: number;
  getPage(number: number): Promise<PdfPage>;
  getMetadata(): Promise<{ info: object }>;
  getOutline(): Promise<readonly PdfOutlineEntry[] | null>;
  getDestination(id: string): Promise<readonly unknown[] | null>;
  getPageIndex(reference: { num: number; gen: number }): Promise<number>;
}

/** What `import * as pdfjs from "pdfjs-dist"` gives, as far as createPdfSource uses it. */
export interface PdfJs {
  getDocument(options: object): { promise: Promise<PdfDocument>; destroy(): Promise<void> };
}

/** The file's address, or the file itself. */
export type PdfFile =
  | { url: string | URL; data?: undefined }
  | { data: Blob | ArrayBuffer | Uint8Array; url?: undefined };

/** Of a PDF's 72 points to the inch CSS makes 96 pixels. */
const PIXELS = 96 / 72;
/** An iPhone draws nothing, and says nothing, above about 16.7 million pixels. */
const MOST_PIXELS = 16_000_000;
/** Of how many pages pdf.js keeps what it needs to draw them again. */
const KEPT = 8;
/** How many pages are asked for their size at once. */
const AT_ONCE = 32;

/** A copy: pdf.js hands the bytes to its worker, and they would be gone for the next load. */
async function bytesOf(data: Blob | ArrayBuffer | Uint8Array): Promise<Uint8Array> {
  if (data instanceof Blob) return new Uint8Array(await data.arrayBuffer());
  return new Uint8Array(data instanceof ArrayBuffer ? data.slice(0) : data);
}

/** Whether another site has the file and only its leave to read it is missing. */
async function isForbidden(url: string | URL): Promise<boolean> {
  try {
    const { origin, protocol, href } = new URL(url, document.baseURI);
    if (!protocol.startsWith("http") || origin === location.origin) return false;
    // An answer that nobody can look into, but an answer.
    await fetch(href, { mode: "no-cors", method: "HEAD" });
    return true;
  } catch {
    return false;
  }
}

async function failureOf(error: unknown, url: string | URL | undefined): Promise<DocumentFailure> {
  const { name, status } = (error ?? {}) as { name?: string; status?: number };
  if (name === "PasswordException") return "password";
  if (name === "InvalidPDFException" || url === undefined) return "broken";
  if (name === "MissingPDFException" || status) return "not-found";
  if (await isForbidden(url)) return "cross-origin";
  // A request that failed has no name of its own in pdf.js, only the browser's words.
  return /fetch|network|load failed/i.test(String((error as Error)?.message))
    ? "not-found"
    : "broken";
}

const multiply = (m: Matrix, n: Matrix): number[] => {
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = m;
  const [g = 1, h = 0, i = 0, j = 1, k = 0, l = 0] = n;
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ];
};

/** The box round a piece of text that may be turned. */
function boxOf(transform: Matrix, width: number): Omit<DocumentText, "text"> {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = transform;
  const along = width / (Math.hypot(a, b) || 1);
  // The text stands on its base line: about a fifth of its height is below.
  const xs = [e - c * 0.2, e + c * 0.8].flatMap((x) => [x, x + a * along]);
  const ys = [f - d * 0.2, f + d * 0.8].flatMap((y) => [y, y + b * along]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

const context2d = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Glowyx UI: this browser has no 2D canvas left for the page.");
  return context;
};

/**
 * A PDF for DocumentViewer, drawn by the pdf.js that your app has: import it, tell it where its worker
 * is, and pass it here. `options` go to its `getDocument` as they are, such as `cMapUrl` or
 * `withCredentials`.
 *
 * Nothing is loaded before `load` is called, so it can stand outside of a component.
 */
export function createPdfSource(
  pdfjs: PdfJs,
  file: PdfFile,
  options?: Readonly<Record<string, unknown>>,
): DocumentSource {
  interface Open {
    task?: ReturnType<PdfJs["getDocument"]> | undefined;
    document?: PdfDocument | undefined;
    /** The pages drawn last, the newest at the end. */
    recent: number[];
    /** Ends each drawing that goes on. */
    drawings: Set<() => void>;
  }
  /** The document of the last `load`. */
  let open: Open | null = null;
  /** What each canvas is waiting for: pdf.js draws only one page at a time on it. */
  const busy = new WeakMap<HTMLCanvasElement, { cancel: () => void; ended: Promise<unknown> }>();
  /** Has a picture of ours on it. */
  const drawn = new WeakSet<HTMLCanvasElement>();

  const close = (one: Open | null) => {
    if (!one) return;
    if (open === one) open = null;
    for (const cancel of [...one.drawings]) cancel();
    // It rejects what still loads, and may itself fail when the worker never started.
    one.task?.destroy().catch(() => {});
    one.task = undefined;
    one.document = undefined;
  };

  /** Sizes of all pages, since a viewer needs them to be as high as the document from the start. */
  const sizesOf = async (pdf: PdfDocument, signal: AbortSignal): Promise<DocumentPageInfo[]> => {
    const sizes: (DocumentPageInfo | null)[] = [];
    while (sizes.length < pdf.numPages) {
      signal.throwIfAborted();
      const count = Math.min(AT_ONCE, pdf.numPages - sizes.length);
      const next = Array.from({ length: count }, async (_, i) => {
        const page = await pdf.getPage(sizes.length + i + 1);
        const { width, height } = page.getViewport({ scale: PIXELS });
        return { width, height };
      });
      // One bad page must not take the others along.
      sizes.push(...(await Promise.all(next.map((size) => size.catch(() => null)))));
    }
    const known = sizes.find((size) => size !== null);
    if (!known) throw new DocumentSourceError("broken");
    return sizes.map((size) => size ?? known);
  };

  const outlineOf = (
    pdf: PdfDocument,
    entries: readonly PdfOutlineEntry[],
  ): Promise<DocumentOutlineEntry[]> =>
    Promise.all(
      entries.map(async ({ title, dest, items }) => {
        let page: number | null = null;
        try {
          const target = typeof dest === "string" ? await pdf.getDestination(dest) : dest;
          const first = target?.[0];
          if (typeof first === "number") page = first + 1;
          else if (first)
            page = (await pdf.getPageIndex(first as { num: number; gen: number })) + 1;
        } catch {
          // It points at a page that isn't there.
        }
        return { title, page, children: await outlineOf(pdf, items) };
      }),
    );

  const load: DocumentSource["load"] = async (signal, password) => {
    signal.throwIfAborted();
    close(open);
    const own: Open = { recent: [], drawings: new Set() };
    open = own;
    const onAbort = () => close(own);
    signal.addEventListener("abort", onAbort);
    try {
      const { url } = file;
      const from =
        file.data === undefined
          ? { url: url instanceof URL ? url.href : url }
          : { data: await bytesOf(file.data) };
      signal.throwIfAborted();
      if (open !== own) throw new DOMException("Loaded again or destroyed.", "AbortError");
      own.task = pdfjs.getDocument({
        // Versions before 4.2 run what a file calls a font as code, unless they are told not to.
        isEvalSupported: false,
        ...options,
        ...from,
        ...(password !== undefined && { password }),
      });
      const pdf = await own.task.promise;
      const [pages, metadata, entries] = await Promise.all([
        sizesOf(pdf, signal),
        pdf.getMetadata().catch(() => null),
        pdf.getOutline().catch(() => null),
      ]);
      const outline = await outlineOf(pdf, entries ?? []);
      const title = (metadata?.info as { Title?: unknown } | undefined)?.Title;
      signal.throwIfAborted();
      if (open !== own) throw new DOMException("Loaded again or destroyed.", "AbortError");
      own.document = pdf;
      return {
        pages,
        title: typeof title === "string" && title.trim() ? title.trim() : undefined,
        outline: outline.length > 0 ? outline : undefined,
      };
    } catch (error) {
      const replaced = open !== own;
      close(own);
      signal.throwIfAborted();
      if (error instanceof DocumentSourceError) throw error;
      if (replaced) throw new DOMException("Loaded again or destroyed.", "AbortError");
      const reason = await failureOf(error, file.url);
      signal.throwIfAborted();
      throw new DocumentSourceError(reason, { cause: error });
    } finally {
      signal.removeEventListener("abort", onAbort);
    }
  };

  /** Lets go of what pdf.js holds for the page that was drawn the longest ago. */
  const forgetOld = ({ document, recent }: Open, index: number) => {
    const at = recent.indexOf(index);
    if (at >= 0) recent.splice(at, 1);
    recent.push(index);
    const old = recent.length > KEPT ? recent.shift() : undefined;
    if (old === undefined) return;
    document?.getPage(old + 1).then(
      (page) => page.cleanup(),
      () => {},
    );
  };

  const draw: DocumentSource["draw"] = async (index, canvas, scale, signal) => {
    const own = open;
    const pdf = own?.document;
    const last = busy.get(canvas);
    last?.cancel();
    if (!own || !pdf || signal.aborted) return;

    let task: ReturnType<PdfPage["render"]> | undefined;
    let ended = false;
    const cancel = () => {
      if (ended) return;
      ended = true;
      task?.cancel();
    };
    const work = async () => {
      await last?.ended;
      if (ended) return;
      const page = await pdf.getPage(index + 1);
      if (ended) return;
      const { width, height } = page.getViewport({ scale: scale * PIXELS });
      const density = Math.min(
        canvas.ownerDocument.defaultView?.devicePixelRatio || 1,
        Math.sqrt(MOST_PIXELS / (width * height)),
      );
      const viewport = page.getViewport({ scale: scale * PIXELS * density });
      // To begin a drawing empties a canvas. One that shows something gets the new picture at the end.
      const isSecond = drawn.has(canvas) && canvas.width > 0;
      const target = isSecond ? canvas.ownerDocument.createElement("canvas") : canvas;
      try {
        target.width = Math.max(1, Math.floor(viewport.width));
        target.height = Math.max(1, Math.floor(viewport.height));
        const context = context2d(target);
        task = page.render({ canvas: target, canvasContext: context, viewport });
        await task.promise;
        if (ended) return;
        if (isSecond) {
          canvas.width = target.width;
          canvas.height = target.height;
          context2d(canvas).drawImage(target, 0, 0);
        }
        drawn.add(canvas);
        forgetOld(own, index);
      } finally {
        // Safari keeps the memory of a canvas that nobody sees any more.
        if (isSecond) target.width = target.height = 0;
      }
    };

    signal.addEventListener("abort", cancel);
    own.drawings.add(cancel);
    const working = work();
    busy.set(canvas, { cancel, ended: working.catch(() => {}) });
    try {
      await working;
    } catch (cause) {
      // Cancelling rejects, and so does pdf.js for a document that has just been destroyed.
      if (!ended) throw new DocumentSourceError("broken", { cause });
    } finally {
      signal.removeEventListener("abort", cancel);
      own.drawings.delete(cancel);
    }
  };

  const text = async (index: number): Promise<DocumentText[]> => {
    const own = open;
    if (!own?.document) return [];
    try {
      const page = await own.document.getPage(index + 1);
      const { transform } = page.getViewport({ scale: PIXELS });
      const { items } = await page.getTextContent();
      const pixels = Math.hypot(transform[0] ?? 1, transform[1] ?? 0);
      const texts: DocumentText[] = [];
      for (const item of items as {
        str?: string | undefined;
        transform: Matrix;
        width: number;
        hasEOL?: boolean | undefined;
      }[]) {
        // Marks of the file's structure have no text.
        if (item.str === undefined) continue;
        if (item.str) {
          const box = boxOf(multiply(transform, item.transform), item.width * pixels);
          texts.push({ text: item.str, ...box });
        }
        const last = texts.at(-1);
        if (item.hasEOL && last && !last.text.endsWith("\n")) last.text += "\n";
      }
      return texts;
    } catch (cause) {
      if (open !== own) return [];
      throw new DocumentSourceError("broken", { cause });
    }
  };

  return { load, draw, text, destroy: () => close(open) };
}
