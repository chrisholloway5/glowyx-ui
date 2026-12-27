"use server";

import type { FormResult } from "glowyx-ui";
import { booking, errorsOf } from "@/lib/booking";

export async function book(values: unknown): Promise<FormResult> {
  const checked = booking.safeParse(values);
  if (!checked.success) return { ok: false, errors: errorsOf(checked.error) };

  // Here you would save checked.data. These two answers show what a server can say.
  if (checked.data.email === "ada@example.com") {
    return { ok: false, errors: { email: "This address has a booking already." } };
  }
  if (checked.data.workshop === "Woodwork") {
    return { ok: false, message: "Woodwork is full. Choose another workshop." };
  }
  return { ok: true };
}
