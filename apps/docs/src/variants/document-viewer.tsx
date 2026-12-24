"use client";

import { type DocumentSource, DocumentSourceError, DocumentViewer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type documentViewer from "../content/items/document-viewer.ts";

const pages = ["#c4b5fd", "#fdba74", "#99f6e4"].map((color) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="280"><path fill="#fff" d="M0 0h210v280H0z"/><path fill="${color}" d="M24 28h100v14H24zM24 170h162v80H24z"/><path fill="#d4d4d8" d="M24 62h162v7H24zM24 82h162v7H24zM24 102h120v7H24z"/></svg>`,
  )}`,
  width: 210,
  height: 280,
  alt: "A page of text with a picture",
}));

const source = (load: DocumentSource["load"]): DocumentSource => ({
  load,
  draw: async () => {},
  destroy() {},
});
const sources = {
  loading: source(() => new Promise(() => {})),
  error: source(() => Promise.reject(new DocumentSourceError("broken"))),
  password: source(() => Promise.reject(new DocumentSourceError("password"))),
};

/** What it is called, since the states begin alike on a server. */
const labels = {
  loading: "A report on its way",
  error: "A damaged report",
  password: "A protected report",
};

export default function DocumentViewerVariant({
  layout,
  zoom,
  state,
}: CombinationOf<typeof documentViewer>) {
  const props = {
    layout,
    defaultZoom: zoom === "number" ? 0.6 : zoom,
    className: "h-72 w-80 max-w-full",
  };
  return state === "ready" ? (
    <DocumentViewer {...props} pages={pages} defaultPage={2} />
  ) : (
    <DocumentViewer {...props} source={sources[state]} label={labels[state]} href="#file" />
  );
}
