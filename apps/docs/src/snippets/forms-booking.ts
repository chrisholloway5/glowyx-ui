import { z } from "zod";

export const workshops = ["Pottery", "Weaving", "Woodwork"] as const;

export const booking = z.object({
  email: z.email("Enter an address like ada@example.com."),
  workshop: z.enum(workshops, "Choose a workshop."),
  seats: z
    .number("Enter how many seats you need.")
    .int("Book whole seats.")
    .min(1, "Book one seat or more.")
    .max(4, "Book four seats at most."),
  terms: z.literal(true, "Accept the terms to book."),
});

export type Booking = z.infer<typeof booking>;

/** What is wrong with the value of one field, for Field's `validate`. */
export const check = (name: keyof Booking) => (value: unknown) =>
  booking.shape[name].safeParse(value).error?.issues[0]?.message ?? null;

/** The first message for each field, by its name, for Form's `errors`. */
export function errorsOf(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const { path, message } of error.issues) errors[path.join(".")] ??= message;
  return errors;
}
