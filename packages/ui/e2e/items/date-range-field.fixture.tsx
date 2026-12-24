// A range in a form, in a box one can make narrow, and one whose start is fixed.
import { DateRangeField, Field, FieldError, FieldLabel } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [sent, setSent] = useState("");
  return (
    <main>
      <form
        data-testid="stay"
        style={{ width: 400 }}
        onSubmit={(event) => {
          event.preventDefault();
          setSent([...new FormData(event.currentTarget).values()].join(" "));
        }}
      >
        <Field validationMode="onBlur">
          <FieldLabel>Stay</FieldLabel>
          <DateRangeField locale="en-GB" names={["from", "to"]} showLength clearable required />
          <FieldError />
        </Field>
        <button type="submit">Save</button>
        <output>{sent}</output>
      </form>
      <div data-testid="arabic" dir="rtl">
        <DateRangeField
          aria-label="Arabic"
          locale="ar-EG"
          defaultValue={{ start: "2026-12-24", end: "2026-12-28" }}
        />
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
