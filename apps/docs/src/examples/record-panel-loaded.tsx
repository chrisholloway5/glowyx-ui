"use client";

import {
  type DataColumn,
  DataTable,
  DataTablePagination,
  RecordPanel,
  RecordPanelBody,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";
import { useEffect, useState } from "react";

interface Ticket {
  id: string;
  subject: string;
  /** Only the whole ticket has it. */
  messages?: string[];
}

const subjects = [
  "The lift stops between floors",
  "No heating in room 12",
  "Key for the bicycle cellar",
  "Water under the sink",
  "The door closes too fast",
  "A lamp flickers on floor 3",
  "Letterbox without a name",
  "Noise from the ventilation",
];
const tickets: Ticket[] = subjects.map((subject, i) => ({ id: String(208 - i), subject }));
const pageSize = 4;

/** Stands for your server, which takes a moment. */
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

async function fetchTicket(id: string, { signal }: { signal: AbortSignal }): Promise<Ticket> {
  await wait(700, signal);
  const ticket = tickets.find((each) => each.id === id) as Ticket;
  return {
    ...ticket,
    messages: [`“${ticket.subject}.” Since this morning.`, "Thank you. Somebody comes by today."],
  };
}

const columns: DataColumn<Ticket>[] = [
  { id: "id", header: "No." },
  { id: "subject", header: "Subject", rowHeader: true },
];

export default function RecordPanelLoaded() {
  const [page, setPage] = useState(1);
  const [shown, setShown] = useState({ page: 1, rows: tickets.slice(0, pageSize) });
  useEffect(() => {
    let isOver = false;
    void wait(500).then(() => {
      if (isOver) return;
      setShown({ page, rows: tickets.slice((page - 1) * pageSize, page * pageSize) });
    });
    return () => {
      isOver = true;
    };
  }, [page]);

  const table = useDataTable({
    rows: shown.rows,
    columns,
    getRowId: ({ id }) => id,
    mode: "server",
    rowCount: tickets.length,
    state: { page, pageSize },
    onStateChange: (next) => setPage(next.page),
  });
  const panel = useRecordPanel({ table, load: fetchTicket });

  return (
    <div className="flex w-full max-w-4xl">
      <div className="flex min-w-0 flex-1 flex-col gap-3 pe-1">
        <DataTable
          table={table}
          label="Tickets"
          features={[panel.feature]}
          loading={shown.page !== page}
        />
        <DataTablePagination table={table} pageSizes={false} />
      </div>
      <RecordPanel panel={panel} size="sm" besideFrom={40} title={({ subject }) => subject}>
        {({ messages = [] }) => (
          <RecordPanelBody className="flex flex-col gap-3 text-sm">
            {messages.map((message) => (
              <p key={message} className="rounded-lg bg-muted px-3 py-2">
                {message}
              </p>
            ))}
          </RecordPanelBody>
        )}
      </RecordPanel>
    </div>
  );
}
