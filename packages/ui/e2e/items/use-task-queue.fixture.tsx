import { useTaskQueue } from "glowyx-ui";
import { useEffect, useRef } from "react";

export function Jobs() {
  // Written past React, or counting the draws would differ on the server.
  const draws = useRef(0);
  const shown = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    draws.current += 1;
    if (shown.current) shown.current.textContent = String(draws.current);
  });
  const { add, tasks, progress } = useTaskQueue(
    (_: number, { onProgress }) =>
      new Promise<void>((resolve) => {
        let done = 0;
        // Far more often than a screen draws.
        const timer = setInterval(() => {
          done += 1;
          onProgress(done);
          if (done < 100) return;
          clearInterval(timer);
          resolve();
        }, 2);
      }),
    { atOnce: 2 },
  );
  return (
    <>
      <button type="button" onClick={() => add([1, 2, 3, 4])}>
        Start
      </button>
      <p>
        {tasks.filter((task) => task.status === "done").length} of {tasks.length},{" "}
        {Math.round(progress)}
      </p>
      <output ref={shown} />
    </>
  );
}
