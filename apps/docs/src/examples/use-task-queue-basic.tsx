"use client";

import { Button, Progress, ProgressLabel, useTaskQueue } from "glowyx-ui";
import { useRef } from "react";

/** Stands in for your work: tells how far it is, and stops when it is told to. */
function resize(
  _: string,
  { signal, onProgress }: { signal: AbortSignal; onProgress: (percent: number) => void },
) {
  return new Promise<void>((resolve, reject) => {
    let done = 0;
    const timer = setInterval(() => {
      done += 10;
      onProgress(done);
      if (done < 100) return;
      clearInterval(timer);
      resolve();
    }, 200);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      reject(signal.reason);
    });
  });
}

const words = {
  waiting: "Waiting",
  running: "Running",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
};

export default function UseTaskQueueBasic() {
  const count = useRef(0);
  const { add, tasks, progress, paused, pause, resume, stop, retry, clear } = useTaskQueue(resize);
  const addThree = () => {
    add([1, 2, 3].map(() => `photo-${++count.current}.jpg`));
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={addThree}>Add three photos</Button>
        <Button variant="outline" onClick={paused ? resume : pause}>
          {paused ? "Go on" : "Pause"}
        </Button>
        <Button variant="outline" onClick={() => clear()}>
          Clear
        </Button>
      </div>
      <Progress value={progress}>
        <ProgressLabel>All photos</ProgressLabel>
      </Progress>
      <ul className="flex flex-col gap-2 text-sm">
        {tasks.map((task) => {
          const over = task.status === "failed" || task.status === "stopped";
          return (
            <li key={task.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="wrap-anywhere">
                <bdi>{task.job}</bdi>: {words[task.status]}
              </span>
              {/* One button that stays, so that the focus stays with it. */}
              <Button
                size="sm"
                variant="ghost"
                disabled={task.status === "done"}
                focusableWhenDisabled
                aria-label={`${over ? "Try again" : "Stop"}: ${task.job}`}
                onClick={() => (over ? retry(task.id) : stop(task.id))}
              >
                {over ? "Try again" : "Stop"}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
