import { useSendOnLeave } from "glowyx-ui";
import { useState } from "react";

export function Note() {
  const [note, setNote] = useState("");
  useSendOnLeave("/api/leave", () => (note ? { note } : null));
  return <input aria-label="Note" value={note} onChange={(event) => setNote(event.target.value)} />;
}
