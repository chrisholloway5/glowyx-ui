// A month whose prices come late, and one in a form.
import { Calendar, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Fares() {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <>
      <Calendar
        aria-label="Fares"
        locale="en-GB"
        defaultMonth="2027-03"
        renderDay={() => (isLoaded ? "£54" : null)}
      />
      <button type="button" onClick={() => setIsLoaded(true)}>
        Load
      </button>
    </>
  );
}

function InForm() {
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("day")));
      }}
    >
      <Field name="day">
        <FieldLabel>Pick-up day</FieldLabel>
        <Calendar locale="en-GB" today="2026-12-10" required />
      </Field>
      <button type="submit">Save</button>
      <output>{sent}</output>
    </form>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <Fares />
    <InForm />
  </main>,
);
