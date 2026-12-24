"use client";

import { CopyField, InputGroupButton } from "glowyx-ui";
import { RefreshCwIcon } from "lucide-react";
import { useState } from "react";

const makeKey = () => `sk_example_${crypto.randomUUID().replaceAll("-", "")}`;

export default function CopyFieldRenew() {
  const [key, setKey] = useState("sk_example_71c0be2d9a834f2a");

  return (
    <CopyField
      label="API key"
      value={key}
      secret
      className="w-full max-w-sm"
      actions={
        <InputGroupButton
          iconOnly
          aria-label="Make a new API key"
          onClick={() => setKey(makeKey())}
        >
          <RefreshCwIcon aria-hidden="true" />
        </InputGroupButton>
      }
    />
  );
}
