/** What somebody said about a sheet of the handbook. */
export interface Feedback {
  /** The address of the sheet. */
  sheet: string;
  helped: boolean;
  /** What was missing, in their words. Empty for most. */
  comment: string;
}

/** Delete this, and what `sendFeedback` does with it, once your server answers. */
export const isPretend = true;

/**
 * Sends an answer to your server. Until there is one, it only waits a moment, and nothing leaves the page. Put
 * your request here:
 *
 *   const answer = await fetch(addressOf("/api/feedback"), { method: "POST", body: JSON.stringify(feedback) });
 *   if (!answer.ok) throw new Error(`The server said ${answer.status}`);
 *
 * When it throws, the page says that the answer didn't get through and offers to try again.
 */
export async function sendFeedback(feedback: Feedback): Promise<void> {
  await new Promise((done) => setTimeout(done, 400));
  // To see what happens when no server answers.
  if (feedback.comment === "offline") throw new Error("offline");
}
