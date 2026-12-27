"use client";

import { Button, useUncaughtErrors } from "glowyx-ui";
import { useState } from "react";

/** An error as a browser tells of it, with the address of the script that it came from. */
function fail(message: string, filename: string) {
  dispatchEvent(new ErrorEvent("error", { message, filename, lineno: 12 }));
}

export default function UseUncaughtErrorsIgnore() {
  const [last, setLast] = useState("");
  const [pressed, setPressed] = useState(0);

  useUncaughtErrors(({ message }) => setLast(message), {
    ignore: [/^(chrome|moz|safari-web)-extension:/, "The network connection was lost"],
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setPressed(pressed + 1);
            fail("The price is no number.", "https://example.com/app.js");
          }}
        >
          Your script
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setPressed(pressed + 1);
            fail("The extension broke.", "chrome-extension://abc/content.js");
          }}
        >
          An extension
        </Button>
      </div>
      <p role="status" className="text-sm">
        Errors: {pressed}. Last report: {last || "none"}
      </p>
    </div>
  );
}
