"use client";

import { Button, Field, FieldLabel, Input, type PositionStatus, usePosition } from "glowyx-ui";

const words: Record<PositionStatus, string> = {
  idle: "Press to find the shop nearest to you.",
  asking: "Looking…",
  known: "Found you.",
  refused: "Your place stays with you. Type your address below instead.",
  unavailable: "This browser can’t tell where you are. Type your address below.",
  timeout: "That took too long. Try again, or type your address.",
};

export default function UsePositionBasic() {
  const { status, position, ask } = usePosition();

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
      <Field>
        <FieldLabel>Or type your address</FieldLabel>
        <Input autoComplete="street-address" />
      </Field>
    </div>
  );
}
