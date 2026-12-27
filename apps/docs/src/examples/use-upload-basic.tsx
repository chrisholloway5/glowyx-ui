"use client";

import {
  FileUpload,
  FileUploadTrigger,
  Progress,
  ProgressLabel,
  ProgressValue,
  useUpload,
} from "glowyx-ui";

/** Stands in for your server: each piece takes a moment. */
function takePiece({
  signal,
  onProgress,
}: {
  signal: AbortSignal;
  onProgress: (n: number) => void;
}) {
  return new Promise<void>((resolve, reject) => {
    let done = 0;
    const timer = setInterval(() => {
      done += 25;
      onProgress(done);
      if (done < 100) return;
      clearInterval(timer);
      resolve();
    }, 150);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      reject(signal.reason);
    });
  });
}

export default function UseUploadBasic() {
  const { upload, files } = useUpload({
    begin: async () => ({ id: "upload-1" }),
    send: takePiece,
    finish: async () => {},
    pieceSize: 256 * 1024,
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      {/* Only chooses: what happens to the files is the hook's. */}
      <FileUpload
        multiple
        value={[]}
        onFilesAdded={(added) => {
          for (const { file } of added) if (file) upload(file);
        }}
      >
        <FileUploadTrigger>Choose files</FileUploadTrigger>
      </FileUpload>
      {files.map(({ id, file, progress, status }) => (
        <Progress key={id} value={progress} className="w-full">
          <ProgressLabel className="wrap-anywhere">
            <bdi>{file.name}</bdi>
            {status === "success" ? ": sent" : status === "error" ? ": failed" : ""}
          </ProgressLabel>
          <ProgressValue />
        </Progress>
      ))}
    </div>
  );
}
