"use client";

import {
  Button,
  CharacterCount,
  Field,
  FieldLabel,
  ResizableTextarea,
  useAnnounce,
} from "glowyx-ui";
import { useState } from "react";

export default function ResizableTextareaFooter() {
  const [reply, setReply] = useState("");
  const { announce, region } = useAnnounce();

  function send() {
    setReply("");
    announce("Your reply was sent.");
  }

  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Your reply</FieldLabel>
      <ResizableTextarea
        autoGrow
        minRows={2}
        maxRows={12}
        value={reply}
        onValueChange={setReply}
        placeholder="Write to the whole team"
        footer={
          <>
            <CharacterCount max={400} value={reply} className="ms-1" />
            <Button
              size="sm"
              className="ms-auto"
              disabled={!reply.trim() || reply.length > 400}
              focusableWhenDisabled
              onClick={send}
            >
              Send
            </Button>
          </>
        }
      />
      {region}
    </Field>
  );
}
