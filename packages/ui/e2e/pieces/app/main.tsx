/**
 * Shows one page of a piece, named in the address: ?id=button&show=button-sizes. Also there:
 * styles=prebuilt for styles.css instead of Tailwind, mode="dark", "wireframe" or both, dir=rtl, props
 * in JSON, and twice for two of it at once that are taken away and put back. `data-ready` on the html element
 * says when it can be looked at, and holds the reason when it can't.
 */
import { DirectionProvider, Toaster } from "glowyx-ui";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./page.css";
import { frame, loadPiece } from "./pieces.ts";
import * as probes from "./probes/index.ts";

declare global {
  interface Window {
    probes: typeof probes;
  }
}
window.probes = probes;

const html = document.documentElement;
const address = new URLSearchParams(location.search);
const id = address.get("id") ?? "";
const show = address.get("show") ?? "";
const dir = address.get("dir") === "rtl" ? "rtl" : "ltr";
const props: object = JSON.parse(address.get("props") ?? "{}");
html.dir = dir;
html.className = address.get("mode") ?? "";

function Drawn({ done, children }: { done: () => void; children: React.ReactNode }) {
  useEffect(done, [done]);
  return children;
}

async function start() {
  const [Piece] = await Promise.all([
    loadPiece(id, show),
    address.get("styles") === "prebuilt"
      ? import("glowyx-ui/styles.css")
      : import("./tailwind.css"),
  ]);
  const root = createRoot(document.getElementById("root") as HTMLElement);
  const draw = (copies: number) =>
    new Promise<void>((done) => {
      root.render(
        <StrictMode>
          <DirectionProvider direction={dir}>
            <Drawn key={copies} done={done}>
              {Array.from({ length: copies }, (_, copy) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the copies are all the same.
                <div key={copy}>{frame(show, <Piece {...props} />)}</div>
              ))}
              <Toaster />
            </Drawn>
          </DirectionProvider>
        </StrictMode>,
      );
    });
  if (address.has("twice")) {
    await draw(2);
    await probes.frames(2);
    await draw(0);
  }
  await draw(address.has("twice") ? 2 : 1);
  await document.fonts.ready;
  await probes.frames(2);
}

start().then(
  () => {
    html.dataset.ready = "";
  },
  (error: unknown) => {
    html.dataset.ready = String(error);
  },
);
