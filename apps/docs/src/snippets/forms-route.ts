import type { FormResult } from "glowyx-ui";
import { booking, errorsOf } from "@/lib/booking";

const answer = (result: FormResult, status: number) => Response.json(result, { status });

export async function POST(request: Request) {
  const checked = booking.safeParse(await request.json().catch(() => null));
  if (!checked.success) return answer({ ok: false, errors: errorsOf(checked.error) }, 422);

  // Here you would save checked.data.
  if (checked.data.email === "ada@example.com") {
    return answer({ ok: false, errors: { email: "This address has a booking already." } }, 422);
  }
  return answer({ ok: true }, 200);
}
