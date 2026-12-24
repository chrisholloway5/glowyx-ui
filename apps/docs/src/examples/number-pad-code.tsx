"use client";

import { NumberPad, NumberPadKey } from "glowyx-ui";
import { FingerprintIcon } from "lucide-react";
import { useState } from "react";

export default function NumberPadCode() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("Enter your code. In this example it is 2468.");
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-6">
      <p role="status" className="min-h-10 text-center text-muted-foreground text-sm">
        {message}
      </p>
      <div aria-hidden="true" className="flex gap-4">
        {[0, 1, 2, 3].map((place) => (
          <span
            key={place}
            className={
              place < code.length
                ? "size-3.5 rounded-full border border-primary bg-primary forced-colors:bg-[Highlight]"
                : "size-3.5 rounded-full border border-input"
            }
          />
        ))}
      </div>
      <NumberPad
        mode="code"
        variant="soft"
        value={code}
        onValueChange={setCode}
        onValueComplete={(entered) => {
          // Your server compares it. A wrong one is cleared, so that the next try can begin.
          setMessage(entered === "2468" ? "That's right. Welcome back." : "Wrong code. Try again.");
          if (entered !== "2468") setCode("");
        }}
        extraKey={
          <NumberPadKey
            aria-label="Use your fingerprint"
            onClick={() => setMessage("Put your finger on the reader.")}
          >
            <FingerprintIcon aria-hidden="true" />
          </NumberPadKey>
        }
      />
    </div>
  );
}
