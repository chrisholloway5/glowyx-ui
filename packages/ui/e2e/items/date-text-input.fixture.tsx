// A form with a due date and something below it, and the same field in a dialog.
import {
  Button,
  DateTextInput,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldError,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [sent, setSent] = useState("");
  return (
    <main style={{ width: 280 }}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent([...new FormData(event.currentTarget).values()].join(" "));
        }}
      >
        <Field validationMode="onBlur">
          <FieldLabel>Due date</FieldLabel>
          <DateTextInput name="due" locale="en-GB" />
          <FieldError />
        </Field>
        <button type="submit">Save</button>
        <output>{sent}</output>
      </form>
      <Dialog>
        <DialogTrigger render={<Button />}>Edit</DialogTrigger>
        <DialogContent>
          <DialogTitle>Edit the task</DialogTitle>
          <DateTextInput aria-label="Start" locale="en-GB" />
        </DialogContent>
      </Dialog>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
