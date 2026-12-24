"use client";

import {
  Button,
  type ImageMark,
  ImageMarkup,
  type ImageMarkupActions,
  ImageMarkupCanvas,
  ImageMarkupToolbar,
} from "glowyx-ui";
import { useRef, useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const letter = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="620" font-family="system-ui, sans-serif">
<path fill="#fff" d="M0 0h1000v620H0z"/><path fill="#0f766e" d="M0 0h1000v16H0z"/>
<g fill="#27272a" font-size="26"><text x="72" y="100" font-size="34" font-weight="700">Power bill, March</text>
<text x="72" y="180">Name</text><text x="320" y="180">Ines Calloway</text><text x="72" y="230">Address</text><text x="320" y="230">14 Larch Lane, Fernhill</text><text x="72" y="280">Customer</text><text x="320" y="280">7741 0392</text>
<text x="72" y="380">Used</text><text x="320" y="380">212 kWh</text><text x="72" y="430">Price of each</text><text x="320" y="430">0.31</text><text x="72" y="500" font-weight="700">To pay</text><text x="320" y="500" font-weight="700">95.72</text></g>
<path fill="#f0b429" d="M560 330h340v200H560z" opacity=".25"/><text x="600" y="440" fill="#713f12" font-size="24">Last March: 168 kWh</text></svg>`,
)}`;

const bars: ImageMark[] = [
  { id: "1", type: "redact", x: 310, y: 148, width: 200, height: 44, color: "foreground" },
  { id: "2", type: "redact", x: 310, y: 198, width: 310, height: 44, color: "foreground" },
];

export default function ImageMarkupRedact() {
  const markup = useRef<ImageMarkupActions>(null);
  const [size, setSize] = useState<number>();

  async function send() {
    const file = await markup.current?.getFile({ fileName: "bill.png" });
    // Send this file, and never the picture it was made of.
    setSize(file?.size);
  }

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-3">
      <p className="text-muted-foreground text-sm">Hide what nobody else should read.</p>
      <ImageMarkup
        src={letter}
        label="Your power bill"
        tools={["redact", "select"]}
        colors={[]}
        defaultMarks={bars}
        actionsRef={markup}
      >
        <ImageMarkupToolbar />
        <ImageMarkupCanvas />
      </ImageMarkup>
      <Button onClick={send}>Ask about this bill</Button>
      <p role="status" className="min-h-5 text-sm">
        {size
          ? `bill.png is ready, ${Math.round(size / 1024)} KB. The black is in its pixels.`
          : ""}
      </p>
    </div>
  );
}
