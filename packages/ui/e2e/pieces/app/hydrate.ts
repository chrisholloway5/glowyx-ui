/** What server.ts runs in jsdom: React takes over the HTML that a server sent. */
import { hydrateRoot } from "react-dom/client";
import { pageOf } from "./server-page.ts";

const turn = () => new Promise((next) => setTimeout(next));

export async function hydrate(
  id: string,
  show: string,
  html: string,
  onError: (error: unknown) => void,
): Promise<void> {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  const page = await pageOf(id, show);
  const root = hydrateRoot(container, page, { onRecoverableError: onError });
  // React works in tasks of its own, and effects may ask for another.
  for (let i = 0; i < 5; i++) await turn();
  root.unmount();
  await turn();
  container.remove();
}
