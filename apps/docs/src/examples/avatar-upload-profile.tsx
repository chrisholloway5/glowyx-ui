"use client";

import { AvatarUpload } from "glowyx-ui";
import { useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#c7d2fe"/><stop offset="1" stop-color="#fde2d0"/></linearGradient></defs>
<path fill="url(#s)" d="M0 0h1200v800H0z"/><path fill="#8b9be0" d="M0 560l210-190 150 130 190-230 240 250 170-140 240 200v220H0z"/>
<path fill="#e4572e" d="M400 800c0-130 80-200 200-200s200 70 200 200z"/><path fill="#d99a78" d="M555 520h90v110c-20 34-70 34-90 0z"/>
<ellipse cx="600" cy="430" rx="104" ry="128" fill="#eab08e"/><path fill="#3a2418" d="M490 430c-20-130 40-190 118-190 84 0 128 64 104 188-16-60-40-92-76-104-46 26-96 30-124 24-12 22-18 46-22 82z"/>
<g fill="#3a2418"><circle cx="564" cy="436" r="9"/><circle cx="638" cy="436" r="9"/></g><path d="M566 492c22 20 46 20 68 0" fill="none" stroke="#8a4b32" stroke-width="8" stroke-linecap="round"/></svg>`,
)}`;

export default function AvatarUploadProfile() {
  const [picture, setPicture] = useState<File | null | undefined>();

  return (
    <div className="flex flex-col items-center gap-3">
      <AvatarUpload
        personName="Jo Doyle"
        src={portrait}
        value={picture}
        onValueChange={setPicture}
      />
      <p className="text-muted-foreground text-sm">
        {picture === undefined
          ? "Your picture from last year"
          : picture
            ? `A new one of ${Math.ceil(picture.size / 1000)} KB`
            : "No picture, so others see your initials"}
      </p>
    </div>
  );
}
