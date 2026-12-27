import { Avatar, AvatarFallback, Field, FieldLabel, initialsOf, MentionsInput } from "glowyx-ui";

const people = [
  { id: "user:12", name: "Ada Moreau", job: "Design" },
  { id: "user:13", name: "Jonas Keller", job: "Finance" },
  { id: "user:14", name: "Mina Sato", job: "Support" },
  { id: "user:15", name: "Tomás Rivera", job: "Engineering" },
].map(({ id, name, job }) => ({
  id,
  label: name,
  description: job,
  icon: (
    <Avatar size="xs">
      <AvatarFallback>{initialsOf(name)}</AvatarFallback>
    </Avatar>
  ),
}));

export default function MentionsInputBasic() {
  return (
    <Field name="comment" className="w-full max-w-md">
      <FieldLabel>Comment</FieldLabel>
      <MentionsInput
        triggers={[{ char: "@", label: "People", items: people }]}
        defaultValue="Thanks @[Ada Moreau](user:12), the new screens look right to me."
        placeholder="Write a comment, or type @ to mention somebody"
      />
    </Field>
  );
}
