import { createElement, Fragment, type ReactNode, StrictMode, version } from "react";
import { frame, loadPiece } from "./pieces.ts";

// React 18 throws the first of its two strict renders away with all that its hooks began. Base UI counts
// the items of a list in one of them, so it counts each twice: its ids then differ from the server's, and
// React 18 never warns of a second difference. An app that isn't in development renders once.
const Mode = version.startsWith("18.") ? Fragment : StrictMode;

/** The same page for the server and the browser. */
export async function pageOf(id: string, show: string): Promise<ReactNode> {
  return createElement(Mode, null, frame(show, createElement(await loadPiece(id, show))));
}
