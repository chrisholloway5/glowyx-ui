"use client";

import {
  Button,
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetail,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";
import { fileHref } from "@/content/site";
import { settle } from "@/lib/chats";
import { fileOf, keepFiles } from "@/lib/files";
import type { Answer } from "@/lib/types";

interface LeaveToSaveProps {
  chat: string;
  answer: Answer;
}

/** The assistant wants to save a file, and does so only once somebody has said yes. */
export function LeaveToSave({ chat, answer: { id, request, state } }: LeaveToSaveProps) {
  if (!request) return null;
  const { name, text, given, file } = request;
  return (
    <div className="my-2 w-full max-w-xl">
      <ToolApproval
        // An answer that was stopped waits for nothing any more.
        status={
          given === undefined
            ? state === "request"
              ? "waiting"
              : "expired"
            : given
              ? "allowed"
              : "denied"
        }
        reversible
        onAllow={async () => {
          const made = fileOf(name, text);
          await keepFiles([made]);
          settle(chat, id, true, made.id);
        }}
        onDeny={() => settle(chat, id, false)}
        labels={{ allow: "Save it", deny: "No, thanks" }}
      >
        <ToolApprovalTitle>Save a file among yours</ToolApprovalTitle>
        <ToolApprovalReceipt />
        <ToolApprovalDetails>
          <ToolApprovalDetail label="Name" value={name} />
          <ToolApprovalDetail label="What is in it" value={text} />
        </ToolApprovalDetails>
        <ToolApprovalActions />
      </ToolApproval>
      {file && (
        <Button
          size="sm"
          variant="secondary"
          nativeButton={false}
          render={<a href={fileHref(file)} />}
          className="mt-2"
        >
          Open {name}
        </Button>
      )}
    </div>
  );
}
