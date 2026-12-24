"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { acceptsFile } from "../lib/file-rules.js";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface FileDropDetails {
  source: "drop" | "paste";
  /** The files that don't fit `accept`, those after the first without `multiple`, and folders without `folders`. */
  refused: File[];
}

export interface UseFileDropOptions {
  /**
   * Called once for each drop or paste, with the files that fit. All of them may be in `refused`, and
   * an empty folder gives none at all.
   */
  onFiles: (files: File[], details: FileDropDetails) => void;
  /** What fits, as an input's `accept` says it: `"image/*,.pdf"`. Default: anything. */
  accept?: string | undefined;
  /** `false` takes the first file that fits and refuses the rest. Default `true`. */
  multiple?: boolean | undefined;
  /** Takes the files in dropped folders, and in the folders in them. Default `false`. */
  folders?: boolean | undefined;
  /** Takes files from the clipboard too, while the focus is inside. Default `false`. */
  paste?: boolean | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
}

export interface UseFileDropReturn {
  /** `true` while files are held above the element, or above something in it. */
  over: boolean;
  /**
   * Whether the files held above it fit `accept`: `false` when none can, `undefined` when nobody can
   * tell before the drop.
   */
  fits: boolean | undefined;
}

interface Rules {
  accept: string | undefined;
  multiple: boolean;
  folders: boolean;
  paste: boolean;
  enabled: boolean;
}

interface Area {
  element: Element;
  options: () => Rules;
  show: (over: boolean, fits?: boolean) => void;
  take: (files: File[], details: FileDropDetails) => void;
}

/** Held files are reported at least three times in a second. After this silence they are gone. */
const SILENCE = 1000;

/** What systems put into folders for themselves. */
const LEFT_BY_SYSTEM = /^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i;

const nothing: UseFileDropReturn = { over: false, fits: undefined };

/** What can be known of files that are still held: only their types, and not always those. */
function fitsHeld({ items }: DataTransfer, accept: string | undefined): boolean | undefined {
  if (!accept?.trim()) return true;
  const answers = Array.from(items)
    .filter(({ kind }) => kind === "file")
    .map(({ type }) => {
      if (type && acceptsFile({ name: "", type }, accept)) return true;
      // A folder has no type, an ending can't be seen, and with Office a CSV file says it is Excel's.
      return !type || type.includes("ms-excel") || /(^|,)\s*\./.test(accept) ? undefined : false;
    });
  const [first] = answers;
  return answers.every((answer) => answer === first) ? first : undefined;
}

/** All files in a folder, in order. What can't be read is left out. */
async function filesIn(folder: FileSystemDirectoryEntry): Promise<File[]> {
  const reader = folder.createReader();
  const entries: FileSystemEntry[] = [];
  for (;;) {
    // A hundred at a time, until none are left.
    const some = await new Promise<FileSystemEntry[]>((resolve) => {
      reader.readEntries(resolve, () => resolve([]));
    });
    if (some.length === 0) break;
    entries.push(...some);
  }
  entries.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));

  const files: File[] = [];
  for (const entry of entries) {
    if (entry.isDirectory) {
      files.push(...(await filesIn(entry as FileSystemDirectoryEntry)));
    } else if (!LEFT_BY_SYSTEM.test(entry.name)) {
      const file = await new Promise<File | null>((resolve) => {
        (entry as FileSystemFileEntry).file(resolve, () => resolve(null));
      });
      if (!file) continue;
      // As with a folder that is chosen in a dialog.
      Object.defineProperty(file, "webkitRelativePath", {
        configurable: true,
        value: entry.fullPath.replace(/^\//, ""),
      });
      files.push(file);
    }
  }
  return files;
}

async function receive(area: Area, data: DataTransfer, source: FileDropDetails["source"]) {
  const { accept, multiple, folders } = area.options();
  // All of it now: the browser empties the data as soon as this event is over.
  const items = Array.from(data.items ?? []).filter(({ kind }) => kind === "file");
  const held = items.length
    ? items.map((item) => ({ file: item.getAsFile(), entry: item.webkitGetAsEntry?.() }))
    : Array.from(data.files, (file) => ({ file, entry: null }));

  const found: File[] = [];
  const refused: File[] = [];
  for (const { file, entry } of held) {
    if (!entry?.isDirectory) {
      if (file) found.push(file);
    } else if (folders) {
      found.push(...(await filesIn(entry as FileSystemDirectoryEntry)));
    } else {
      // Empty, but with a name to say.
      refused.push(file ?? new File([], entry.name));
    }
  }

  const files: File[] = [];
  for (const file of found) {
    const fits = acceptsFile(file, accept) && (multiple || files.length === 0);
    (fits ? files : refused).push(file);
  }
  area.take(files, { source, refused });
}

