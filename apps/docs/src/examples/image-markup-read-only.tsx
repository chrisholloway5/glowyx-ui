import { type ImageMark, ImageMarkup } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const harbour = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#fdba8c"/><stop offset="1" stop-color="#fef0d5"/></linearGradient><linearGradient id="w" x2="0" y2="1"><stop stop-color="#2f6f8f"/><stop offset="1" stop-color="#123a52"/></linearGradient></defs>
<path fill="url(#s)" d="M0 0h1200v800H0z"/><path fill="url(#w)" d="M0 470h1200v330H0z"/><circle cx="880" cy="300" r="62" fill="#fff6e0"/>
<path fill="#6b7a99" d="M0 470l170-90 210 60 240-120 250 150z"/>
<path fill="#0e2a3d" d="M430 560h330l-60 80H490z"/><path fill="#fff" d="M590 220v310H440z"/><path fill="#e4572e" d="M606 270v260h110z"/></svg>`,
)}`;

const notes = [
  "Straighten the horizon.",
  "Keep the red sail: it leads the eye.",
  "Less sky above.",
];
const marks: ImageMark[] = [
  { id: "1", type: "number", x: 1000, y: 440, width: 56, height: 56, color: "chart-1" },
  { id: "2", type: "number", x: 740, y: 330, width: 56, height: 56, color: "chart-1" },
  { id: "3", type: "number", x: 120, y: 90, width: 56, height: 56, color: "chart-1" },
  { id: "4", type: "arrow", x: 200, y: 40, width: 0, height: 170, color: "chart-1" },
];

export default function ImageMarkupReadOnly() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      {/* With its size, the marks are there before the picture is. */}
      <ImageMarkup
        src={harbour}
        label="The harbour at sunset"
        width={1200}
        height={800}
        marks={marks}
        readOnly
      />
      <ol className="list-decimal space-y-1 ps-5 text-sm">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ol>
    </div>
  );
}
