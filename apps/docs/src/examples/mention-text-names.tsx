import { MentionText, parseMentions } from "glowyx-ui";

// The text was written before Ada changed her name.
const comment = "I'll ask @[Ada Moreau](12) and @[Sam Ortiz](7) tomorrow.";
const namesNow: Record<string, string> = { 12: "Ada Lindgren", 7: "Sam Ortiz" };

export default function MentionTextNames() {
  const told = parseMentions(comment).filter((part) => typeof part !== "string");

  return (
    <div className="flex max-w-md flex-col gap-2 text-sm">
      <MentionText value={comment} renderMention={({ id, label }) => `@${namesNow[id] ?? label}`} />
      <p className="text-muted-foreground">
        Sent to {told.map(({ id, label }) => namesNow[id] ?? label).join(" and ")}.
      </p>
    </div>
  );
}
