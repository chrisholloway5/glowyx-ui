"use client";

import { Button, Switch, useTextStream } from "glowyx-ui";
import { useId, useState } from "react";

const words = "Three of the eleven parcels are late, all from the same depot in Graz.".split(" ");

/** Stands in for a service that sends events, and cuts them wherever it likes. */
function askService(breaksOff: boolean) {
  const events = words.map(
    (word) => `data: ${JSON.stringify({ delta: { text: `${word} ` } })}\n\n`,
  );
  const all = breaksOff
    ? `${events.slice(0, 6).join("")}event: error\ndata: ${JSON.stringify({ message: "The service is busy." })}\n\n`
    : `${events.join("")}data: [DONE]\n\n`;
  const pieces = all.match(/[\s\S]{1,17}/g) ?? [];
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      await new Promise((done) => setTimeout(done, 40));
      const piece = pieces.shift();
      if (piece === undefined) controller.close();
      else controller.enqueue(new TextEncoder().encode(piece));
    },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream" } });
}

export default function UseTextStreamEvents() {
  const id = useId();
  const [breaksOff, setBreaksOff] = useState(false);
  const { text, status, error, start } = useTextStream({
    select(data, type) {
      if (data === "[DONE]") return null;
      const event = JSON.parse(data);
      if (type === "error") throw new Error(event.message);
      return event.delta?.text;
    },
  });

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <div className="flex items-center gap-2">
        <Switch id={id} checked={breaksOff} onCheckedChange={setBreaksOff} />
        <label htmlFor={id} className="text-sm">
          Let it break off
        </label>
      </div>
      <Button
        variant="outline"
        size="sm"
        loading={status === "submitted" || status === "streaming"}
        onClick={() => start(() => askService(breaksOff))}
      >
        What about the parcels?
      </Button>
      <p className="min-h-12 text-sm leading-relaxed">{text}</p>
      <p role="status" className="min-h-5 text-destructive text-sm">
        {error instanceof Error && `${error.message} Try it once more.`}
      </p>
    </div>
  );
}
