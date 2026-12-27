import { Button, ChangeSummaryDialog, type SummaryChange } from "glowyx-ui";
import { useEffect, useState } from "react";

const long = "Pneumonoultramicroscopicsilicovolcanoconiosis";
const start: SummaryChange[] = [
  { name: "a", label: long, before: long, after: `${long} ${long} ${long} ${long} ${long}` },
  { name: "b", label: "Price", before: "9", after: "11" },
];

export function Review() {
  const [changes, setChanges] = useState(start);
  return (
    <ChangeSummaryDialog
      changes={changes}
      onTakeBack={(name) => setChanges((all) => all.filter((c) => c.name !== name))}
      onSave={() => {}}
    >
      <Button>Review</Button>
    </ChangeSummaryDialog>
  );
}

/** Somebody else takes everything back. */
export function Emptied() {
  const [changes, setChanges] = useState(start);
  useEffect(() => {
    const empty = () => setChanges([]);
    window.addEventListener("emptied", empty);
    return () => window.removeEventListener("emptied", empty);
  }, []);
  return <ChangeSummaryDialog defaultOpen changes={changes} onSave={() => {}} />;
}
