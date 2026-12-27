"use client";

import {
  Button,
  LockedContent,
  LockedContentActions,
  LockedContentMessage,
  LockedContentTitle,
} from "glowyx-ui";
import { useState } from "react";

const sample = ["0000 0000", "0000 0000", "0000 0000", "0000 0000"];

/** Stands in for a server that asks who is there before it answers. */
async function fetchCodes(): Promise<string[]> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return ["4821 0937", "7710 2254", "1398 6602", "5043 8871"];
}

export default function LockedContentUnlock() {
  const [codes, setCodes] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function open() {
    setLoading(true);
    setCodes(await fetchCodes());
    setLoading(false);
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <h2 className="font-medium text-sm">Recovery codes</h2>
      <LockedContent
        variant="blur"
        locked={codes === null}
        reasonLabel="Hidden"
        unlockedLabel="Your codes are shown"
        message={
          <LockedContentMessage>
            <LockedContentTitle>Is nobody looking?</LockedContentTitle>
            <LockedContentActions>
              <Button loading={loading} onClick={open}>
                Show codes
              </Button>
            </LockedContentActions>
          </LockedContentMessage>
        }
      >
        <ul className="grid grid-cols-2 gap-2 rounded-lg border border-border p-4 text-center font-mono text-sm">
          {(codes ?? sample).map((code, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the samples are all the same
            <li key={index} className="py-1">
              {code}
            </li>
          ))}
        </ul>
      </LockedContent>
    </div>
  );
}
