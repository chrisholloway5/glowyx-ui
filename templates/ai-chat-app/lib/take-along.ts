import { site } from "@/content/site";
import { allChats } from "./chats";
import { filesReady, ownFiles } from "./files";
import { turnsOf } from "./tree";
import type { Chat } from "./types";

/** A conversation as somebody reads it, to save or to send on: a heading for each question, and its sources below. */
export function asMarkdown(chat: Chat): string {
  const turns = turnsOf(chat).map(({ question, answer }) => {
    const sources = (answer?.sources ?? []).map(
      ({ index, title, place }) => `[^${index}]: ${[title, place].filter(Boolean).join(", ")}`,
    );
    return [`## ${question.text}`, answer?.text, sources.join("\n")].filter(Boolean).join("\n\n");
  });
  return `${[`# ${chat.title}`, ...turns].join("\n\n")}\n`;
}

/** Everything that this browser keeps, for a program to read. */
export async function asData(): Promise<string> {
  await filesReady();
  return JSON.stringify(
    { from: site.name, conversations: await allChats(), files: ownFiles() },
    null,
    2,
  );
}
