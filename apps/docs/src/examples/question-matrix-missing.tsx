"use client";

import { Button, Fieldset, FieldsetLegend, Form, QuestionMatrix } from "glowyx-ui";
import { useState } from "react";

const parts = [
  { value: "room", label: "Your room" },
  { value: "food", label: "Breakfast" },
  { value: "staff", label: "The people at the desk" },
  { value: "place", label: "The way here" },
];
const scale = [
  { value: "poor", label: "Poor" },
  { value: "fair", label: "Fair" },
  { value: "good", label: "Good" },
  { value: "great", label: "Great" },
];

export default function QuestionMatrixMissing() {
  const [isSent, setIsSent] = useState(false);
  return (
    <Form
      className="w-full max-w-2xl"
      onSubmit={(event) => {
        event.preventDefault();
        setIsSent(true);
      }}
    >
      <Fieldset>
        <FieldsetLegend>How was your stay?</FieldsetLegend>
        <QuestionMatrix
          rows={parts}
          columns={scale}
          required
          notApplicable={{ label: "Can't say" }}
          defaultValue={{ food: "good" }}
        />
      </Fieldset>
      <div className="flex items-center gap-3">
        <Button type="submit">Send</Button>
        <p role="status" className="text-muted-foreground text-sm">
          {isSent && "Thank you."}
        </p>
      </div>
    </Form>
  );
}
