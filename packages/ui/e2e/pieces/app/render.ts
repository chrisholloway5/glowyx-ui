/** What server.ts runs without a browser's globals: a page of a piece as a server sends it. */
import { renderToString } from "react-dom/server";
import { pageOf } from "./server-page.ts";

export async function render(id: string, show: string): Promise<string> {
  return renderToString(await pageOf(id, show));
}
