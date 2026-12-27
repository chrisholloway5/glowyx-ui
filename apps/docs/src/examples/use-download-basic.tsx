"use client";

import { Button, formatBytes, Progress, ProgressLabel, useDownload } from "glowyx-ui";

/** Stands in for your server: a report that comes in twenty pieces. */
async function fetchReport() {
  let left = 20;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      if (left === 0) return controller.close();
      left -= 1;
      controller.enqueue(new TextEncoder().encode("2031-05-03;Oak table;1\n".repeat(400)));
    },
  });
  return new Response(body, {
    headers: {
      "content-type": "text/csv",
      "content-length": String(20 * 400 * 23),
      "content-disposition": "attachment; filename=orders.csv",
    },
  });
}

export default function UseDownloadBasic() {
  const { download, stop, status, loaded, total, progress } = useDownload();

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      {/* Both stay, so that the focus stays too. */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void download(fetchReport)}>Download the orders</Button>
        <Button variant="outline" onClick={stop}>
          Stop
        </Button>
      </div>
      <Progress value={progress ?? (status === "success" ? 100 : 0)}>
        <ProgressLabel>orders.csv</ProgressLabel>
      </Progress>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {status === "loading" && "Fetching the orders"}
        {status === "success" && "The file is in your downloads"}
        {status === "error" && "The orders could not be fetched"}
      </p>
      <p className="min-h-5 text-sm">
        {status !== "idle" && (
          <>
            <bdi>{formatBytes(loaded)}</bdi> / <bdi>{formatBytes(total ?? loaded)}</bdi>
          </>
        )}
      </p>
    </div>
  );
}
