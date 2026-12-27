"use client";

import { Button, formatBytes, type ShrunkImage, useFilePicker, useShrinkImages } from "glowyx-ui";
import { useState } from "react";

/** A meadow of 12 megapixels, for those who have no photo at hand. */
async function meadow(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 4000;
  canvas.height = 3000;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#bfdbfe";
    pen.fillRect(0, 0, 4000, 3000);
    for (let blade = 0; blade < 60_000; blade += 1) {
      const y = 900 + 2300 * Math.sqrt(Math.random());
      const isFlower = blade % 40 === 0;
      pen.fillStyle = isFlower
        ? `hsl(${Math.random() * 60 + 320} 80% 70%)`
        : `hsl(${80 + Math.random() * 50} 45% ${20 + Math.random() * 35}%)`;
      pen.fillRect(Math.random() * 4000, y, isFlower ? 26 : 5, isFlower ? 26 : -y / 9);
    }
  }
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.95));
  return new File(blob ? [blob] : [], "meadow.jpg", { type: "image/jpeg" });
}

const sizeOf = (files: File[]) =>
  formatBytes(
    files.reduce((sum, { size }) => sum + size, 0),
    { locale: "en" },
  );

export default function UseShrinkImagesBasic() {
  const { open } = useFilePicker({ accept: "image/*", multiple: true });
  const { shrink, pending, done, total } = useShrinkImages();
  const [images, setImages] = useState<ShrunkImage[]>([]);

  const add = async (files: File[]) => {
    // None when somebody closes the window for files: then the list stays.
    if (files.length > 0) setImages(await shrink(files));
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} focusableWhenDisabled onClick={async () => add(await open())}>
          Choose photos
        </Button>
        <Button
          variant="outline"
          disabled={pending}
          focusableWhenDisabled
          onClick={async () => add([await meadow()])}
        >
          Take a sample
        </Button>
      </div>
      <ul className="flex flex-col gap-2 text-sm empty:hidden">
        {images.map(({ file, original, changed }) => (
          <li
            key={`${original.name} ${original.lastModified}`}
            className="flex justify-between gap-4 rounded-lg border border-border px-3 py-2"
          >
            <span className="truncate">{file.name}</span>
            <span className="shrink-0 tabular-nums">
              {changed ? `${sizeOf([original])} → ${sizeOf([file])}` : "Left as it is"}
            </span>
          </li>
        ))}
      </ul>
      {pending && (
        <p className="text-muted-foreground text-sm">
          {done} of {total} ready
        </p>
      )}
      <p role="status" className="text-muted-foreground text-sm">
        {!pending && images.length > 0
          ? `Ready: ${sizeOf(images.map(({ file }) => file))} to upload instead of ${sizeOf(images.map(({ original }) => original))}.`
          : ""}
      </p>
    </div>
  );
}
