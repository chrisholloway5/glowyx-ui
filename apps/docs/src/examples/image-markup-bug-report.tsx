"use client";

import {
  Button,
  type ImageMark,
  ImageMarkup,
  ImageMarkupCanvas,
  ImageMarkupToolbar,
  useImageMarkup,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const checkout = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" font-family="system-ui, sans-serif">
<path fill="#f4f4f5" d="M0 0h1200v720H0z"/><path fill="#18181b" d="M0 0h1200v72H0z"/><text x="48" y="46" fill="#fff" font-size="26" font-weight="700">Alder Books</text>
<g fill="#fff"><rect x="48" y="120" width="680" height="540" rx="16"/><rect x="768" y="120" width="384" height="540" rx="16"/></g>
<g fill="#18181b" font-size="24"><text x="84" y="176" font-size="30" font-weight="700">Your basket</text><text x="184" y="260">The Salt Road</text><text x="184" y="400">A Field Guide to Moss</text><text x="640" y="260">18.00</text><text x="640" y="400">24.50</text>
<text x="804" y="176" font-size="30" font-weight="700">Total</text><text x="804" y="236">Books</text><text x="1040" y="236">42.50</text><text x="804" y="284">Shipping</text><text x="1040" y="284">4.00</text><text x="804" y="350" font-weight="700">To pay</text><text x="1040" y="350" font-weight="700">42.50</text></g>
<path fill="#0f766e" d="M84 216h72v96H84z"/><path fill="#a16207" d="M84 356h72v96H84z"/><rect x="804" y="560" width="312" height="64" rx="32" fill="#a1a1aa"/><text x="960" y="600" fill="#fff" font-size="24" font-weight="600" text-anchor="middle">Pay now</text></svg>`,
)}`;

const marks: ImageMark[] = [
  { id: "1", type: "box", x: 1020, y: 314, width: 112, height: 56, color: "chart-2" },
  {
    id: "2",
    type: "text",
    x: 800,
    y: 452,
    width: 340,
    height: 0,
    color: "chart-2",
    text: "Shipping is missing",
  },
  { id: "3", type: "arrow", x: 980, y: 446, width: 84, height: -66, color: "chart-2" },
];

function Send({ onSend }: { onSend: (file: File) => void }) {
  const { getFile, status } = useImageMarkup();
  return (
    <Button disabled={status !== "loaded"} onClick={async () => onSend(await getFile())}>
      Send the report
    </Button>
  );
}

export default function ImageMarkupBugReport() {
  const [sent, setSent] = useState<File | null>(null);
  const url = useObjectUrl(sent);

  if (url) {
    return (
      <div className="flex w-full max-w-2xl flex-col items-start gap-3">
        <p className="text-sm">Thank you. This is what we got:</p>
        {/* biome-ignore lint/performance/noImgElement: the file is on this device already. */}
        <img
          src={url}
          alt="The marked screenshot"
          className="w-full rounded-xl border border-border"
        />
        <Button variant="outline" onClick={() => setSent(null)}>
          Start again
        </Button>
      </div>
    );
  }
  return (
    <ImageMarkup
      src={checkout}
      label="Screenshot of the basket"
      defaultMarks={marks}
      className="max-w-2xl"
    >
      <ImageMarkupToolbar />
      <ImageMarkupCanvas />
      <Send onSend={setSent} />
    </ImageMarkup>
  );
}
