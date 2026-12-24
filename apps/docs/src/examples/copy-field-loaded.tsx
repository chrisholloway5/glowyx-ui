"use client";

import { CopyField } from "glowyx-ui";

// Stands for a request to your server, which checks who asks.
async function loadKey() {
  await new Promise((done) => setTimeout(done, 600));
  return "whsec_example_5e07d1a9c3b86e90";
}

export default function CopyFieldLoaded() {
  return (
    <CopyField
      label="signing secret"
      value="whs…6e90"
      loadSecret={loadKey}
      className="w-full max-w-sm"
    />
  );
}
