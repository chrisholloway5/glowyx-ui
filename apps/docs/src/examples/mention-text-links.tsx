import { Link, MentionText } from "glowyx-ui";

const pages: Record<string, string> = { "@": "/people", "#": "/topics" };

export default function MentionTextLinks() {
  return (
    <MentionText
      className="max-w-md text-sm"
      value="@[Jonas Weber](jonas) has moved the invoices to #[Accounts](accounts). Ask @[Mina Okafor](mina) for the key."
      renderMention={({ trigger, id, label }) => (
        <Link href={`${pages[trigger]}/${encodeURIComponent(id)}`} variant="plain">
          {trigger}
          {label}
        </Link>
      )}
    />
  );
}
