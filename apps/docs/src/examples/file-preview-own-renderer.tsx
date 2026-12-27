"use client";

import {
  FilePreview,
  type FilePreviewRendererFile,
  parseCsv,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const tides = new File(
  [
    "Harbour,High tide,Low tide\n",
    "Aldmouth,06:12,12:31\n",
    "Bracken Bay,06:40,12:58\n",
    "Cold Quay,07:05,13:20\n",
    "Saltness,07:31,13:47\n",
  ],
  "tides.csv",
  { type: "text/csv" },
);

function Sheet({ name, url }: FilePreviewRendererFile) {
  const [rows, setRows] = useState<string[][]>([]);
  useEffect(() => {
    const end = new AbortController();
    fetch(url, { signal: end.signal })
      .then((answer) => answer.text())
      .then((text) => setRows(parseCsv(text)))
      .catch(() => {});
    return () => end.abort();
  }, [url]);
  const [head = [], ...body] = rows;

  return (
    <div className="min-h-52 bg-card text-card-foreground">
      <Table aria-label={name}>
        <TableHeader>
          <TableRow>
            {head.map((cell) => (
              <TableHead key={cell}>{cell}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {body.map((row) => (
            <TableRow key={row[0]}>
              {row.map((cell) => (
                <TableCell key={cell}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function FilePreviewOwnRenderer() {
  return (
    <FilePreview
      file={tides}
      renderers={{ sheet: (file) => <Sheet {...file} /> }}
      className="max-w-xl"
    />
  );
}
