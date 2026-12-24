"use client";

import {
  Button,
  LoadState,
  LoadStateLoading,
  SkeletonRows,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const members = [
  { name: "Ana Silva", role: "Owner", joined: "12 Mar 2024" },
  { name: "Ben Okafor", role: "Editor", joined: "3 Sep 2025" },
  { name: "Chloé Martin", role: "Viewer", joined: "20 Jan 2026" },
  { name: "Dev Patel", role: "Editor", joined: "8 Jun 2026" },
];

/** The head is there from the start: only the rows are waited for. */
function Members({ children }: { children: ReactNode }) {
  return (
    <Table aria-label="Members" className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Joined</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  );
}

export default function LoadStateTable() {
  const [loading, setLoading] = useState(false);

  function load() {
    setLoading(true);
    setTimeout(() => setLoading(false), 1800);
  }

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-4">
      <Button variant="outline" size="sm" onClick={load} loading={loading}>
        Load again
      </Button>
      <LoadState
        label="Members"
        status={loading ? "pending" : "success"}
        keepContent={false}
        className="w-full"
      >
        <LoadStateLoading>
          <Members>
            <SkeletonRows inTable rows={members.length} columns={3} />
          </Members>
        </LoadStateLoading>
        <Members>
          {members.map((member) => (
            <TableRow key={member.name}>
              <TableCell>{member.name}</TableCell>
              <TableCell>{member.role}</TableCell>
              <TableCell>{member.joined}</TableCell>
            </TableRow>
          ))}
        </Members>
      </LoadState>
    </div>
  );
}
