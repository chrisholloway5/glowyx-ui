import type { SignupFormSubscribe } from "glowyx-ui";

/**
 * Stands in for your server, and sends nothing. Put your own request here. Return nothing when all is done,
 * `{ confirm: true }` when a link in a mail comes first, and `{ error }` with a sentence for people.
 * Then take `sample` out of the labels.
 */
export const subscribe: SignupFormSubscribe = async () => {
  await new Promise((done) => setTimeout(done, 900));
  return { confirm: true };
};
