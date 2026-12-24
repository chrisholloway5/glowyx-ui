import { createElement, type ReactNode, StrictMode } from "react";
import { frame, loadPiece } from "./pieces.ts";

/** The same page for the server and the browser. */
export async function pageOf(id: string, show: string): Promise<ReactNode> {
  return createElement(StrictMode, null, frame(show, createElement(await loadPiece(id, show))));
}
