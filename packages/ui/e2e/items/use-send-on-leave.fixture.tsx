import { useSendOnLeave } from "glowyx-ui";
import { useState } from "react";

/** Where the test's own server listens. It is only asked for in the browser, after the first draw. */
const address = () =>
  (globalThis as { leaveAddress?: string | undefined }).leaveAddress ?? "/api/leave";

export function Note() {
  const [note, setNote] = useState("");
  useSendOnLeave(address(), () => note || null);
  return <input aria-label="Note" value={note} onChange={(event) => setNote(event.target.value)} />;
}
