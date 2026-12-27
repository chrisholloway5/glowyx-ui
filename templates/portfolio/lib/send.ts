import type { MessageFormSend } from "glowyx-ui";

/**
 * True for as long as nobody is behind the form: its answer says so then. Delete it once `send` asks your
 * server, and TypeScript shows you the sentence that hangs on it.
 */
export const isPretend = true;

/**
 * Where a letter goes. Put a request to your server in place of what is here. `addressOf` is in
 * content/address.ts, and adds the path that the site stands below. `formData` holds everything, the files
 * too, and your server sends it on as a mail:
 *
 *   const answer = await fetch(addressOf("/api/letters"), { method: "POST", body: formData, signal });
 *   if (!answer.ok) throw new Error(`The server answers ${answer.status}`);
 *
 * This one only waits a moment. The address offline@example.com shows what happens without an answer: the
 * form keeps what was written, and offers to send it as a mail.
 */
export const send: MessageFormSend = async ({ email }, { signal }) => {
  await new Promise((done) => setTimeout(done, 700));
  signal.throwIfAborted();
  if (email === "offline@example.com") throw new Error("No server is there.");
};
