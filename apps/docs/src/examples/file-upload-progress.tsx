"use client";

import { FileUpload, type FileUploadTask } from "glowyx-ui";

/** Stands in for your server: two seconds for each file, and every third one fails at first. */
let calls = 0;
function upload({ file, signal, onProgress }: FileUploadTask) {
  calls += 1;
  const fails = calls % 3 === 0;
  return new Promise<string>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 5;
      onProgress(percent);
      if (percent < 100 && !(fails && percent === 60)) return;
      clearInterval(timer);
      if (fails) reject(new Error("The connection was lost."));
      else resolve(`uploads/${file.name}`);
    }, 100);
    signal.addEventListener("abort", () => clearInterval(timer));
  });
}

export default function FileUploadProgress() {
  return (
    <FileUpload
      aria-label="Drawings"
      multiple
      maxSize={50_000_000}
      upload={upload}
      concurrency={2}
      className="max-w-md"
    />
  );
}
