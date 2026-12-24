"use client";

import { Button, TaskTray, TaskTrayProvider, useTaskTray } from "glowyx-ui";
import { ImageIcon } from "lucide-react";
import { useRef } from "react";

const photos = ["Harbour.jpg", "Market hall.jpg", "Old bridge.jpg", "Station.jpg", "Town hall.jpg"];

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

function PublishButton() {
  const { run } = useTaskTray();
  const isLost = useRef(true);

  function publish() {
    isLost.current = true;
    for (const [index, title] of photos.entries()) {
      run({ title, icon: <ImageIcon />, group: "Publishing" }, async ({ signal, onProgress }) => {
        for (const percent of [0, 30, 65, 90]) {
          onProgress(percent);
          await wait(250 + index * 60);
          signal.throwIfAborted();
        }
        // The message of the error stands in the row.
        if (title === "Old bridge.jpg" && isLost.current) {
          isLost.current = false;
          throw new Error("The connection was lost");
        }
      });
    }
  }

  return <Button onClick={publish}>Publish five photos</Button>;
}

export default function TaskTrayFailing() {
  return (
    <TaskTrayProvider concurrency={2}>
      <div className="flex min-h-80 w-full max-w-88 flex-col items-center gap-6">
        <PublishButton />
        <TaskTray position="static" size="sm" label="Photos" className="w-full" />
      </div>
    </TaskTrayProvider>
  );
}
