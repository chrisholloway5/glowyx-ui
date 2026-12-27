"use client";

import { Button, type PositionStatus, usePosition } from "glowyx-ui";
import { useState } from "react";

const words: Record<PositionStatus, string> = {
  idle: "Press to find the shop nearest to you.",
  asking: "Looking…",
  known: "Found you.",
  refused: "You said no. You can type your address below instead.",
  unavailable: "This browser can’t tell where you are. Type your address below.",
  timeout: "That took too long. Try again, or type your address.",
};

export default function UsePositionBasic() {
  const { status, position, ask } = usePosition();
  const [address, setAddress] = useState("");

  return (
    <div className="w-full max-w-sm space-y-3">
      <Button onClick={() => void ask()}>Find the nearest shop</Button>
      <p role="status" className="text-muted-foreground text-sm">
        {words[status]}
      </p>
      {position && (
        <p className="text-sm">
          Within {Math.round(position.accuracy)} metres, at {position.latitude.toFixed(3)},{" "}
          {position.longitude.toFixed(3)}.
        </p>
      )}
      <label className="block text-sm">
        Or type your address
        <input
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          className="mt-1 w-full rounded-md border bg-background px-3 py-2"
        />
      </label>
    </div>
  );
}
