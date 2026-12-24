import { TransferList } from "glowyx-ui";

const rights = [
  { value: "articles.read", label: "Read articles" },
  { value: "articles.write", label: "Write articles" },
  { value: "articles.publish", label: "Publish articles" },
  { value: "comments.answer", label: "Answer comments" },
  { value: "comments.delete", label: "Delete comments" },
  { value: "people.invite", label: "Invite people" },
  { value: "people.remove", label: "Remove people" },
  { value: "billing.read", label: "See invoices" },
];

export default function RightsOfARole() {
  return (
    <TransferList
      aria-label="Rights of an editor"
      items={rights}
      defaultValue={["articles.read", "articles.write", "comments.answer"]}
      className="max-w-2xl"
    />
  );
}
