"use client";

import { Button, TaskTray, TaskTrayProvider, useTaskTray } from "glowyx-ui";
import { FileSpreadsheetIcon } from "lucide-react";
import { useEffect, useRef } from "react";

function ExportButton() {
  const { add, update, remove } = useTaskTray();
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  function start() {
    clearInterval(timer.current);
    const id = add({
      id: "export-orders",
      title: "Orders of 2026.xlsx",
      detail: "Waiting for the server",
      icon: <FileSpreadsheetIcon />,
      progress: null,
      onCancel: () => {
        clearInterval(timer.current);
        remove(id);
      },
    });

    // Stands in for the messages of your server, such as from a WebSocket.
    let rows = 0;
    timer.current = setInterval(() => {
      rows += 1200;
      if (rows < 9600) {
        update(id, { detail: `${rows.toLocaleString("en")} of 9,600 rows`, progress: rows / 96 });
        return;
      }
      clearInterval(timer.current);
      update(id, {
        status: "done",
        detail: "9,600 rows",
        action: { label: "Download", onClick: () => remove(id) },
      });
    }, 700);
  }

  return <Button onClick={start}>Export the orders</Button>;
}

export default function TaskTrayExport() {
  return (
    <TaskTrayProvider>
      <div className="flex min-h-40 w-full max-w-88 flex-col items-center gap-6">
        <ExportButton />
        <TaskTray position="static" label="Exports" className="w-full" />
      </div>
    </TaskTrayProvider>
  );
}
