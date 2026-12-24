"use client";

import { Button, toastProgress } from "glowyx-ui";
import { useRef } from "react";

const size = 12.4;

export default function ToastExtrasProgress() {
  const tries = useRef(0);

  function upload() {
    const progress = toastProgress("Uploading holiday.mp4", { description: `0 of ${size} MB` });
    send(progress);
  }

  /** Stands in for your upload. Every second time the connection breaks off. */
  function send(progress: ReturnType<typeof toastProgress>) {
    tries.current += 1;
    const breaksOff = tries.current % 2 === 0;
    let percent = 0;
    const timer = setInterval(() => {
      percent += 2;
      progress.update(percent, `${((percent * size) / 100).toFixed(1)} of ${size} MB`);
      if (breaksOff && percent >= 60) {
        clearInterval(timer);
        progress.error("holiday.mp4 wasn't uploaded", {
          description: "The connection was lost.",
          retry: () => {
            progress.update(0, `0 of ${size} MB`);
            send(progress);
          },
        });
      } else if (percent >= 100) {
        clearInterval(timer);
        progress.success("holiday.mp4 is uploaded");
      }
    }, 60);
  }

  return <Button onClick={upload}>Upload a film</Button>;
}
