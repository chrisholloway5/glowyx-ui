"use client";

import { Button, toastUndo } from "glowyx-ui";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";

export default function UndoToastWithoutLimit() {
  const [rows, setRows] = useState(128);

  function clear() {
    setRows(0);
    toastUndo({
      title: "The table is empty",
      description: "128 rows are gone once you close this.",
      icon: <Trash2Icon />,
      timeout: 0,
      layout: "stacked",
      shortcut: true,
      onUndo: () => setRows(128),
    });
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="outline" onClick={clear} disabled={rows === 0} focusableWhenDisabled>
        Clear the table
      </Button>
      <output className="text-muted-foreground text-sm">{rows} rows</output>
    </div>
  );
}
