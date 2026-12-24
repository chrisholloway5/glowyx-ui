import { CommandSnippet } from "glowyx-ui";

export default function CommandSnippetSystems() {
  return (
    <CommandSnippet
      className="max-w-md"
      label="Free port 3000"
      syncKey="system"
      prompt={false}
      commands={{
        "macOS and Linux": "lsof -ti tcp:3000 | xargs kill",
        Windows:
          "Get-NetTCPConnection -LocalPort 3000 | ForEach-Object { Stop-Process -Id $_.OwningProcess }",
      }}
      labels={{ tabs: "Operating system" }}
    />
  );
}
