"use client";

import { useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseDocumentTitleOptions {
  /** Puts things back when the component leaves the page. Default `true`. */
  restore?: boolean | undefined;
}

type Title = string | null | ((title: string) => string);

/** What one component wants of the title. */
interface Layer {
  title: Title;
  restore: boolean;
  /** What it left behind, so that it isn't laid over itself when it comes back. */
  left?: { before: string; after: string } | undefined;
}

/** All components on the page, in the order they mounted. */
const layers: Layer[] = [];
/** The title without us: the page's own, or the one that a router has written since. */
let ground = "";
let written = "";
/** What was there before somebody else wrote last. */
let former: { ground: string; written: string } | undefined;
let observer: MutationObserver | undefined;
/** How often somebody else was answered without a pause. */
let answers = 0;

/** As the browser gives a title back. */
const plain = (title: string) => title.replace(/[\t\n\f\r ]+/g, " ").replace(/^ | $/g, "");

/** Takes a title that isn't ours as the new ground. */
function look() {
  const now = document.title;
  if (now === written) return;
  // Printing, for one, changes the title for a moment and puts ours back. That is no new ground, or
  // the count would stand there twice.
  const next = former?.written === now ? former.ground : now;
  former = { ground, written };
  ground = next;
  written = now;
}

const lastString = () => layers.filter((layer) => typeof layer.title === "string").pop();

function write() {
  look();
  const text = lastString()?.title;
  let title = typeof text === "string" ? text : ground;
  for (const layer of layers) {
    if (typeof layer.title === "function") title = layer.title(title);
  }
  if (plain(title) !== written) document.title = plain(title);
  written = document.title;
}

/**
 * Answers somebody else's title. Another script that insists on its own, such as a second copy of this
 * file, would answer back for ever, and the page would hang: after a few times it has its way.
 */
function answer() {
  if (answers === 0) {
    setTimeout(() => {
      answers = 0;
    });
  }
  if (++answers <= 5) write();
}

function add(layer: Layer) {
  if (layers.length === 0) {
    ground = document.title;
    written = ground;
    former = undefined;
    observer = new MutationObserver(answer);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  }
  look();
  if (layer.left && layer.left.after === ground) ground = layer.left.before;
  layer.left = undefined;
  layers.push(layer);
  write();
}

function remove(layer: Layer) {
  look();
  const { title } = layer;
  if (!layer.restore && title !== null) {
    const before = ground;
    if (typeof title === "function") ground = plain(title(ground));
    else if (lastString() === layer) ground = plain(title);
    layer.left = { before, after: ground };
  }
  layers.splice(layers.indexOf(layer), 1);
  write();
  if (layers.length > 0) return;
  observer?.disconnect();
  observer = undefined;
}

/**
 * Changes the title of the browser's tab while the page is open. A string replaces it, a function gets
 * the present one and returns another, `null` leaves it alone:
 * `useDocumentTitle((title) => (unread ? `(${unread}) ${title}` : title))`.
 *
 * Several may be on a page: the string of the last one counts, all functions are laid over it, and when
 * one leaves the rest is worked out anew. A title that a router writes meanwhile becomes the new ground.
 * On a server nothing happens, so a page's name belongs in your framework's metadata.
 */
export function useDocumentTitle(title: Title, options: UseDocumentTitleOptions = {}): void {
  const { restore = true } = options;
  const own = useRef<Layer>({ title, restore });

  useIsomorphicLayoutEffect(() => {
    const layer = own.current;
    layer.title = title;
    layer.restore = restore;
    if (layers.includes(layer)) write();
  }, [title, restore]);

  useIsomorphicLayoutEffect(() => {
    const layer = own.current;
    add(layer);
    return () => remove(layer);
  }, []);
}
