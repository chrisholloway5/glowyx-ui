import { SequenceDiagram } from "glowyx-ui";

export default function SequenceDiagramList() {
  return (
    <SequenceDiagram
      layout="list"
      code
      label="Reading a file through the API"
      actors={[
        { id: "client", label: "Client" },
        { id: "api", label: "API" },
        { id: "store", label: "File store" },
      ]}
      steps={[
        { from: "client", to: "api", text: "GET /files/42" },
        { from: "api", to: "store", text: "read(42)" },
        { from: "store", to: "api", text: "stream", kind: "answer" },
        { from: "api", to: "client", text: "200 OK", kind: "answer" },
      ]}
      className="w-full max-w-sm"
    />
  );
}