/** One for each window: it finds the area for each event, so that only one of them takes it. */
function createDesk(view: Window) {
  const areas = new Set<Area>();
  let stop: AbortController | undefined;
  let over: Area | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** What is being dragged from this page itself. A picture of the page counts as a file, too. */
  let own: Node | null = null;
  let entered: EventTarget | undefined;

  const show = (area: Area | null, fits?: boolean) => {
    clearTimeout(timer);
    if (over !== area) over?.show(false);
    over = area;
    if (!area) return;
    area.show(true, fits);
    timer = setTimeout(show, SILENCE, null);
  };

  /** The innermost that wants it; of two on one element, the newer. */
  const find = (event: Event, wants: (area: Area) => boolean): Area | undefined => {
    const all = [...areas].reverse();
    for (const node of event.composedPath()) {
      const area = all.find((one) => one.element === node && wants(one));
      if (area) return area;
    }
    return undefined;
  };

  const drag = (event: DragEvent) => {
    const { dataTransfer: data } = event;
    if (!data?.types.includes("Files") || own?.isConnected) return;
    const inner = event.composedPath()[0] as Partial<Element> | undefined;
    // Somebody else's area takes it, or a file input, which can by itself.
    if (event.defaultPrevented || inner?.matches?.('input[type="file"]:enabled')) {
      show(null);
      return;
    }
    // Always: the browser would leave the page and open the file.
    event.preventDefault();
    const area = find(event, (one) => one.options().enabled);
    if (event.type === "drop") {
      show(null);
      if (area) receive(area, data, "drop");
      return;
    }
    data.dropEffect = area ? "copy" : "none";
    show(area ?? null, area && fitsHeld(data, area.options().accept));
  };

  const paste = (event: ClipboardEvent) => {
    const { clipboardData: data } = event;
    if (!data?.files.length || event.defaultPrevented) return;
    // A copied table brings a picture of itself. A copied file, on a Mac, brings its name.
    const names = Array.from(data.files, ({ name }) => name);
    const lines = data.getData("text/plain").split(/[\r\n]+/);
    if (lines.some((line) => line.trim() && !names.includes(line.trim()))) return;
    const area = find(event, (one) => one.options().enabled && one.options().paste);
    if (!area) return;
    event.preventDefault();
    receive(area, data, "paste");
  };

  const listen = () => {
    stop = new AbortController();
    const { signal } = stop;
    const early = { signal, capture: true };
    view.addEventListener("dragstart", (event) => (own = event.composedPath()[0] as Node), early);
    view.addEventListener("dragend", () => (own = null), early);
    view.addEventListener("dragenter", (event) => (entered = event.composedPath()[0]), early);
    // The next element is entered before this one is left. So this is the way out of the window.
    view.addEventListener(
      "dragleave",
      (event) => {
        if (event.composedPath()[0] === entered) show(null);
      },
      early,
    );
    // Last of all, when everybody inside has had the chance to take it.
    view.addEventListener("dragenter", drag, { signal });
    view.addEventListener("dragover", drag, { signal });
    view.addEventListener("drop", drag, { signal });
    view.addEventListener("paste", paste, { signal });
  };

  return (area: Area) => {
    if (areas.size === 0) listen();
    areas.add(area);
    return () => {
      areas.delete(area);
      if (over === area) show(null);
      if (areas.size > 0) return;
      stop?.abort();
      // Nobody hears the end of this drag any more.
      own = null;
    };
  };
}

const desks = new WeakMap<Window, ReturnType<typeof createDesk>>();

/**
 * Takes files that are dropped on an element, or anywhere with `"page"`, and says while they are held
 * above it. Of areas in each other the innermost takes them.
 *
 * As long as it is mounted, a file that is dropped beside the area no longer makes the browser leave
 * the page, also while `enabled` is `false`. Nobody can drop with a keyboard, so always offer a button
 * that chooses files as well.
 */
export function useFileDrop(
  target: RefObject<Element | null> | "page",
  {
    onFiles,
    accept,
    multiple = true,
    folders = false,
    paste = false,
    enabled = true,
  }: UseFileDropOptions,
): UseFileDropReturn {
  const [held, setHeld] = useState(nothing);
  const mounted = useRef(false);
  const call = useStableCallback(onFiles);
  const options = useStableCallback(() => ({ accept, multiple, folders, paste, enabled }));

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const attach = useCallback(
    (element: Element) => {
      const view = element.ownerDocument.defaultView ?? window;
      let desk = desks.get(view);
      if (!desk) {
        desk = createDesk(view);
        desks.set(view, desk);
      }
      return desk({
        element,
        options,
        show: (over, fits) =>
          setHeld((last) => (last.over === over && last.fits === fits ? last : { over, fits })),
        // Reading a folder takes a while, and the component may be gone.
        take: (files, details) => {
          if (mounted.current) call(files, details);
        },
      });
    },
    [call, options],
  );

  const area = {
    get current() {
      return target === "page" ? document.documentElement : target.current;
    },
  };
  useAttach(area, attach);

  return enabled ? held : nothing;
}
