"use client";

import {
  Button,
  DocumentViewer,
  DocumentViewerPages,
  DocumentViewerToolbar,
  type ImageMark,
  ImageMarks,
  useDocumentViewer,
} from "glowyx-ui";

/** The plan of a flat, drawn here. Yours is a file. */
const plan = (heading: string, rooms: string) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" font-family="sans-serif" font-size="18" fill="#27272a"><path fill="#fff" d="M0 0h800v560H0z"/><text x="60" y="64" font-size="24" font-weight="700">${heading}</text><g fill="none" stroke="#3f3f46" stroke-width="6">${rooms}</g></svg>`,
  )}`,
  width: 800,
  height: 560,
  alt: `Plan: ${heading}`,
});

const pages = [
  plan(
    "Ground floor",
    '<path d="M60 100h680v400H60zM400 100v150M400 330v170M60 300h200M340 300h60"/>',
  ),
  plan("First floor", '<path d="M60 100h680v400H60zM300 100v400M300 280h180M560 280h180"/>'),
];

/** Stored with the page they are on. They count in the pixels of the page, and turn with it. */
const marks: Record<number, ImageMark[]> = {
  1: [
    { id: "door", type: "box", x: 250, y: 270, width: 100, height: 60, color: "chart-2" },
    {
      id: "note",
      type: "text",
      x: 90,
      y: 370,
      width: 280,
      height: 60,
      color: "chart-2",
      text: "This door opens the other way",
    },
  ],
  2: [{ id: "wall", type: "arrow", x: 430, y: 420, width: 90, height: -130, color: "chart-1" }],
};

function NextNote() {
  const { page, goToPage } = useDocumentViewer();
  return (
    <Button size="sm" variant="secondary" onClick={() => goToPage(page === 1 ? 2 : 1)}>
      Next note
    </Button>
  );
}

export default function DocumentViewerOverlay() {
  return (
    <DocumentViewer
      pages={pages}
      layout="single"
      defaultZoom="page"
      label="Plans of the flat"
      renderOverlay={({ page, width, height }) => (
        <ImageMarks marks={marks[page] ?? []} width={width} height={height} />
      )}
      className="h-[28rem]"
    >
      <DocumentViewerToolbar>
        <NextNote />
      </DocumentViewerToolbar>
      <DocumentViewerPages />
    </DocumentViewer>
  );
}
