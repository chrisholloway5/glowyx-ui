"use client";

import { Button } from "glowyx-ui";
import { useState } from "react";
import { inside } from "@/content/site";
import { askDesk } from "./ask-desk";

/** Throws away what was done in the sample, and signs in with it as its owner. */
export function Anew() {
  const [isBusy, setIsBusy] = useState(false);
  return (
    <Button
      loading={isBusy}
      onClick={async () => {
        setIsBusy(true);
        await askDesk("startAnew", null);
        window.location.assign(inside.keys.href);
      }}
      className="noscript:hidden"
    >
      Begin anew
    </Button>
  );
}
