import { DocumentStateIcon } from "glowyx-ui";

const states = [
  ["draft", "Draft"],
  ["review", "In review"],
  ["signed", "Signed"],
  ["published", "Published"],
  ["archived", "Archived"],
] as const;

export default function DocumentStateIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(([state, words]) => (
        <li key={state} className="flex items-center gap-2">
          <DocumentStateIcon state={state} />
          {words}
        </li>
      ))}
    </ul>
  );
}
