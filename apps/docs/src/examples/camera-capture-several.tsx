"use client";

import { CameraCapture, IconButton, useObjectUrl } from "glowyx-ui";
import { XIcon } from "lucide-react";
import { useState } from "react";

function Photo({ file, label, onRemove }: { file: File; label: string; onRemove: () => void }) {
  const url = useObjectUrl(file);
  return (
    <li className="relative">
      {/* biome-ignore lint/performance/noImgElement: the file is on this device already. */}
      <img src={url} alt={label} className="aspect-square w-full rounded-lg object-cover" />
      <IconButton
        size="sm"
        variant="secondary"
        label={`Remove ${label}`}
        className="absolute end-1 top-1"
        onClick={onRemove}
      >
        <XIcon />
      </IconButton>
    </li>
  );
}

export default function CameraCaptureSeveral() {
  const [photos, setPhotos] = useState<File[]>([]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      {/* It never has a photo of its own, so the camera goes on for the next one. */}
      <CameraCapture
        defaultFacing="environment"
        value={null}
        onValueChange={(photo) => photo && setPhotos((last) => [...last, photo])}
        labels={{ intro: "Show the damage from all sides", use: "Add photo" }}
      />
      <p className="text-muted-foreground text-sm">
        {photos.length === 0
          ? "No photos yet."
          : `${photos.length} ${photos.length === 1 ? "photo" : "photos"} added.`}
      </p>
      <ul className="grid grid-cols-4 gap-2">
        {photos.map((file, i) => (
          <Photo
            key={file.lastModified}
            file={file}
            label={`photo ${i + 1}`}
            onRemove={() => setPhotos((last) => last.filter((other) => other !== file))}
          />
        ))}
      </ul>
    </div>
  );
}
