"use client";

import { type DocumentPicture, DocumentViewer } from "glowyx-ui";

/** Draws a page of A4. Yours are files, such as those a scanner or your server makes. */
function sheet(number: number, heading: string, lines: string[], picture = ""): DocumentPicture {
  const words = [
    { text: `${heading}\n`, x: 80, y: 96, width: heading.length * 17, height: 34 },
    ...lines.map((text, i) => ({
      text: `${text}\n`,
      x: 80,
      y: 168 + i * 30,
      width: text.length * 8.4,
      height: 18,
    })),
  ];
  const texts = words.map(
    ({ text, x, y, width, height }) =>
      `<text x="${x}" y="${y + height * 0.82}" font-size="${height}" font-weight="${height > 20 ? 700 : 400}" textLength="${width}" lengthAdjust="spacingAndGlyphs">${text.trim()}</text>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123" viewBox="0 0 794 1123" font-family="sans-serif" fill="#27272a"><path fill="#fff" d="M0 0h794v1123H0z"/><path fill="#6d28d9" d="M80 64h56v6H80z"/>${texts.join("")}${picture}<text x="714" y="1060" text-anchor="end" font-size="15" fill="#71717a">${number}</text></svg>`;
  return {
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width: 794,
    height: 1123,
    text: words,
  };
}

const months = [52, 48, 61, 58, 66, 71, 40, 38, 69, 78, 82, 74];
const bars = months
  .map(
    (value, i) =>
      `<path fill="${value > 75 ? "#6d28d9" : "#c4b5fd"}" d="M${80 + i * 53} 760h38v-${value * 4}h-38z"/>`,
  )
  .join("");

const report = [
  sheet(1, "A year at the harbour library", [
    "Report of the reading rooms, January to December",
    "",
    "This was the first full year in the new building. More people came than in",
    "any year before, and most of them stayed for longer than an hour.",
    "",
    "What you find in these pages:",
    "Visitors, month by month",
    "What people borrowed",
    "What the year cost",
    "Plans for the next one",
  ]),
  sheet(
    2,
    "Visitors",
    [
      "73,700 people came through the door. October and November were the busiest",
      "months, when the evening readings began. In July and August the hall was",
      "closed for two weeks each, while the roof was mended.",
    ],
    bars,
  ),
  sheet(3, "What people borrowed", [
    "Novels: 41 in a hundred loans",
    "Books for children: 33 in a hundred",
    "Films and music: 15 in a hundred",
    "Everything else, from maps to tools: 11 in a hundred",
    "",
    "The shelf with tools was new. The drill was never in for more than a day.",
  ]),
  sheet(4, "What the year cost", [
    "Staff: 412,000",
    "Books, films and tools: 96,000",
    "Building and heating: 88,500",
    "Readings and courses: 21,300",
    "",
    "The city paid nine tenths of it. The rest came from the friends of the library.",
  ]),
  sheet(5, "Plans for the next year", [
    "Open on Sundays from October to March.",
    "A second room for groups that learn together.",
    "Longer loans for people who live on the islands.",
  ]),
];

export default function DocumentViewerPages() {
  return <DocumentViewer pages={report} label="Report of the harbour library" />;
}
