"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  ImageCropper,
  ImageCropperArea,
  ImageCropperZoom,
  useImageCropper,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#c7d2fe"/><stop offset="1" stop-color="#fde2d0"/></linearGradient></defs>
<path fill="url(#s)" d="M0 0h1200v800H0z"/><path fill="#8b9be0" d="M0 560l210-190 150 130 190-230 240 250 170-140 240 200v220H0z"/>
<path fill="#4c5fb8" d="M0 640l260-110 260 90 300-120 380 130v170H0z"/>
<path fill="#e4572e" d="M560 800c0-130 70-200 190-200s190 70 190 200z"/><path fill="#d99a78" d="M705 520h90v110c-20 34-70 34-90 0z"/>
<ellipse cx="750" cy="430" rx="104" ry="128" fill="#eab08e"/><path fill="#3a2418" d="M640 430c-20-130 40-190 118-190 84 0 128 64 104 188-16-60-40-92-76-104-46 26-96 30-124 24-12 22-18 46-22 82z"/>
<g fill="#3a2418"><circle cx="714" cy="436" r="9"/><circle cx="788" cy="436" r="9"/></g><path d="M716 492c22 20 46 20 68 0" fill="none" stroke="#8a4b32" stroke-width="8" stroke-linecap="round"/></svg>`,
)}`;

function Save({ onSave }: { onSave: (file: File) => void }) {
  const { getFile, status } = useImageCropper();
  return (
    <Button
      disabled={status !== "loaded"}
      onClick={async () => onSave(await getFile({ width: 256 }))}
    >
      Use this part
    </Button>
  );
}

export default function ImageCropperProfile() {
  const [file, setFile] = useState<File | null>(null);
  const url = useObjectUrl(file);

  return (
    <ImageCropper src={portrait} shape="circle" className="max-w-md">
      <ImageCropperArea />
      <ImageCropperZoom />
      <div className="flex items-center justify-between gap-4">
        <Avatar size="lg">
          <AvatarImage src={url} alt="Your new picture" />
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
        <Save onSave={setFile} />
      </div>
    </ImageCropper>
  );
}
