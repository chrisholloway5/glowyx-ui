import { SequenceDiagram } from "glowyx-ui";

export default function SequenceDiagramBasic() {
  return (
    <SequenceDiagram
      label="Signing in"
      actors={[
        { id: "browser", label: "Browser", kind: "person" },
        { id: "server", label: "Server", kind: "system" },
        { id: "database", label: "Database", kind: "store" },
      ]}
      steps={[
        { from: "browser", to: "server", text: "Email and password" },
        { from: "server", to: "database", text: "Find the account" },
        { from: "database", to: "server", text: "Account", kind: "answer" },
        { from: "server", to: "server", text: "Compare the hashes" },
        { from: "server", to: "browser", text: "Session cookie", kind: "answer" },
        { note: "The cookie is good for 30 days", over: "browser" },
      ]}
      className="w-full"
    />
  );
}
