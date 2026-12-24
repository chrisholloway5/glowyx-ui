"use client";

import { Field, FieldDescription, FieldLabel, Input, useAsyncAction } from "glowyx-ui";
import { useState } from "react";

const taken = ["ada", "grace", "linus"];

/** Stands for your server. With fetch, pass the signal on: fetch(url, { signal }). */
async function isFree(name: string, signal: AbortSignal) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 300 + Math.random() * 900);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
  return !taken.includes(name.toLowerCase());
}

export default function UseAsyncActionReplace() {
  const [name, setName] = useState("");
  const { run, cancel, reset, pending, data } = useAsyncAction(
    async ({ signal }, wanted: string) => ({ wanted, free: await isFree(wanted, signal) }),
    { overlap: "replace" },
  );

  function change(next: string) {
    const wanted = next.trim();
    setName(next);
    if (wanted) {
      run(wanted);
    } else {
      cancel();
      reset();
    }
  }

  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>User name</FieldLabel>
      <Input
        autoComplete="off"
        spellCheck={false}
        value={name}
        onChange={(event) => change(event.target.value)}
      />
      <FieldDescription>Try ada, grace or linus: those are taken.</FieldDescription>
      <p role="status" className="min-h-5 text-sm wrap-anywhere">
        {pending
          ? "Looking…"
          : data && (data.free ? `${data.wanted} is free.` : `${data.wanted} is taken.`)}
      </p>
    </Field>
  );
}
