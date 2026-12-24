import { MentionText } from "glowyx-ui";

export default function MentionTextBasic() {
  return (
    <MentionText
      className="max-w-md text-sm"
      value={
        "Thanks @[Ada Moreau](user:12), the new screens look right to me.\nCan we show them at #[Design review](topic:3) on Thursday?"
      }
    />
  );
}
