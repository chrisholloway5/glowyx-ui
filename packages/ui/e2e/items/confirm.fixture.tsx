import { Button, ConfirmDialog, confirm, DialogHost, promptText } from "glowyx-ui";
import { useState } from "react";

export function Ask() {
  const [said, setSaid] = useState("");
  const [runs, setRuns] = useState(0);
  return (
    <>
      <Button
        onClick={async () => {
          const sure = await confirm({
            title: "Send it?",
            action: "Send",
            onConfirm: () => {
              setRuns((times) => times + 1);
              return new Promise((resolve) => setTimeout(resolve, 200));
            },
          });
          setSaid(String(sure));
        }}
      >
        Ask
      </Button>
      <Button
        onClick={async () =>
          setSaid(
            String(
              await promptText({
                title: "Rename",
                label: "Name",
                defaultValue: "budget.2026.xlsx",
                select: "stem",
              }),
            ),
          )
        }
      >
        Rename
      </Button>
      <output>{`${said} ${runs}`}</output>
      <DialogHost />
    </>
  );
}

const name = `report-${"a".repeat(80)}.pdf`;

/** A very long name and a list, in a form that must not hear of it. */
export function Long() {
  const [sent, setSent] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(sent + 1);
      }}
    >
      <ConfirmDialog
        title={`Delete ${name}?`}
        description={
          <ul>
            {Array.from({ length: 30 }, (_, i) => `Copy ${i + 1}`).map((copy) => (
              <li key={copy}>{copy}</li>
            ))}
          </ul>
        }
        requireText={name}
        action="Delete"
      >
        <Button>Delete</Button>
      </ConfirmDialog>
      <output>{sent}</output>
    </form>
  );
}
