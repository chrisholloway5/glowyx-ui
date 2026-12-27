import { AssistantStateIcon } from "glowyx-ui";

const states = [
  ["idle", "Ready"],
  ["listening", "Listening"],
  ["thinking", "Thinking"],
  ["speaking", "Speaking"],
  ["waiting", "Waiting for you"],
  ["error", "Something went wrong"],
] as const;

export default function AssistantStateIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(([state, words]) => (
        <li key={state} className="flex items-center gap-2">
          <AssistantStateIcon state={state} />
          {words}
        </li>
      ))}
    </ul>
  );
}
