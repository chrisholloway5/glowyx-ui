"use client";

import { Button, useLoad } from "glowyx-ui";
import { useRef } from "react";

/** Stands in for your server, which fails now and then. */
function fetchOrders(tries: number, signal: AbortSignal) {
  return new Promise<string[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (tries % 3 === 0) reject(new Error("offline"));
      else
        resolve(["Oak table for Mira Holt", "Two chairs for Jonas Berg", "A lamp for Ines Kaya"]);
    }, 900);
    signal.addEventListener("abort", () => clearTimeout(timer));
  });
}

export default function UseLoadBasic() {
  const tries = useRef(0);
  const { data, status, isStale, reload, stop } = useLoad("orders", ({ signal }) =>
    fetchOrders(++tries.current, signal),
  );
  const said = {
    idle: "Stopped",
    loading: "Loading the orders",
    success: "Up to date",
    error: "The orders could not be loaded",
  }[status];

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {said}
        {isStale && ". These are the ones from before."}
      </p>
      <ul aria-busy={status === "loading"} className="flex min-h-18 flex-col gap-1 text-sm">
        {data?.map((order) => (
          <li key={order}>{order}</li>
        ))}
      </ul>
      {/* Both stay where they are, so that the focus stays too. */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void reload()}>Load again</Button>
        <Button variant="outline" onClick={stop}>
          Stop
        </Button>
      </div>
    </div>
  );
}
