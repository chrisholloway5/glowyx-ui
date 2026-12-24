import { CommandSnippet } from "glowyx-ui";

export default function CommandSnippetSeveralLines() {
  return (
    <CommandSnippet
      className="max-w-md"
      surface="muted"
      label="Start the project"
      skipComments
      command={["# In the project's folder", "npm ci", "npm run build", "npm start"]}
    />
  );
}
