import type { FormResult } from "glowyx-ui";
import type { Booking } from "@/lib/booking";

export async function sendBooking(
  values: Booking,
  { signal }: { signal: AbortSignal },
): Promise<FormResult> {
  const reply = await fetch("/api/book", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
    signal,
  });
  // A 422 says what is wrong with the fields. After an error, `message` says that it didn't work.
  if (!reply.ok && reply.status !== 422) throw new Error(`The server answered ${reply.status}`);
  return reply.json();
}
