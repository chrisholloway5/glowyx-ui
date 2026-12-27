"use client";

import { Button, ChangeSummaryDialog } from "glowyx-ui";

export default function ChangeSummaryBasic() {
  return (
    <ChangeSummaryDialog
      changes={[
        { name: "price", label: "Price", before: "9 €", after: "11 €", effect: "From 1 June" },
        { name: "name", label: "Plan name", before: "Starter", after: "Basic" },
      ]}
      onSave={() => new Promise((done) => setTimeout(done, 600))}
    >
      <Button>Review changes</Button>
    </ChangeSummaryDialog>
  );
}
