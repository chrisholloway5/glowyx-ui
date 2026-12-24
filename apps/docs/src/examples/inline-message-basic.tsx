import { Button, InlineMessage } from "glowyx-ui";

export default function InlineMessageBasic() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Save changes</Button>
      <InlineMessage tone="success">Saved at 14:32</InlineMessage>
    </div>
  );
}
