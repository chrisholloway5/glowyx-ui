import { Code, CopyButton } from "glowyx-ui";

const id = "ws_7f3k9q2m";

export default function InlineCodeToCopy() {
  return (
    <div className="flex items-center gap-2 text-sm">
      Workspace ID
      <Code>{id}</Code>
      <CopyButton value={id} label="Copy the workspace ID" size="sm" />
    </div>
  );
}
