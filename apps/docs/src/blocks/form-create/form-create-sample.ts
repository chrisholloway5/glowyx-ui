import type { FileUploadTask } from "glowyx-ui";

/*
 * Stands in for your server while the form has no `onCreate`, `onSaveDraft` or `onUpload`. It keeps
 * nothing. Delete this file once yours are there.
 */
export const pretend = async (): Promise<void> => {
  await new Promise((done) => setTimeout(done, 700));
};

export function pretendUpload({ file, signal, onProgress }: FileUploadTask): Promise<string> {
  return new Promise((resolve) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 10;
      onProgress(percent);
      if (percent < 100) return;
      clearInterval(timer);
      resolve(file.name);
    }, 120);
    signal.addEventListener("abort", () => clearInterval(timer));
  });
}

export const sampleNote =
  "This is a sample: nothing was sent. Pass onCreate, onSaveDraft and onUpload.";
