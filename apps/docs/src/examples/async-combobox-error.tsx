"use client";

import { AsyncCombobox, Field, FieldDescription, FieldLabel } from "glowyx-ui";
import { useRef, useState } from "react";

const parts = ["Bearing", "Belt", "Bolt", "Bracket", "Bushing", "Gasket", "Spring", "Valve"];

export default function AsyncComboboxError() {
  const requests = useRef(0);
  const [failed, setFailed] = useState(0);

  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Spare part</FieldLabel>
      <AsyncCombobox
        // Stands in for a server that answers every second time.
        load={async ({ query }) => {
          await new Promise((resolve) => setTimeout(resolve, 600));
          requests.current += 1;
          if (requests.current % 2 === 1) throw new Error("The warehouse doesn't answer");
          return {
            items: parts.filter((part) => part.toLowerCase().includes(query.toLowerCase())),
          };
        }}
        onError={() => setFailed((count) => count + 1)}
        labels={{ error: "The warehouse doesn't answer" }}
        placeholder="e.g. Gasket"
      />
      <FieldDescription>Requests that failed: {failed}</FieldDescription>
    </Field>
  );
}
