import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import type { Locator, Page } from "@playwright/test";

/** `y` says how far down in the element the mouse is, from 0 to 1. */
export type Drag = (
  type: "dragEnter" | "dragOver" | "drop" | "dragCancel",
  over: Locator,
  y?: number,
) => Promise<void>;

const types: Record<string, string> = { ".txt": "text/plain", ".png": "image/png" };

/**
 * Drags files of this computer over the page, as from its desktop. Chromium does it itself. Firefox and WebKit can't
 * be asked to, so there the page gets the events that they would send, with the same files: before the drop with
 * nothing but the kinds of them, and without anybody who takes them the page is left, as when a browser opens a file.
 */
export async function filesDragged(page: Page, files: string[]): Promise<Drag> {
  const placeIn = async (over: Locator, y: number) => {
    const box = await over.boundingBox();
    if (!box) throw new Error("What the files are dragged over isn't drawn");
    return { x: box.x + box.width / 2, y: box.y + box.height * y };
  };
  if (page.context().browser()?.browserType().name() === "chromium") {
    const client = await page.context().newCDPSession(page);
    const data = { items: [], files, dragOperationsMask: 1 };
    return async (type, over, y = 0.5) => {
      const at = await placeIn(over, y);
      await client.send("Input.dispatchDragEvent", { type, ...at, data });
    };
  }
  const held = files.map((path) => ({
    name: basename(path),
    type: types[extname(path)] ?? "",
    text: readFileSync(path).toString("base64"),
  }));
  return async (type, over, y = 0.5) => {
    await page.evaluate(send, { type, held, ...(await placeIn(over, y)) });
  };
}

interface Step {
  type: Parameters<Drag>[0];
  held: { name: string; type: string; text: string }[];
  x: number;
  y: number;
}

/** Runs in the page. */
function send({ type, held, x, y }: Step) {
  const page = window as unknown as { draggedOver?: Element | null };
  const isDrop = type === "drop";
  const fire = (name: string, target: Element, relatedTarget?: Element | null) => {
    const dataTransfer = new DataTransfer();
    for (const file of held) {
      const bytes = Uint8Array.from(atob(isDrop ? file.text : ""), (one) => one.charCodeAt(0));
      dataTransfer.items.add(new File([bytes], isDrop ? file.name : "", { type: file.type }));
    }
    const event = new DragEvent(name, {
      ...{ bubbles: true, cancelable: name !== "dragleave", composed: true, dataTransfer },
      ...{ clientX: x, clientY: y, relatedTarget: relatedTarget ?? null },
    });
    return !target.dispatchEvent(event);
  };
  const last = page.draggedOver;
  const now = type === "dragCancel" ? null : document.elementFromPoint(x, y);
  page.draggedOver = isDrop ? null : now;
  if (now && now !== last) fire("dragenter", now, last);
  if (last && now !== last) fire("dragleave", last, now);
  if (!now) return;
  const isTaken = fire("dragover", now);
  if (isDrop && !(isTaken && fire("drop", now))) location.assign("about:blank");
}
