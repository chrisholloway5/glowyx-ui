"use client";

import { ImageCropper, ImageCropperArea, ImageCropperRatios, useImageCropper } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const harbour = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#fdba8c"/><stop offset="1" stop-color="#fef0d5"/></linearGradient><linearGradient id="w" x2="0" y2="1"><stop stop-color="#2f6f8f"/><stop offset="1" stop-color="#123a52"/></linearGradient></defs>
<path fill="url(#s)" d="M0 0h1200v800H0z"/><g><path fill="url(#w)" d="M-300 470h1800v700H-300z"/><circle cx="880" cy="380" r="62" fill="#fff6e0"/>
<path fill="#6b7a99" d="M-300 470l260-90 210 60 240-120 250 150z"/>
<path fill="#0e2a3d" d="M430 560h330l-60 80H490z"/><path fill="#fff" d="M590 220v310H440z"/><path fill="#e4572e" d="M606 270v260h110z"/>
<path stroke="#fff" stroke-width="6" opacity=".35" d="M120 640h180M820 700h230M300 730h150M900 590h120"/></g></svg>`,
)}`;

function Size() {
  const { crop } = useImageCropper();
  return (
    <p className="text-muted-foreground text-sm tabular-nums">
      {crop ? `${crop.width} × ${crop.height}` : "…"}
    </p>
  );
}

export default function ImageCropperFree() {
  return (
    <ImageCropper
      src={harbour}
      mode="selection"
      defaultCrop={{ x: 340, y: 140, width: 660, height: 540 }}
      className="max-w-xl"
    >
      <ImageCropperArea className="aspect-3/2" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ImageCropperRatios />
        <Size />
      </div>
    </ImageCropper>
  );
}
