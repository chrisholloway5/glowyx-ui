"use client";

import {
  Label,
  MenuItem,
  MenuSeparator,
  NativeSelect,
  Textarea,
  WorkflowNode,
  WorkflowNodeContent,
} from "glowyx-ui";
import { PenLine } from "lucide-react";
import { useState } from "react";

export default function WorkflowNodeWithFields() {
  const [disabled, setDisabled] = useState(false);

  return (
    <WorkflowNode
      icon={<PenLine />}
      title="Draft the answers"
      kind="Model"
      tone="chart-3"
      disabled={disabled}
      className="w-72"
      actions={
        <>
          <MenuItem onClick={() => setDisabled((out) => !out)}>
            {disabled ? "Take in again" : "Leave out"}
          </MenuItem>
          <MenuItem>Duplicate</MenuItem>
          <MenuSeparator />
          <MenuItem variant="destructive">Remove</MenuItem>
        </>
      }
    >
      <WorkflowNodeContent className="gap-3">
        <Label className="flex-col items-stretch gap-1.5">
          Model
          <NativeSelect size="sm" defaultValue="small" className="font-normal">
            <option value="small">Small and quick</option>
            <option value="large">Large and thorough</option>
          </NativeSelect>
        </Label>
        <Label className="flex-col items-stretch gap-1.5">
          Prompt
          <Textarea
            rows={3}
            className="font-normal"
            defaultValue="Answer in the language of the email, in at most five sentences."
          />
        </Label>
      </WorkflowNodeContent>
    </WorkflowNode>
  );
}
