import { CopyButton } from "glowyx-ui";

const command = "npm install glowyx-ui";

export default function CopyButtonBasic() {
  return (
    <div className="flex max-w-full items-center gap-2 rounded-lg border border-border bg-muted py-1 ps-4 pe-1">
      <code className="min-w-0 wrap-anywhere font-mono text-sm">{command}</code>
      <CopyButton value={command} label="Copy the command" size="sm" />
    </div>
  );
}
